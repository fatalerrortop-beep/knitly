import { I18nManager } from "./i18n.js";
import { LocalVault } from "./local-vault.js";
import { P2PMesh } from "./p2p-mesh.js";

const PRO_PAYMENT_URL = "";

const Icons = {
  play: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  comment: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  chat: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  block: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
  check: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>`
};

const i18n = new I18nManager();
const vault = new LocalVault();
let mesh = null;

const uiState = {
  authMode: "login",
  activeNav: "people",
  friendTab: "online",
  activeSpaceId: null,
  activeChannel: "general",
  activeChatId: "saved_notes",
  activeSettingsTab: 1,
  openComments: new Set(),
  msgSpoiler: false,
  msgOneTime: false,
  draftPhotos: [],
  draftVoice: null,
  mediaRecorder: null,
  circleStream: null,
  playerAudio: new Audio(),
  activeVoiceId: null
};

function toast(text) {
  const box = document.getElementById("toastContainer");
  if (!box) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  box.appendChild(el);
  if (navigator.vibrate) navigator.vibrate(10);
  setTimeout(() => el.remove(), 2600);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatSec(sec) {
  const s = Math.max(1, Math.round(sec || 1));
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, "0");
  return `${m}:${rem}`;
}

function drawVisualQr(canvas, text) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#1e1f22";

  const cells = 21;
  const step = Math.floor((size - 16) / cells);
  let hash = 2166136261;
  for (let i = 0; i !== text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r !== cells; r++) {
    for (let c = 0; c !== cells; c++) {
      const isFinder = (r !== 7 && c !== 7 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && !(r >= 5) && c >= 2 && !(c >= 5))));
      const bit = ((hash >>> ((r * cells + c) % 24)) ^ (r * 7 + c * 13)) & 1;
      if (isFinder || bit === 1) ctx.fillRect(8 + c * step, 8 + r * step, step - 1, step - 1);
    }
  }
}

async function bootstrap() {
  i18n.apply();
  const suggestion = i18n.checkSuggestion();
  if (suggestion) {
    const banner = document.getElementById("langBanner");
    document.getElementById("langBannerText").textContent = suggestion.prompt;
    document.getElementById("langBannerYes").textContent = suggestion.yes;
    document.getElementById("langBannerNo").textContent = suggestion.no;
    banner.classList.remove("hidden");
  }

  const intact = await vault.verifyCodeIntegrity(() => {
    document.getElementById("authScreen").classList.add("hidden");
    document.getElementById("appShell").classList.add("hidden");
    document.getElementById("tamperScreen").classList.remove("hidden");
  });
  if (!intact) return;

  const savedSess = localStorage.getItem("knitly_saved_session");
  if (savedSess) {
    try {
      const { uid, rawKeyB64 } = JSON.parse(savedSess);
      const mainBox = await vault._idbGet("MainVault", uid);
      if (mainBox) {
        const state = await vault.callWorker("decryptPayload", { rawKeyB64, box: mainBox });
        vault.session = { uid, rawKeyB64, state };
        await enterWorkspace(state);
      }
    } catch { localStorage.removeItem("knitly_saved_session"); }
  }

  bindGlobalEvents();
  if (location.hash.startsWith("#invite=")) {
    sessionStorage.setItem("knitly_pending_invite", decodeURIComponent(location.hash.slice(8)));
  }
}

function switchView(navName) {
  uiState.activeNav = navName;
  document.querySelectorAll(".u-nav-btn").forEach((el) => {
    el.classList.toggle("active", navName !== "chats" && el.dataset.nav === navName);
  });
  document.querySelectorAll(".dm-row").forEach((el) => {
    el.classList.toggle("active", navName === "chats" && el.dataset.openChat === uiState.activeChatId);
  });

  document.querySelectorAll(".stage-view").forEach((v) => v.classList.add("hidden"));
  const target = document.getElementById(`view-${navName}`);
  if (target) target.classList.remove("hidden");

  const friendsTabs = document.getElementById("friendsTopTabs");
  if (friendsTabs) friendsTabs.classList.toggle("hidden", navName !== "people");

  const prefixEl = document.getElementById("topbarPrefix");
  const titleEl = document.getElementById("stageTitle");
  if (navName === "people") {
    prefixEl.textContent = "@";
    titleEl.textContent = i18n.t("nav_people");
    renderFriends();
  } else if (navName === "chats") {
    const chat = vault.session.state.chats[uiState.activeChatId];
    prefixEl.textContent = chat && chat.type === "group" ? "#" : "@";
    titleEl.textContent = chat ? chat.title : "Messages";
    renderActiveChatMessages();
  } else {
    prefixEl.textContent = "#";
    const key = navName === "profile" ? "nav_my_page" : `nav_${navName}`;
    titleEl.textContent = navName === "pro" ? "Knitly Pro" : i18n.t(key);
  }
  document.getElementById("unifiedSidebar").classList.remove("mobile-open");

  const callBtn = document.querySelector('[data-action="start-audio-call"]');
  if (callBtn) {
    const hideCall = navName !== "chats" || uiState.activeChatId === "saved_notes";
    callBtn.classList.toggle("hidden", hideCall);
  }
}

function selectSpace(spaceId) {
  uiState.activeSpaceId = spaceId;
  const homeBtn = document.getElementById("homeHubBtn");
  const homePill = document.getElementById("homeRailPill");
  const homeSide = document.getElementById("homeSidebarContent");
  const spaceSide = document.getElementById("spaceSidebarContent");

  document.querySelectorAll(".server-icon-btn[data-select-space]").forEach((b) => {
    b.classList.toggle("active", b.dataset.selectSpace === spaceId);
  });

  if (!spaceId) {
    homeBtn.classList.add("active");
    homePill.classList.add("active");
    homeSide.classList.remove("hidden");
    spaceSide.classList.add("hidden");
    return switchView(uiState.activeNav === "chats" ? "chats" : "people");
  }

  homeBtn.classList.remove("active");
  homePill.classList.remove("active");
  homeSide.classList.add("hidden");
  spaceSide.classList.remove("hidden");

  const space = vault.session.state.spaces[spaceId];
  if (!space) return;
  const roomId = `space_${spaceId}_${uiState.activeChannel}`;
  if (!vault.session.state.chats[roomId]) {
    vault.session.state.chats[roomId] = { id: roomId, type: "group", title: `${space.name} — #${uiState.activeChannel}`, messages: [] };
  }
  uiState.activeChatId = roomId;

  spaceSide.innerHTML = `
    <div class="dm-section-header"><span>${escapeHtml(space.name.toUpperCase())}</span></div>
    <button type="button" class="u-nav-btn ${uiState.activeChannel === "general" ? "active" : ""}" data-space-ch="general"># general</button>
    <button type="button" class="u-nav-btn ${uiState.activeChannel === "media" ? "active" : ""}" data-space-ch="media"># media</button>
    <div class="dm-section-header mt-2"><span>VOICE CHANNELS</span></div>
    <button type="button" class="u-nav-btn" data-action="join-space-voice">Voice Lounge</button>
    <button type="button" class="u-nav-btn" data-action="share-space-screen">Screen Share</button>
  `;
  switchView("chats");
}

function applyThemeAndAccent(state) {
  const theme = state.profile.theme || "graphite";
  const isPro = Boolean(state.pro && state.pro.active);
  const safeTheme = (theme === "oled" || theme === "neon") && !isPro ? "graphite" : theme;
  document.documentElement.setAttribute("data-theme", safeTheme);
  if (state.profile.accent) document.documentElement.style.setProperty("--accent", state.profile.accent);
}

async function enterWorkspace(state) {
  if (!vault.session.isGuest) localStorage.setItem("knitly_saved_session", JSON.stringify({ uid: vault.session.uid, rawKeyB64: vault.session.rawKeyB64 }));
  applyThemeAndAccent(state);
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");

  mesh = new P2PMesh(vault, handleMeshEvent);
  mesh.start();

  const pending = sessionStorage.getItem("knitly_pending_invite");
  if (pending) {
    sessionStorage.removeItem("knitly_pending_invite");
    await connectByInput(pending);
  }
  renderAll();
  switchView("people");
}

function handleMeshEvent(event, data) {
  const state = vault.session && vault.session.state;
  if (!state) return;

  if (event === "peer:profile") {
    const p = data;
    if (p.uid === vault.session.uid) return;
    state.friends[p.uid] = { ...state.friends[p.uid], ...p, online: true, lastSeen: Date.now() };
    if (!state.chats[p.uid]) {
      state.chats[p.uid] = { id: p.uid, type: "direct", title: p.displayName || p.handle, peerUid: p.uid, unread: 0, messages: [] };
    }
    vault.saveState();
    renderAll();
    toast(`${p.displayName} is now online`);
  }

  if (event === "mesh:chat_msg") {
    const { peerUid, packet } = data;
    const roomId = packet.roomId === vault.session.uid ? peerUid : packet.roomId;
    if (!state.chats[roomId]) {
      state.chats[roomId] = { id: roomId, type: "direct", title: packet.senderName || "Friend", peerUid, unread: 0, messages: [] };
    }
    if (!state.chats[roomId].messages.some((m) => m.id === packet.msg.id)) {
      state.chats[roomId].messages.push(packet.msg);
      if (uiState.activeChatId !== roomId || uiState.activeNav !== "chats") {
        state.chats[roomId].unread = (state.chats[roomId].unread || 0) + 1;
      }
      vault.saveState();
      renderChats();
    }
  }

  if (event === "mesh:post_sync" && data.packet.post && data.packet.post.id) {
    const post = data.packet.post;
    if (!state.posts.some((x) => x.id === post.id)) {
      state.posts.unshift(post);
      vault.saveState();
      renderFeed();
    }
  }
}

function renderAll() {
  renderChromeAndDmList();
  renderFriends();
  renderFeed();
  renderActiveChatMessages();
  renderSettingsTab(uiState.activeSettingsTab);
}

function renderChromeAndDmList() {
  const state = vault.session.state;
  const p = state.profile;
  const isPro = Boolean(state.pro && state.pro.active);

  document.getElementById("dockDisplayName").textContent = p.displayName;
  document.getElementById("dockStatusLabel").textContent = state.security.ghostMode ? "Invisible" : "Online";
  document.getElementById("dockStatusDot").className = `status-badge-dot ${state.security.ghostMode ? "invisible" : "online"}`;

  const avHtml = p.avatar ? `<img src="${p.avatar}" alt="Avatar">` : escapeHtml(p.displayName[0].toUpperCase());
  document.getElementById("dockAvatar").innerHTML = avHtml;

  document.getElementById("profileDisplayName").textContent = p.displayName;
  document.getElementById("profileTagText").textContent = `@${p.handle}${p.tag}`;
  document.getElementById("profileBioText").textContent = p.bio;
  document.getElementById("profileAvatarBox").innerHTML = avHtml;
  document.getElementById("profileProBadge").classList.toggle("hidden", !isPro);
  document.getElementById("profileAvatarRing").classList.toggle("pro-ring", isPro);
  if (p.banner) document.getElementById("profileBanner").style.backgroundImage = `url(${p.banner})`;

  document.getElementById("spacesRailList").innerHTML = Object.values(state.spaces).map((s) => `
    <div class="rail-item-wrap">
      <span class="rail-pill ${uiState.activeSpaceId === s.id ? "active" : ""}"></span>
      <button type="button" class="server-icon-btn ${uiState.activeSpaceId === s.id ? "active" : ""}" data-select-space="${s.id}" title="${escapeHtml(s.name)}">
        ${escapeHtml(s.name.slice(0, 2).toUpperCase())}
      </button>
    </div>`).join("");

  renderChats();
}

function renderChats() {
  const state = vault.session.state;
  const listEl = document.getElementById("chatList");
  if (!listEl) return;

  const chats = Object.values(state.chats).filter((c) => !(c.peerUid && state.blocked.includes(c.peerUid)));
  listEl.innerHTML = chats.map((c) => {
    const peer = state.friends[c.peerUid];
    const isOnline = c.type === "saved" || (peer && peer.online);
    const sub = c.type === "saved" ? "Encrypted Vault" : (isOnline ? "Online" : "Offline");
    return `
      <button type="button" class="dm-row ${uiState.activeNav === "chats" && c.id === uiState.activeChatId ? "active" : ""}" data-open-chat="${c.id}">
        <div class="avatar-status-wrap">
          <div class="avatar-xs">${escapeHtml((c.title || "C")[0].toUpperCase())}</div>
          <span class="status-badge-dot ${isOnline ? "online" : "invisible"}"></span>
        </div>
        <div class="dm-row-meta">
          <span class="dm-row-name">${escapeHtml(c.title)}</span>
          <span class="dm-row-sub">${escapeHtml(sub)}</span>
        </div>
        ${c.unread ? `<span class="dm-unread-pill">${c.unread}</span>` : ""}
      </button>`;
  }).join("");
}

function renderActiveChatMessages() {
  const state = vault.session.state;
  const chat = state.chats[uiState.activeChatId];
  const box = document.getElementById("chatMessages");
  if (!chat || !box) return;

  chat.unread = 0;
  box.innerHTML = chat.messages.map((m) => {
    const own = m.senderUid === vault.session.uid;

    if (m.kind === "circle") {
      return `
        <div class="tg-circle-wrap ${own ? "own" : ""}">
          <video src="${m.body}" class="tg-circle-video" playsinline preload="metadata" data-toggle-circle-play="1"></video>
          <span class="circle-time-badge">${i18n.formatTime(m.ts)}</span>
        </div>`;
    }

    let contentHtml = "";
    if (m.kind === "image" || m.kind === "graffiti") {
      contentHtml = `<img src="${m.body}" class="post-img" data-lightbox="${m.body}" alt="Media">`;
    } else if (m.kind === "voice") {
      const bars = (m.wave && m.wave.length === 28) ? m.wave : Array.from({ length: 28 }, (_, i) => 25 + ((i * 19) % 70));
      const barsHtml = bars.map((h, idx) => `<span class="wave-bar" data-bar-idx="${idx}" style="height:${h}%"></span>`).join("");
      contentHtml = `
        <div class="tg-voice-box" id="voiceBox_${m.id}">
          <button type="button" class="voice-play-circle" data-play-voice-id="${m.id}" data-play-src="${m.body}">${Icons.play}</button>
          <div class="voice-wave-bars">${barsHtml}</div>
          <span class="voice-dur-label">${escapeHtml(m.dur || "0:03")}</span>
        </div>`;
    } else {
      const filtered = escapeHtml(i18n.filterText(m.body, state.security.wordFilter));
      contentHtml = m.spoiler ? `<span class="msg-spoiler" onclick="this.classList.toggle('revealed')">${filtered}</span>` : filtered;
    }

    return `
      <div class="tg-bubble ${own ? "own" : ""}">
        ${!own ? `<span class="tg-sender-name">${escapeHtml(m.senderName)}</span>` : ""}
        <span>${contentHtml}</span>
        <span class="tg-inline-meta">${m.oneTime ? "1x " : ""}${i18n.formatTime(m.ts)}${own ? ` ${Icons.check}` : ""}</span>
      </div>`;
  }).join("");

  box.scrollTop = box.scrollHeight;
}

async function sendChatMessage(kind = "text", customBody = null, extra = {}) {
  const state = vault.session.state;
  const chat = state.chats[uiState.activeChatId];
  if (!chat) return;

  const input = document.getElementById("chatInput");
  const rawText = customBody !== null ? customBody : input.value.trim();
  if (!rawText) return;
  if (kind === "text") input.value = "";

  const msg = await vault.appendSignedMessage(chat.id, {
    senderUid: vault.session.uid,
    senderName: state.profile.displayName,
    kind,
    body: rawText,
    spoiler: uiState.msgSpoiler,
    oneTime: uiState.msgOneTime,
    ...extra
  });

  uiState.msgSpoiler = false;
  uiState.msgOneTime = false;
  renderChats();
  renderActiveChatMessages();

  if (chat.type === "direct" && chat.peerUid && mesh) {
    mesh.sendToPeer(chat.peerUid, { type: "CHAT_MSG", roomId: chat.id, senderName: state.profile.displayName, msg });
  }

  if (kind === "text" && rawText.startsWith("@calc ")) {
    const expr = rawText.slice(6).replace(/[^0-9+\-*/().\s]/g, "");
    try {
      const ans = Function(`"use strict"; return (${expr})`)();
      await vault.appendSignedMessage(chat.id, { senderUid: "bot_calc", senderName: "@calc", kind: "text", body: `${expr} = ${ans}` });
      renderActiveChatMessages();
    } catch { /* ignore */ }
  }
}

function pickSupportedMime(kind = "audio") {
  const list = kind === "video"
    ? ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]
    : ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  return list.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) || "";
}

function encodeWavBlob(samplesFloat32, sampleRate) {
  const buffer = new ArrayBuffer(44 + samplesFloat32.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samplesFloat32.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samplesFloat32.length * 2, true);
  for (let i = 0; i < samplesFloat32.length; i++) {
    const s = Math.max(-1, Math.min(1, samplesFloat32[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

async function toggleVoiceRecording(target = "chat") {
  const btn = document.getElementById("chatVoiceBtn");
  if (uiState.wavRecStop) {
    uiState.wavRecStop();
    uiState.wavRecStop = null;
    if (btn) btn.classList.remove("recording");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    await audioCtx.resume();
    const src = audioCtx.createMediaStreamSource(stream);
    const proc = audioCtx.createScriptProcessor(4096, 1, 1);
    const pcmChunks = [];
    const waveSamples = [];
    const startedAt = Date.now();

    proc.onaudioprocess = (e) => {
      const ch = e.inputBuffer.getChannelData(0);
      pcmChunks.push(new Float32Array(ch));
      let peak = 0;
      for (let i = 0; i < ch.length; i += 32) peak = Math.max(peak, Math.abs(ch[i]));
      waveSamples.push(Math.min(100, Math.max(15, Math.round(peak * 220))));
    };

    src.connect(proc);
    proc.connect(audioCtx.destination);
    if (btn) btn.classList.add("recording");
    toast("Recording voice... Click mic again to send");

    uiState.wavRecStop = () => {
      proc.disconnect();
      src.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      const totalLen = pcmChunks.reduce((acc, a) => acc + a.length, 0);
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const c of pcmChunks) { merged.set(c, offset); offset += c.length; }
      const wavBlob = encodeWavBlob(merged, audioCtx.sampleRate);
      const durSec = (Date.now() - startedAt) / 1000;
      const wave = Array.from({ length: 28 }, (_, i) => waveSamples[Math.floor((i / 28) * waveSamples.length)] || 25);
      audioCtx.close().catch(() => {});

      const reader = new FileReader();
      reader.onloadend = async () => {
        if (target === "post") { uiState.draftVoice = reader.result; toast("Audio attached"); }
        else await sendChatMessage("voice", reader.result, { dur: formatSec(durSec), wave });
      };
      reader.readAsDataURL(wavBlob);
    };
  } catch { toast("Microphone access denied"); }
}

async function openCircleModal() {
  document.getElementById("modalCircle").classList.remove("hidden");
  try {
    uiState.circleStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 320, facingMode: "user" },
      audio: { echoCancellation: true, noiseSuppression: true }
    });
    const prev = document.getElementById("circleVideoPreview");
    prev.srcObject = uiState.circleStream;
    prev.muted = true;
    await prev.play().catch(() => {});
  } catch { toast("Camera or Microphone permission denied"); }
}

function toggleCircleRecording() {
  if (!uiState.circleStream) return;
  const btn = document.getElementById("circleRecordToggleBtn");
  if (uiState.mediaRecorder && uiState.mediaRecorder.state === "recording") {
    uiState.mediaRecorder.stop();
    btn.textContent = "Start Recording";
    return;
  }
  const mime = pickSupportedMime("video");
  const rec = mime ? new MediaRecorder(uiState.circleStream, { mimeType: mime }) : new MediaRecorder(uiState.circleStream);
  const chunks = [];
  uiState.mediaRecorder = rec;
  rec.ondataavailable = (e) => { if (e.data.size >= 1) chunks.push(e.data); };
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
    const reader = new FileReader();
    reader.onloadend = async () => {
      await sendChatMessage("circle", reader.result);
      closeModal("modalCircle");
    };
    reader.readAsDataURL(blob);
  };
  rec.start(100);
  btn.textContent = "Stop & Send";
}

function initGraffitiCanvas() {
  const canvas = document.getElementById("graffitiCanvas");
  if (!canvas || canvas.dataset.ready) return;
  canvas.dataset.ready = "1";
  const ctx = canvas.getContext("2d");
  ctx.lineCap = "round";
  let drawing = false;
  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener("mousedown", (e) => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
  canvas.addEventListener("mousemove", (e) => { if (!drawing) return; const p = getPos(e); ctx.strokeStyle = document.getElementById("graffitiColor").value; ctx.lineWidth = Number(document.getElementById("graffitiSize").value); ctx.lineTo(p.x, p.y); ctx.stroke(); });
  window.addEventListener("mouseup", () => { drawing = false; });
}

function renderFriends() {
  const state = vault.session.state;
  const listEl = document.getElementById("friendsList");
  const activeNowEl = document.getElementById("activeNowList");
  const addBox = document.getElementById("addFriendPanel");
  const countLbl = document.getElementById("friendsCountLabel");
  if (!listEl) return;

  document.querySelectorAll(".f-pill").forEach((p) => p.classList.toggle("active", p.dataset.friendTab === uiState.friendTab));
  if (addBox) addBox.classList.toggle("hidden", uiState.friendTab !== "add");

  const allFriends = Object.values(state.friends).filter((f) => !state.blocked.includes(f.uid));
  const onlineFriends = allFriends.filter((f) => f.online);
  const shown = uiState.friendTab === "blocked"
    ? state.blocked.map((uid) => ({ uid, displayName: uid.slice(0, 12), tag: "#BLOCKED", online: false }))
    : (uiState.friendTab === "online" ? onlineFriends : allFriends);

  if (countLbl) countLbl.textContent = `${uiState.friendTab.toUpperCase()} — ${shown.length}`;

  listEl.innerHTML = shown.map((f) => `
    <div class="d-friend-row">
      <div class="row-gap-sm">
        <div class="avatar-status-wrap">
          <div class="avatar-sm">${escapeHtml((f.displayName || "F")[0])}</div>
          <span class="status-badge-dot ${f.online ? "online" : "invisible"}"></span>
        </div>
        <div>
          <strong class="text-sm">${escapeHtml(f.displayName)}</strong>
          <small class="text-muted text-xs block">${f.online ? "Online • P2P Direct" : "Offline"}</small>
        </div>
      </div>
      <div class="btn-row">
        <button type="button" class="icon-btn-sm" data-chat-with="${f.uid}" title="Message">${Icons.chat}</button>
        <button type="button" class="icon-btn-sm" data-block-user="${f.uid}" title="Block">${Icons.block}</button>
      </div>
    </div>`).join("") || `<div class="empty-box">No users in this tab yet. Click "Add Friend" above to connect via link or QR.</div>`;

  if (activeNowEl) {
    activeNowEl.innerHTML = onlineFriends.length >= 1
      ? onlineFriends.map((f) => `
        <div class="active-card">
          <div class="row-gap-sm">
            <div class="avatar-xs">${escapeHtml((f.displayName || "F")[0])}</div>
            <div><strong class="text-sm block">${escapeHtml(f.displayName)}</strong><small class="text-xs text-success">Active on Knitly P2P</small></div>
          </div>
        </div>`).join("")
      : `<div class="active-card text-center"><strong class="text-sm block mb-1">It's quiet for now...</strong><p class="text-xs text-muted">When a friend comes online or starts a voice room, they'll show up here.</p></div>`;
  }
}

function renderFeed() {
  const state = vault.session.state;
  const list = document.getElementById("feedList");
  const musicBox = document.getElementById("musicList");
  if (!list) return;

  if (musicBox) {
    musicBox.innerHTML = state.music.map((tr, i) => `
      <div class="row-between p-2" style="background:var(--bg-main);border-radius:6px">
        <span class="text-sm">${escapeHtml(tr.name)}</span>
        <button type="button" class="btn btn-primary btn-xs" data-play-track="${i}">${Icons.play} Play</button>
      </div>`).join("") || `<small class="text-muted text-xs">No local audio tracks added yet.</small>`;
  }

  const visible = state.posts.filter((p) => !state.blocked.includes(p.authorUid));
  list.innerHTML = visible.map((p) => {
    const cleanText = escapeHtml(i18n.filterText(p.text, state.security.wordFilter)).replace(/(#[a-zA-Zа-яА-Я0-9_]+)/g, `<span class="post-hashtag">$1</span>`);
    const imgsHtml = (p.media || []).map((src) => `<img src="${src}" class="post-img" data-lightbox="${src}" alt="Media">`).join("");
    const liked = p.likes.includes(vault.session.uid);
    return `
      <article class="card">
        <div class="post-header">
          <div class="row-gap-sm"><div class="avatar-sm">${escapeHtml((p.authorName || "U")[0])}</div><div><strong class="text-sm">${escapeHtml(p.authorName)}</strong><small class="text-muted text-xs block">${i18n.formatTime(p.ts)}</small></div></div>
        </div>
        <div class="post-body">${cleanText}</div>
        ${imgsHtml}
        <div class="post-actions">
          <button type="button" class="btn-xs ${liked ? "btn-primary" : "btn-secondary"}" data-like-post="${p.id}">${Icons.heart} ${p.likes.length}</button>
          <button type="button" class="btn-xs ${p.saved ? "btn-primary" : "btn-secondary"}" data-save-post="${p.id}">${Icons.bookmark}</button>
        </div>
      </article>`;
  }).join("");
}

function renderSettingsTab(tabNum) {
  uiState.activeSettingsTab = Number(tabNum);
  document.querySelectorAll(".snav-item").forEach((b) => b.classList.toggle("active", Number(b.dataset.stab) === uiState.activeSettingsTab));
  const state = vault.session.state;
  const isPro = Boolean(state.pro && state.pro.active);
  const body = document.getElementById("settingsBody");
  if (!body) return;

  const tabs = {
    1: `<h3 class="mb-2">My Account</h3>
      <div class="setting-row"><div><strong class="text-sm">Display Name</strong></div><input type="text" id="setDisplayName" class="input-sm" style="max-width:190px" value="${escapeHtml(state.profile.displayName)}"></div>
      <div class="setting-row"><div><strong class="text-sm">Bio</strong></div><input type="text" id="setBio" class="input-sm" style="max-width:190px" value="${escapeHtml(state.profile.bio)}"></div>
      <button type="button" class="btn btn-primary btn-sm mt-2" data-action="save-profile-settings">Save Changes</button>`,
    2: `<h3 class="mb-2">Appearance</h3>
      <div class="setting-row"><div><strong class="text-sm">Theme</strong></div>
        <select id="setTheme" style="max-width:190px"><option value="graphite" ${state.profile.theme === "graphite" ? "selected" : ""}>Dark Ash</option><option value="daylight" ${state.profile.theme === "daylight" ? "selected" : ""}>Light</option><option value="oled" ${state.profile.theme === "oled" ? "selected" : ""}>OLED ${isPro ? "" : "(Pro)"}</option><option value="neon" ${state.profile.theme === "neon" ? "selected" : ""}>Midnight ${isPro ? "" : "(Pro)"}</option></select></div>
      <button type="button" class="btn btn-primary btn-sm mt-2" data-action="save-appearance">Apply</button>`,
    3: `<h3 class="mb-2">Privacy</h3>
      <div class="setting-row"><div><strong class="text-sm">Invisible Mode</strong><small class="text-muted text-xs block">Appear offline to peers</small></div><label class="switch"><input type="checkbox" id="setGhost" ${state.security.ghostMode ? "checked" : ""}><span class="slider"></span></label></div>`,
    4: `<h3 class="mb-2">Security</h3><div class="setting-row"><div><strong class="text-sm">Account ID</strong><small class="text-muted text-xs block">${vault.session.uid}</small></div><button type="button" class="btn btn-secondary btn-xs" data-action="copy-my-uid">Copy ID</button></div>`,
    6: `<h3 class="mb-2">P2P Network</h3><div class="setting-row"><div><strong class="text-sm">Offline Wi-Fi Handshake</strong></div><button type="button" class="btn btn-secondary btn-xs" data-action="open-offline-handshake">Open</button></div>`,
    8: `<h3 class="mb-2">Language & App Info</h3>
      <div class="setting-row"><div><strong class="text-sm">Language</strong></div><button type="button" class="btn btn-secondary btn-xs" data-action="toggle-lang">Switch (${i18n.lang.toUpperCase()})</button></div>
      <button type="button" class="btn btn-danger btn-sm mt-2" data-action="logout-app">Log Out</button>`
  };
  body.innerHTML = tabs[uiState.activeSettingsTab] || tabs[1];
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("hidden");
  if (id === "modalCircle" && uiState.circleStream) {
    uiState.circleStream.getTracks().forEach((t) => t.stop());
    uiState.circleStream = null;
  }
}

async function connectByInput(rawInput) {
  const val = rawInput.trim();
  if (!val) return;
  try {
    if (val.length >= 60) {
      const answer = await mesh.acceptManualSignal(val);
      if (answer) {
        document.getElementById("offlineLocalOffer").value = answer;
        document.getElementById("modalOffline").classList.remove("hidden");
        toast("Response code generated");
      } else toast("Direct P2P link established");
      return;
    }
    if (val.startsWith("knt_")) {
      const state = vault.session.state;
      state.friends[val] = { uid: val, displayName: val.slice(0, 10), tag: "#PEER", online: false };
      state.chats[val] = { id: val, type: "direct", title: val.slice(0, 10), peerUid: val, unread: 0, messages: [] };
      await vault.saveState();
      renderAll();
      toast("Friend added");
    }
  } catch (err) { toast(err.message || "Connection error"); }
}

async function playVoiceNote(msgId, src, btnEl) {
  const audio = uiState.playerAudio;
  if (uiState.activeVoiceId === msgId && !audio.paused) {
    audio.pause();
    if (btnEl) btnEl.innerHTML = Icons.play;
    return;
  }
  uiState.activeVoiceId = msgId;
  const base64Part = src.split(",")[1];
  if (!base64Part) return toast("Old incompatible audio format");
  const bin = atob(base64Part);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const mime = (src.match(/^data:([^;]+);/) || [])[1] || "audio/wav";
  const playUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));

  audio.src = playUrl;
  audio.volume = 1.0;
  audio.muted = false;
  if (btnEl) btnEl.innerHTML = Icons.pause;

  audio.ontimeupdate = () => {
    const box = document.getElementById(`voiceBox_${msgId}`);
    if (!box || !audio.duration) return;
    const activeCount = Math.floor((audio.currentTime / audio.duration) * 28);
    box.querySelectorAll(".wave-bar").forEach((bar, i) => bar.classList.toggle("played", i <= activeCount));
  };
  audio.onended = () => {
    if (btnEl) btnEl.innerHTML = Icons.play;
    uiState.activeVoiceId = null;
  };
  await audio.play().catch((err) => toast(`Audio error: ${err.message}`));
}

function bindGlobalEvents() {
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      uiState.authMode = tab.dataset.authMode;
      document.getElementById("authDisplayNameGroup").classList.toggle("hidden", uiState.authMode !== "register");
      document.getElementById("authTermsGroup").classList.toggle("hidden", uiState.authMode !== "register");
      document.getElementById("authRecoveryGroup").classList.toggle("hidden", uiState.authMode !== "restore");
    });
  });

  document.getElementById("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (uiState.authMode === "register" && !document.getElementById("authTermsCheck").checked) {
      return toast(i18n.lang === "ru" ? "Примите правила сообщества" : "Please accept the safety rules");
    }
    try {
      const state = await vault.registerOrLogin({
        mode: uiState.authMode,
        handle: document.getElementById("authHandle").value,
        password: document.getElementById("authPassword").value,
        displayName: document.getElementById("authDisplayName").value,
        backupData: document.getElementById("authSeedInput").value.trim()
      });
      await enterWorkspace(state);
    } catch (err) { toast(err.message); }
  });

  document.getElementById("authBackupFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { document.getElementById("authSeedInput").value = reader.result; toast("Vault loaded"); };
    reader.readAsText(file);
  });

  document.getElementById("postPhotoInput").addEventListener("change", async (e) => {
    const preview = document.getElementById("postMediaPreview");
    for (const f of Array.from(e.target.files || [])) {
      const res = await vault.callWorker("compressImageWebP", { blob: f, maxDim: 1280, quality: 0.78 });
      if (res && res.dataUrl) uiState.draftPhotos.push(res.dataUrl);
    }
    preview.classList.toggle("hidden", uiState.draftPhotos.length === 0);
    preview.innerHTML = uiState.draftPhotos.map((src) => `<img src="${src}" alt="Preview">`).join("");
  });

  document.getElementById("chatPhotoInput").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const res = await vault.callWorker("compressImageWebP", { blob: f, maxDim: 1024, quality: 0.78 });
    if (res && res.dataUrl) await sendChatMessage("image", res.dataUrl);
  });

  document.getElementById("avatarUploadInput").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const res = await vault.callWorker("compressImageWebP", { blob: f, maxDim: 320, quality: 0.82 });
    if (res && res.dataUrl) { vault.session.state.profile.avatar = res.dataUrl; await vault.saveState(); renderAll(); toast("Avatar updated"); }
  });

  document.getElementById("bannerUploadInput").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const res = await vault.callWorker("compressImageWebP", { blob: f, maxDim: 1200, quality: 0.8 });
    if (res && res.dataUrl) { vault.session.state.profile.banner = res.dataUrl; await vault.saveState(); renderAll(); toast("Cover updated"); }
  });

  document.getElementById("musicUploadInput").addEventListener("change", (e) => {
    Array.from(e.target.files || []).forEach((f) => vault.session.state.music.push({ name: f.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(f) }));
    renderFeed();
    toast("Tracks added");
  });

  document.getElementById("globalSearchInput").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    const resBox = document.getElementById("globalSearchResults");
    if (!q || !vault.session) { resBox.innerHTML = ""; return; }
    resBox.innerHTML = Object.values(vault.session.state.chats)
      .filter((c) => c.title.toLowerCase().includes(q))
      .map((c) => `<button type="button" class="dm-row" data-chat-with="${c.id}" data-close-modal="modalSearch">${escapeHtml(c.title)}</button>`).join("");
  });

  document.getElementById("chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMessage("text"); }
  });

  document.addEventListener("click", async (e) => {
    const navEl = e.target.closest("[data-nav]");
    if (navEl) { e.preventDefault(); selectSpace(null); return switchView(navEl.dataset.nav); }
    const spacePill = e.target.closest("[data-select-space]");
    if (spacePill) return selectSpace(spacePill.dataset.selectSpace);
    const spaceCh = e.target.closest("[data-space-ch]");
    if (spaceCh) { uiState.activeChannel = spaceCh.dataset.spaceCh; return selectSpace(uiState.activeSpaceId); }
    const friendTab = e.target.closest("[data-friend-tab]");
    if (friendTab) { uiState.friendTab = friendTab.dataset.friendTab; return renderFriends(); }
    const previewThemeBtn = e.target.closest("[data-preview-theme]");
    if (previewThemeBtn) { document.documentElement.setAttribute("data-theme", previewThemeBtn.dataset.previewTheme); return toast("Theme preview active"); }
    const stabBtn = e.target.closest("[data-stab]");
    if (stabBtn) return renderSettingsTab(stabBtn.dataset.stab);
    const closeBtn = e.target.closest("[data-close-modal]");
    if (closeBtn) return closeModal(closeBtn.dataset.closeModal);
    const lbImg = e.target.closest("[data-lightbox]");
    if (lbImg) { document.getElementById("lightboxImg").src = lbImg.dataset.lightbox; return document.getElementById("lightboxModal").classList.remove("hidden"); }
    const openChatBtn = e.target.closest("[data-open-chat]");
    if (openChatBtn) { uiState.activeChatId = openChatBtn.dataset.openChat; renderChats(); return switchView("chats"); }
    const chatWithBtn = e.target.closest("[data-chat-with]");
    if (chatWithBtn) { uiState.activeChatId = chatWithBtn.dataset.chatWith; renderChats(); return switchView("chats"); }
    const voiceBtn = e.target.closest("[data-play-voice-id]");
    if (voiceBtn) return playVoiceNote(voiceBtn.dataset.playVoiceId, voiceBtn.dataset.playSrc, voiceBtn);
    const circleVid = e.target.closest("[data-toggle-circle-play]");
    if (circleVid) { circleVid.muted = false; circleVid.volume = 1.0; circleVid.paused ? circleVid.play() : circleVid.pause(); return; }
    const playTrackBtn = e.target.closest("[data-play-track]");
    if (playTrackBtn) { const tr = vault.session.state.music[Number(playTrackBtn.dataset.playTrack)]; if (tr) playVoiceNote(`tr_${playTrackBtn.dataset.playTrack}`, tr.url, playTrackBtn); return; }
    const likeBtn = e.target.closest("[data-like-post]");
    if (likeBtn) { const post = vault.session.state.posts.find((x) => x.id === likeBtn.dataset.likePost); if (post) { const uid = vault.session.uid; post.likes = post.likes.includes(uid) ? post.likes.filter((u) => u !== uid) : [...post.likes, uid]; await vault.saveState(); renderFeed(); } return; }
    const savePostBtn = e.target.closest("[data-save-post]");
    if (savePostBtn) { const post = vault.session.state.posts.find((x) => x.id === savePostBtn.dataset.savePost); if (post) { post.saved = !post.saved; await vault.saveState(); renderFeed(); } return; }

    const actBtn = e.target.closest("[data-action]");
    if (!actBtn) return;
    const action = actBtn.dataset.action;

    if (action === "select-home-hub") selectSpace(null);
    else if (action === "toggle-mobile-drawer") document.getElementById("unifiedSidebar").classList.toggle("mobile-open");
    else if (action === "open-search") { document.getElementById("modalSearch").classList.remove("hidden"); document.getElementById("globalSearchInput").focus(); }
    else if (action === "toggle-lang") { i18n.setLang(i18n.lang === "en" ? "ru" : "en"); if (vault.session) renderAll(); }
    else if (action === "accept-suggested-lang") { localStorage.setItem("knitly_lang_asked", "1"); i18n.setLang("ru"); document.getElementById("langBanner").classList.add("hidden"); }
    else if (action === "dismiss-suggested-lang") { localStorage.setItem("knitly_lang_asked", "1"); document.getElementById("langBanner").classList.add("hidden"); }
    else if (action === "guest-sandbox") await enterWorkspace(await vault.startGuestDemo());
    else if (action === "toggle-dock-mute") { document.getElementById("dockMuteBtn").classList.toggle("muted"); if (mesh) mesh.toggleMute(); }
    else if (action === "toggle-dock-deafen") document.getElementById("dockDeafenBtn").classList.toggle("muted");
    else if (action === "toggle-status-menu") { const s = vault.session.state; s.security.ghostMode = !s.security.ghostMode; await vault.saveState(); renderChromeAndDmList(); }
    else if (action === "create-group") { const name = prompt("Group Name:"); if (!name) return; const id = `grp_${Date.now()}`; vault.session.state.chats[id] = { id, type: "group", title: name.trim(), messages: [] }; uiState.activeChatId = id; await vault.saveState(); renderChats(); switchView("chats"); }
    else if (action === "publish-post") { const inp = document.getElementById("postInput"); const text = inp.value.trim(); if (!text && uiState.draftPhotos.length === 0) return; vault.session.state.posts.unshift({ id: `p_${Date.now()}`, authorUid: vault.session.uid, authorName: vault.session.state.profile.displayName, text, media: [...uiState.draftPhotos], likes: [], saved: false, ts: Date.now() }); inp.value = ""; uiState.draftPhotos = []; document.getElementById("postMediaPreview").classList.add("hidden"); await vault.saveState(); renderFeed(); }
    else if (action === "toggle-post-poll") document.getElementById("postPollBuilder").classList.toggle("hidden");
    else if (action === "record-post-voice") await toggleVoiceRecording("post");
    else if (action === "record-chat-voice") await toggleVoiceRecording("chat");
    else if (action === "record-circle") await openCircleModal();
    else if (action === "toggle-circle-rec") toggleCircleRecording();
    else if (action === "toggle-circle-flash") document.getElementById("circleSheetBox").classList.toggle("flash-on");
    else if (action === "send-message") await sendChatMessage("text");
    else if (action === "toggle-chat-drawer") document.getElementById("chatAttachDrawer").classList.toggle("hidden");
    else if (action === "toggle-spoiler") { uiState.msgSpoiler = !uiState.msgSpoiler; toast(uiState.msgSpoiler ? "Spoiler ON" : "Spoiler OFF"); }
    else if (action === "toggle-onetime") { uiState.msgOneTime = !uiState.msgOneTime; toast(uiState.msgOneTime ? "View Once ON" : "View Once OFF"); }
    else if (action === "open-graffiti") { document.getElementById("modalGraffiti").classList.remove("hidden"); initGraffitiCanvas(); }
    else if (action === "clear-graffiti") { const c = document.getElementById("graffitiCanvas"); c.getContext("2d").clearRect(0, 0, c.width, c.height); }
    else if (action === "send-graffiti") { await sendChatMessage("graffiti", document.getElementById("graffitiCanvas").toDataURL("image/webp", 0.8)); closeModal("modalGraffiti"); }
    else if (action === "open-invite") { const link = `${location.origin}${location.pathname}#invite=${vault.session.uid}`; document.getElementById("inviteLinkOutput").value = link; drawVisualQr(document.getElementById("inviteQrCanvas"), link); document.getElementById("modalInvite").classList.remove("hidden"); }
    else if (action === "copy-invite") { await navigator.clipboard.writeText(document.getElementById("inviteLinkOutput").value); toast("Link copied"); }
    else if (action === "open-offline-handshake") { document.getElementById("modalOffline").classList.remove("hidden"); document.getElementById("offlineLocalOffer").value = await mesh.createManualOffer(); }
    else if (action === "copy-offline-code") { await navigator.clipboard.writeText(document.getElementById("offlineLocalOffer").value); toast("Code copied"); }
    else if (action === "apply-offline-code") await connectByInput(document.getElementById("offlineRemoteCode").value);
    else if (action === "connect-peer-input") await connectByInput(document.getElementById("friendSearchInput").value);
    else if (action === "buy-pro-link") PRO_PAYMENT_URL ? window.open(PRO_PAYMENT_URL, "_blank") : toast("Payments launching soon — activate a license key below");
    else if (action === "activate-pro-key") { try { await vault.verifyAndApplyProCert(document.getElementById("proKeyInput").value); applyThemeAndAccent(vault.session.state); renderAll(); toast("Knitly Pro Activated"); } catch (err) { toast(err.message); } }
    else if (action === "export-vault") { const a = document.createElement("a"); a.href = URL.createObjectURL(await vault.exportKnitlyFile()); a.download = `${vault.session.state.profile.handle}.knitly`; a.click(); }
    else if (action === "create-space") { const name = prompt("Space Name:"); if (!name) return; const id = `sp_${Date.now()}`; vault.session.state.spaces[id] = { id, name: name.trim() }; await vault.saveState(); renderChromeAndDmList(); selectSpace(id); }
    else if (action === "start-audio-call" || action === "join-space-voice") { try { await mesh.startMediaCall({ video: false }); document.getElementById("voiceDockStrip").classList.remove("hidden"); toast("Voice connected"); } catch { toast("Microphone permission required"); } }
    else if (action === "call-screen" || action === "share-space-screen") { try { await mesh.startMediaCall({ screen: true }); toast("Screen sharing started"); } catch { toast("Cancelled"); } }
    else if (action === "call-end") { mesh.stopMediaCall(); document.getElementById("voiceDockStrip").classList.add("hidden"); }
    else if (action === "save-profile-settings") { const s = vault.session.state; s.profile.displayName = document.getElementById("setDisplayName").value.trim() || s.profile.displayName; s.profile.bio = document.getElementById("setBio").value.trim(); await vault.saveState(); renderAll(); toast("Saved"); }
    else if (action === "save-appearance") { const s = vault.session.state; s.profile.theme = document.getElementById("setTheme").value; applyThemeAndAccent(s); await vault.saveState(); toast("Theme updated"); }
    else if (action === "copy-my-uid") { await navigator.clipboard.writeText(vault.session.uid); toast("ID copied"); }
    else if (action === "open-creator-gate") document.getElementById("modalCreator").classList.remove("hidden");
    else if (action === "unlock-creator") { if (document.getElementById("creatorMasterPass").value.trim().length >= 6) { document.getElementById("creatorUnlockBox").classList.add("hidden"); document.getElementById("creatorToolsBox").classList.remove("hidden"); if (vault.session) document.getElementById("creatorMyUid").value = vault.session.uid; } else toast("Enter Creator secret (6+ chars)"); }
    else if (action === "issue-pro-key") { if (!vault.session) return toast("Sign into your account first"); document.getElementById("creatorGeneratedOut").value = await vault.issueCreatorProCert(vault.session.state.keys.signPrivJwk, document.getElementById("creatorTargetUid").value, 3650); }
    else if (action === "logout-app" || action === "reload-clean") {
      localStorage.removeItem("knitly_saved_session");
      location.reload();
    }
  });
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
bootstrap();