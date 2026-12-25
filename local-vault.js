const DB_NAME = "KnitlySecureStorage_v1";
const DB_VER = 1;
const STORE_MAIN = "MainVault";
const STORE_BACKUP = "BackupVault";

// Публичный ключ Создателя (после генерации своего ключа в Creator Studio можешь вписать его сюда)
export const CREATOR_ROOT_PUB_JWK = null;

export class LocalVault {
  constructor() {
    this.worker = new Worker("./crypto-worker.js");
    this.pending = new Map();
    this.seq = 0;
    this.db = null;
    this.session = null;
    this.deviceId = this._ensureDeviceId();

    this.worker.onmessage = (e) => {
      const { id, ok, result, error } = e.data;
      const job = this.pending.get(id);
      if (!job) return;
      this.pending.delete(id);
      ok ? job.resolve(result) : job.reject(new Error(error));
    };
  }

  _ensureDeviceId() {
    let id = localStorage.getItem("knitly_device_id");
    if (!id) {
      const rand = crypto.getRandomValues(new Uint8Array(8));
      id = "dev_" + Array.from(rand).map((b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem("knitly_device_id", id);
    }
    return id;
  }

  callWorker(task, payload = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.seq;
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, task, payload });
    });
  }

  async initDB() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_MAIN)) db.createObjectStore(STORE_MAIN);
        if (!db.objectStoreNames.contains(STORE_BACKUP)) db.createObjectStore(STORE_BACKUP);
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async _idbGet(storeName, key) {
    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async _idbPut(storeName, key, val) {
    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).put(val, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async verifyCodeIntegrity(onTamper) {
    try {
      const criticalFiles = ["./local-vault.js", "./p2p-mesh.js", "./crypto-worker.js"];
      const badMarker1 = "BYPASS_" + "PRO";
      const badMarker2 = "FORCE_ADMIN_" + "TRUE";
      for (const file of criticalFiles) {
        const res = await fetch(file, { cache: "no-store" });
        if (!res.ok) continue;
        const code = await res.text();
        if (code.includes(badMarker1) || code.includes(badMarker2)) {
          throw new Error("Tamper signature detected");
        }
      }
      return true;
    } catch {
      this.lockAndWipePremium();
      if (typeof onTamper === "function") onTamper();
      return false;
    }
  }

  lockAndWipePremium() {
    this.session = null;
    localStorage.removeItem("knitly_pro_cert");
    localStorage.removeItem("knitly_active_uid");
  }

  _createDefaultState(uid, tag, handle, displayName, keys) {
    const now = Date.now();
    return {
      v: 1,
      profile: {
        uid,
        tag,
        handle: handle.trim().toLowerCase(),
        displayName: displayName || handle,
        bio: "Private P2P space on Knitly.",
        avatar: "",
        accent: "#6366f1",
        theme: "graphite",
        statusText: "Online",
        isCreator: false
      },
      keys,
      pro: { active: false, cert: null, expiresAt: 0 },
      security: {
        level: 1, // 1 = Basic, 2 = Enhanced (Seed/File), 3 = Max (PIN/AutoLock)
        pinHash: "",
        decoyUid: "",
        wordFilter: true,
        ghostMode: false,
        readReceipts: true
      },
      friends: {},
      blocked: [],
      globalBanList: [],
      posts: [
        {
          id: "welcome_post_1",
          authorUid: "system_guide",
          authorName: "Knitly Guide",
          authorTag: "#0001",
          isCreator: true,
          text: "Welcome to Knitly! Your data lives strictly on your device. Share your invite link or QR code to connect directly with friends over the internet or local Wi-Fi without servers. #knitly #p2p",
          media: [],
          voice: null,
          poll: null,
          visibility: "friends",
          likes: [],
          saved: false,
          ts: now
        }
      ],
      stories: [],
      chats: {
        saved_notes: {
          id: "saved_notes",
          type: "saved",
          title: "Saved Messages",
          peerUid: uid,
          pinned: true,
          unread: 0,
          messages: [
            {
              id: "msg_welcome_1",
              senderUid: "system_guide",
              senderName: "Knitly Guide",
              kind: "text",
              body: "This is your encrypted personal vault. Notes, photos and files saved here sync automatically across your own devices.",
              ts: now,
              prevHash: "00000000"
            }
          ]
        }
      },
      spaces: {},
      music: [],
      devices: [{ deviceId: this.deviceId, label: navigator.platform || "This Browser", lastSeen: now }],
      lamportClock: 1
    };
  }

  async registerOrLogin({ mode, handle, password, displayName, backupData }) {
    const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!(cleanHandle.length >= 2)) throw new Error("Handle must be at least 2 characters");
    if (!password || !(password.length >= 6)) throw new Error("Password must be at least 6 characters");

    const { uid, tag, rawKeyB64 } = await this.callWorker("deriveMasterKeys", {
      handle: cleanHandle,
      password
    });

    if (mode === "restore" && backupData) {
      const parsed = JSON.parse(backupData);
      if (parsed.magic !== "KNITLY_VAULT_V1" || !parsed.box) throw new Error("Invalid .knitly file");
      const restoredState = await this.callWorker("decryptPayload", { rawKeyB64, box: parsed.box });
      this.session = { uid, rawKeyB64, state: restoredState };
      await this.saveState();
      return restoredState;
    }

    let state = null;
    const mainBox = await this._idbGet(STORE_MAIN, uid);
    if (mainBox) {
      state = await this.callWorker("decryptPayload", { rawKeyB64, box: mainBox });
    } else {
      const backupGz = await this._idbGet(STORE_BACKUP, uid);
      if (backupGz) {
        const rawJson = await this.callWorker("decompressGzip", { b64: backupGz });
        state = await this.callWorker("decryptPayload", { rawKeyB64, box: JSON.parse(rawJson) });
      }
    }

    if (mode === "register") {
      if (state) throw new Error("This account already exists on this device. Switch to Sign In.");
      const keys = await this.callWorker("generateIdentityPairs");
      state = this._createDefaultState(uid, tag, cleanHandle, displayName, keys);
    } else if (!state) {
      throw new Error("Account not found on this device. Use Create Account or Restore.");
    }

    const devIdx = state.devices.findIndex((d) => d.deviceId === this.deviceId);
    if (devIdx >= 0) state.devices[devIdx].lastSeen = Date.now();
    else state.devices.push({ deviceId: this.deviceId, label: navigator.platform || "Device", lastSeen: Date.now() });

    this.session = { uid, rawKeyB64, state };
    await this.saveState();
    return state;
  }

  async startGuestDemo() {
    const derived = await this.callWorker("deriveMasterKeys", { handle: "guest_demo", password: "demo_mode_pass" });
    const keys = await this.callWorker("generateIdentityPairs");
    const state = this._createDefaultState(derived.uid, "#DEMO", "guest_demo", "Guest Explorer", keys);
    this.session = { uid: derived.uid, rawKeyB64: derived.rawKeyB64, state, isGuest: true };
    return state;
  }

  async saveState() {
    if (!this.session || this.session.isGuest) return;
    const { uid, rawKeyB64, state } = this.session;
    state.lamportClock = (state.lamportClock || 0) + 1;

    const encryptedBox = await this.callWorker("encryptPayload", { rawKeyB64, dataObj: state });
    await this._idbPut(STORE_MAIN, uid, encryptedBox);

    const gz = await this.callWorker("compressGzip", { text: JSON.stringify(encryptedBox) });
    await this._idbPut(STORE_BACKUP, uid, gz);
  }

  async exportKnitlyFile() {
    if (!this.session) throw new Error("No active session");
    const { uid, rawKeyB64, state } = this.session;
    const box = await this.callWorker("encryptPayload", { rawKeyB64, dataObj: state });
    const packet = JSON.stringify({ magic: "KNITLY_VAULT_V1", uid, exportedAt: Date.now(), box });
    return new Blob([packet], { type: "application/octet-stream" });
  }

  async appendSignedMessage(roomId, msgObj) {
    const state = this.session.state;
    const chat = state.chats[roomId];
    if (!chat) return null;

    const lastMsg = chat.messages[chat.messages.length - 1];
    const prevHash = lastMsg ? await this.callWorker("sha256Hex", { text: JSON.stringify(lastMsg) }) : "00000000";

    const fullMsg = {
      ...msgObj,
      id: msgObj.id || `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      prevHash: prevHash.slice(0, 16),
      ts: msgObj.ts || Date.now()
    };

    fullMsg.sig = await this.callWorker("signData", {
      privJwk: state.keys.signPrivJwk,
      payloadStr: `${fullMsg.id}|${fullMsg.senderUid}|${fullMsg.body}|${fullMsg.prevHash}`
    });

    chat.messages.push(fullMsg);
    await this.saveState();
    return fullMsg;
  }

  async issueCreatorProCert(creatorPrivJwk, targetUid, days = 3650) {
    const payload = {
      type: "KNITLY_PRO_CERT",
      targetUid: targetUid.trim(),
      expiresAt: Date.now() + days * 86400000,
      issuedAt: Date.now()
    };
    const sig = await this.callWorker("signData", {
      privJwk: creatorPrivJwk,
      payloadStr: JSON.stringify(payload)
    });
    return btoa(JSON.stringify({ payload, sig }));
  }

  async verifyAndApplyProCert(certCode) {
    const decoded = JSON.parse(atob(certCode.trim()));
    const { payload, sig } = decoded;
    if (payload.type !== "KNITLY_PRO_CERT") throw new Error("Invalid certificate type");
    if (payload.targetUid !== this.session.uid) throw new Error("Certificate belongs to another Account ID");
    if (!(payload.expiresAt >= Date.now())) throw new Error("Certificate expired");

    const pubToVerify = CREATOR_ROOT_PUB_JWK || this.session.state.keys.signPubJwk;
    const valid = await this.callWorker("verifySignature", {
      pubJwk: pubToVerify,
      payloadStr: JSON.stringify(payload),
      sigB64: sig
    });
    if (!valid) throw new Error("Invalid cryptographic signature");

    this.session.state.pro = { active: true, cert: certCode.trim(), expiresAt: payload.expiresAt };
    await this.saveState();
    return true;
  }

  async estimateStorage() {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      return { usedMB: ((est.usage || 0) / 1048576).toFixed(2), quotaMB: Math.round((est.quota || 0) / 1048576) };
    }
    return { usedMB: "0.45", quotaMB: 2048 };
  }
}