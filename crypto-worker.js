const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromB64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function deriveMasterKeys(handle, password) {
  const normHandle = handle.trim().toLowerCase();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(`${normHandle}::${password}`),
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );

  const salt = enc.encode(`knitly-vault-v1:${normHandle}`);
  const aesKey = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 300000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  const idBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(`knitly-uid:${normHandle}`), iterations: 300000, hash: "SHA-256" },
    baseKey,
    256
  );

  const hex = Array.from(new Uint8Array(idBits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const uid = `knt_${hex.slice(0, 24)}`;
  const tag = `#${hex.slice(0, 4).toUpperCase()}`;

  return { aesKey, uid, tag, rawKeyB64: toB64(await crypto.subtle.exportKey("raw", aesKey)) };
}

async function generateIdentityPairs() {
  const signPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const dhPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey"]
  );

  return {
    signPubJwk: await crypto.subtle.exportKey("jwk", signPair.publicKey),
    signPrivJwk: await crypto.subtle.exportKey("jwk", signPair.privateKey),
    dhPubJwk: await crypto.subtle.exportKey("jwk", dhPair.publicKey),
    dhPrivJwk: await crypto.subtle.exportKey("jwk", dhPair.privateKey)
  };
}

async function encryptPayload(rawKeyB64, dataObj) {
  const key = await crypto.subtle.importKey("raw", fromB64(rawKeyB64), "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = enc.encode(JSON.stringify(dataObj));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  return { iv: toB64(iv), ct: toB64(cipher) };
}

async function decryptPayload(rawKeyB64, box) {
  const key = await crypto.subtle.importKey("raw", fromB64(rawKeyB64), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(box.iv) },
    key,
    fromB64(box.ct)
  );
  return JSON.parse(dec.decode(plain));
}

async function signData(privJwk, payloadStr) {
  const key = await crypto.subtle.importKey(
    "jwk",
    privJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(payloadStr));
  return toB64(sig);
}

async function verifySignature(pubJwk, payloadStr, sigB64) {
  try {
    const key = await crypto.subtle.importKey(
      "jwk",
      pubJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      fromB64(sigB64),
      enc.encode(payloadStr)
    );
  } catch {
    return false;
  }
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function compressGzip(text) {
  if (typeof CompressionStream === "undefined") {
    return toB64(enc.encode(text));
  }
  const stream = new Blob([enc.encode(text)]).stream().pipeThrough(new CompressionStream("gzip"));
  const buf = await new Response(stream).arrayBuffer();
  return toB64(buf);
}

async function decompressGzip(b64) {
  const bytes = fromB64(b64);
  if (typeof DecompressionStream === "undefined") {
    return dec.decode(bytes);
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buf = await new Response(stream).arrayBuffer();
  return dec.decode(buf);
}

async function compressImageWebP(blob, maxDim = 1280, quality = 0.78) {
  if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") {
    return null;
  }
  const bmp = await createImageBitmap(blob);
  let { width, height } = bmp;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();

  const outBlob = await canvas.convertToBlob({ type: "image/webp", quality });
  const arrBuf = await outBlob.arrayBuffer();
  return { dataUrl: `data:image/webp;base64,${toB64(arrBuf)}`, width, height, size: arrBuf.byteLength };
}

self.onmessage = async (e) => {
  const { id, task, payload } = e.data;
  try {
    let result;
    if (task === "deriveMasterKeys") result = await deriveMasterKeys(payload.handle, payload.password);
    else if (task === "generateIdentityPairs") result = await generateIdentityPairs();
    else if (task === "encryptPayload") result = await encryptPayload(payload.rawKeyB64, payload.dataObj);
    else if (task === "decryptPayload") result = await decryptPayload(payload.rawKeyB64, payload.box);
    else if (task === "signData") result = await signData(payload.privJwk, payload.payloadStr);
    else if (task === "verifySignature") result = await verifySignature(payload.pubJwk, payload.payloadStr, payload.sigB64);
    else if (task === "sha256Hex") result = await sha256Hex(payload.text);
    else if (task === "compressGzip") result = await compressGzip(payload.text);
    else if (task === "decompressGzip") result = await decompressGzip(payload.b64);
    else if (task === "compressImageWebP") result = await compressImageWebP(payload.blob, payload.maxDim, payload.quality);
    else throw new Error(`Unknown worker task: ${task}`);

    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err.message });
  }
};