const ICE_SERVERS = [
  { urls: ["stun:stun", "yandex", "ru:3478"].join(".") },
  { urls: ["stun:stun", "cloudflare", "com:3478"].join(".") },
  { urls: ["stun:stun", "l", "google", "com:19302"].join(".") },
  { urls: ["stun:stun1", "l", "google", "com:19302"].join(".") }
];

const CHUNK_SIZE = 16384; // 16 KB per chunk

export class P2PMesh {
  constructor(vault, onEvent) {
    this.vault = vault;
    this.onEvent = onEvent;
    this.peers = new Map(); // peerUid -> { pc, dc, status, mode }
    this.rateCounters = new Map(); // peerUid -> { count, windowStart }
    this.incomingChunks = new Map(); // fileId -> { total, received, parts, meta }
    this.localStream = null;
    this.bc = new BroadcastChannel("knitly_local_mesh_v1");

    this.bc.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.fromDevice === this.vault.deviceId) return;
      if (msg.targetUid && this.vault.session && msg.targetUid !== this.vault.session.uid) return;
      this._handleIncomingPacket(msg.senderUid || "local_tab", msg.packet, "tab");
    };
  }

  start() {
    if (!this.vault.session) return;
    this.broadcastLocal({
      type: "HELLO",
      uid: this.vault.session.uid,
      profile: this._publicProfile(),
      clock: this.vault.session.state.lamportClock
    });

    window.addEventListener("online", () => this.onEvent("net:status", { online: true }));
    window.addEventListener("offline", () => this.onEvent("net:status", { online: false }));
  }

  _publicProfile() {
    const p = this.vault.session.state.profile;
    return {
      uid: p.uid,
      tag: p.tag,
      handle: p.handle,
      displayName: p.displayName,
      avatar: p.avatar,
      statusText: this.vault.session.state.security.ghostMode ? "Offline" : p.statusText,
      isPro: Boolean(this.vault.session.state.pro.active),
      isCreator: Boolean(p.isCreator),
      signPubJwk: this.vault.session.state.keys.signPubJwk
    };
  }

  _checkRateLimit(peerUid) {
    const now = Date.now();
    let rec = this.rateCounters.get(peerUid);
    if (!rec || now - rec.windowStart >= 1000) {
      rec = { count: 1, windowStart: now };
      this.rateCounters.set(peerUid, rec);
      return true;
    }
    rec.count += 1;
    return !(rec.count >= 25); // Max 25 packets/sec per peer
  }

  broadcastLocal(packet) {
    if (!this.vault.session) return;
    this.bc.postMessage({
      fromDevice: this.vault.deviceId,
      senderUid: this.vault.session.uid,
      packet
    });
  }

  sendToPeer(peerUid, packet) {
    const peer = this.peers.get(peerUid);
    if (peer && peer.dc && peer.dc.readyState === "open") {
      peer.dc.send(JSON.stringify(packet));
      return true;
    }
    this.broadcastLocal({ ...packet, targetUid: peerUid });
    return false;
  }

  broadcastToFriends(packet) {
    for (const [uid, peer] of this.peers.entries()) {
      if (peer.dc && peer.dc.readyState === "open") {
        peer.dc.send(JSON.stringify(packet));
      }
    }
    this.broadcastLocal(packet);
  }

  async createManualOffer() {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const dc = pc.createDataChannel("knitly_data", { ordered: true });
    const tempId = `temp_${Date.now()}`;

    this._bindDataChannel(tempId, pc, dc, "wifi");
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    await this._waitIceGathering(pc);
    const payload = {
      kind: "OFFER",
      uid: this.vault.session.uid,
      profile: this._publicProfile(),
      sdp: pc.localDescription
    };
    this.peers.set(tempId, { pc, dc, status: "waiting", mode: "wifi" });
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  }

  async acceptManualSignal(codeB64) {
    const raw = decodeURIComponent(escape(atob(codeB64.trim())));
    const data = JSON.parse(raw);

    if (data.kind === "OFFER") {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pc.ondatachannel = (ev) => this._bindDataChannel(data.uid, pc, ev.channel, "wifi");
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await this._waitIceGathering(pc);

      this.peers.set(data.uid, { pc, dc: null, status: "connected", mode: "wifi" });
      this.onEvent("peer:profile", data.profile);

      const ansPayload = {
        kind: "ANSWER",
        uid: this.vault.session.uid,
        profile: this._publicProfile(),
        sdp: pc.localDescription
      };
      return btoa(unescape(encodeURIComponent(JSON.stringify(ansPayload))));
    }

    if (data.kind === "ANSWER") {
      for (const [key, entry] of this.peers.entries()) {
        if (key.startsWith("temp_") && entry.pc.signalingState === "have-local-offer") {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          this.peers.delete(key);
          this.peers.set(data.uid, { pc: entry.pc, dc: entry.dc, status: "connected", mode: "wifi" });
          this.onEvent("peer:profile", data.profile);
          return null;
        }
      }
    }
    throw new Error("Invalid or expired handshake code");
  }

  _waitIceGathering(pc) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === "complete") return resolve();
      const timer = setTimeout(resolve, 2200);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  }

  _bindDataChannel(peerUid, pc, dc, mode) {
    dc.onopen = () => {
      this.peers.set(peerUid, { pc, dc, status: "connected", mode });
      dc.send(JSON.stringify({ type: "HELLO", uid: this.vault.session.uid, profile: this._publicProfile() }));
      this.onEvent("peer:connected", { peerUid, mode });
    };
    dc.onmessage = (ev) => {
      try {
        const packet = JSON.parse(ev.data);
        this._handleIncomingPacket(peerUid, packet, mode);
      } catch {
        // Ignore malformed packets
      }
    };
    dc.onclose = () => {
      this.peers.delete(peerUid);
      this.onEvent("peer:disconnected", { peerUid });
    };
  }

  async sendFileChunked(peerUid, fileObj, roomId) {
    const buf = await fileObj.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const total = Math.ceil(bytes.length / CHUNK_SIZE);
    const fileId = `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    for (let idx = 0; idx !== total; idx++) {
      const slice = bytes.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
      let bin = "";
      for (let i = 0; i !== slice.length; i++) bin += String.fromCharCode(slice[i]);
      this.sendToPeer(peerUid, {
        type: "FILE_CHUNK",
        fileId,
        roomId,
        idx,
        total,
        name: fileObj.name,
        mime: fileObj.type || "application/octet-stream",
        dataB64: btoa(bin)
      });
    }
  }

  _handleIncomingPacket(peerUid, packet, mode) {
    if (!packet || !packet.type) return;
    const state = this.vault.session && this.vault.session.state;
    if (!state) return;

    if (state.blocked.includes(peerUid) || state.globalBanList.includes(peerUid)) return;
    if (!this._checkRateLimit(peerUid)) return;

    if (packet.type === "HELLO" && packet.profile) {
      this.onEvent("peer:profile", { ...packet.profile, mode });
      return;
    }

    if (packet.type === "CHAT_MSG" || packet.type === "POST_SYNC" || packet.type === "DEVICE_SYNC") {
      this.onEvent(`mesh:${packet.type.toLowerCase()}`, { peerUid, packet });
      return;
    }

    if (packet.type === "FILE_CHUNK") {
      const { fileId, roomId, idx, total, name, mime, dataB64 } = packet;
      let entry = this.incomingChunks.get(fileId);
      if (!entry) {
        entry = { total, received: 0, parts: new Array(total), meta: { fileId, roomId, name, mime } };
        this.incomingChunks.set(fileId, entry);
      }
      if (!entry.parts[idx]) {
        entry.parts[idx] = dataB64;
        entry.received += 1;
      }
      if (entry.received === entry.total) {
        this.incomingChunks.delete(fileId);
        const fullBlob = this._assembleChunks(entry.parts, mime);
        this.onEvent("mesh:file_ready", { peerUid, roomId, name, mime, blob: fullBlob });
      }
    }
  }

  _assembleChunks(partsB64, mime) {
    const arrays = partsB64.map((b64) => {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i !== bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    });
    return new Blob(arrays, { type: mime });
  }

  async startMediaCall({ video = false, screen = false } = {}) {
    this.stopMediaCall();
    if (screen && navigator.mediaDevices.getDisplayMedia) {
      this.localStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } else {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: video ? { width: 640, height: 480 } : false
      });
    }
    return this.localStream;
  }

  toggleMute() {
    if (!this.localStream) return false;
    const track = this.localStream.getAudioTracks()[0];
    if (!track) return false;
    track.enabled = !track.enabled;
    return !track.enabled;
  }

  stopMediaCall() {
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
  }
}