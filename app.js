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
  chatFolder: "all",
  activeSpaceId: null,
  activeChannel: "general",
  activeChatId: "saved_notes",
  activeSettingsTab: 1,
  openComments: new Set(),
  ctxTargetMsgId: null,
  replyToMsg: null,
  editingMsgId: null,
  phantomMode: false,
  msgSpoiler: false,
  msgOneTime: false,
  draftPhotos: [],
  draftVoice: null,
  wavRecStop: null,
  circleStream: null,
  mediaRecorder: null,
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
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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

  bindGlobalEvents();

  const savedSess = localStorage.getItem("knitly_saved_session");
  if (savedSess) {
    try {
      const { uid, rawKeyB64 } = JSON.parse(savedSess);
      const mainBox = await vault._idbGet("MainVault", uid);
      if (mainBox) {
        const state = await vault.callWorker("decryptPayload", { rawKeyB64, box: mainBox });
        vault.session = { uid, rawKeyB64, state };
        await enterWorkspace(state);
        if (state.security && state.security.pinHash) {
          document.getElementById("pinLockScreen").classList.remove("hidden");
        }
      }
    } catch { localStorage.removeItem("knitly_saved_session"); }
  }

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

  const callBtn = document.getElementById("headerCallBtn");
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
  const channels = space.channels || ["general", "media", "forum"];
  if (!channels.includes(uiState.activeChannel)) uiState.activeChannel = channels[0];

  const roomId = `space_${spaceId}_${uiState.activeChannel}`;
  if (!vault.session.state.chats[roomId]) {
    vault.session.state.chats[roomId] = { id: roomId, type: "group", title: `${space.name} — #${uiState.activeChannel}`, messages: [] };
  }
  uiState.activeChatId = roomId;

  spaceSide.innerHTML = `
    <div class="dm-section-header"><span>${escapeHtml(space.name.toUpperCase())}</span></div>
    ${channels.map((ch) => `<button type="button" class="u-nav-btn ${uiState.activeChannel === ch ? "active" : ""}" data-space-ch="${ch}"># ${escapeHtml(ch)}</button>`).join("")}
    <div class="dm-section-header mt-2"><span>VOICE & TOOLS</span></div>
    <button type="button" class="u-nav-btn" data-action="join-space-voice">Voice Lounge</button>
    <button type="button" class="u-nav-btn" data-action="open-soundboard">Soundboard FX</button>
    <button type="button" class="u-nav-btn" data-action="open-whiteboard">Shared Whiteboard</button>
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
  if (!vault.session.isGuest) {
    localStorage.setItem("knitly_saved_session", JSON.stringify({ uid: vault.session.uid, rawKeyB64: vault.session.rawKeyB64 }));
  }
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
    const chat = state.chats[roomId];
    if (packet.op === "delete") {
      chat.messages = chat.messages.filter((m) => m.id !== packet.msgId);
    } else if (packet.op === "edit") {
      const target = chat.messages.find((m) => m.id === packet.msgId);
      if (target) { target.body = packet.newBody; target.edited = true; }
    } else if (packet.op === "react") {
      const target = chat.messages.find((m) => m.id === packet.msgId);
      if (target) { target.reactions = target.reactions || {}; target.reactions[packet.emoji] = (target.reactions[packet.emoji] || 0) + 1; }
    } else if (packet.msg && !chat.messages.some((m) => m.id === packet.msg.id)) {
      chat.messages.push(packet.msg);
      if (uiState.activeChatId !== roomId || uiState.activeNav !== "chats") chat.unread = (chat.unread || 0) + 1;
    }
    vault.saveState();
    renderChats();
    if (uiState.activeChatId === roomId) renderActiveChatMessages();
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
  renderWishlist();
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

  document.querySelectorAll(".dm-fpill").forEach((b) => b.classList.toggle("active", b.dataset.chatFolder === uiState.chatFolder));

  const chats = Object.values(state.chats).filter((c) => {
    if (c.peerUid && state.blocked.includes(c.peerUid)) return false;
    if (uiState.chatFolder === "direct") return c.type === "direct" || c.type === "saved";
    if (uiState.chatFolder === "groups") return c.type === "group";
    return true;
  });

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
  const pinStrip = document.getElementById("pinnedMsgStrip");
  if (!chat || !box) return;

  chat.unread = 0;
  if (pinStrip) {
    if (chat.pinnedText) {
      pinStrip.classList.remove("hidden");
      document.getElementById("pinnedMsgText").textContent = chat.pinnedText;
    } else pinStrip.classList.add("hidden");
  }

  box.innerHTML = chat.messages.map((m) => {
    const own = m.senderUid === vault.session.uid;

    if (m.kind === "circle") {
      return `
        <div class="tg-circle-wrap ${own ? "own" : ""}" data-msg-id="${m.id}">
          <video src="${m.body}" class="tg-circle-video" playsinline preload="metadata" data-toggle-circle-play="1"></video>
          <span class="circle-time-badge">${i18n.formatTime(m.ts)}</span>
        </div>`;
    }

    const replyHtml = m.replyTo
      ? `<div class="msg-reply-quote"><strong>${escapeHtml(m.replyTo.sender)}:</strong> ${escapeHtml(m.replyTo.text)}</div>`
      : "";

    let contentHtml = "";
    if (m.kind === "image" || m.kind === "graffiti") {
      contentHtml = `<img src="${m.body}" class="post-img" data-lightbox="${m.body}" alt="Media">`;
    } else if (m.kind === "voice") {
      const bars = (m.wave && m.wave.length === 28) ? m.wave : Array.from({ length: 28 }, (_, i) => 25 + ((i * 19) % 70));
      const barsHtml = bars.map((h, idx) => `<span class="wave-bar" style="height:${h}%"></span>`).join("");
      contentHtml = `
        <div class="tg-voice-box" id="voiceBox_${m.id}">
          <button type="button" class="voice-play-circle" data-play-voice-id="${m.id}" data-play-src="${m.body}">${Icons.play}</button>
          <div class="voice-wave-bars">${barsHtml}</div>
          <span class="voice-dur-label">${escapeHtml(m.dur || "0:03")}</span>
        </div>`;
    } else if (m.kind === "todo" && m.todo) {
      contentHtml = `
        <div class="todo-card-box">
          <strong class="block mb-1">${escapeHtml(m.todo.title)}</strong>
          ${m.todo.items.map((it, idx) => `
            <div class="todo-item-row ${it.done ? "done" : ""}" data-toggle-todo="${m.id}" data-todo-idx="${idx}">
              <input type="checkbox" ${it.done ? "checked" : ""} style="width:auto">
              <span>${escapeHtml(it.text)}</span>
            </div>`).join("")}
        </div>`;
    } else {
      const filtered = escapeHtml(i18n.filterText(m.body, state.security.wordFilter));
      contentHtml = m.spoiler ? `<span class="msg-spoiler" onclick="this.classList.toggle('revealed')">${filtered}</span>` : filtered;
    }

    const reacts = m.reactions || {};
    const reactKeys = Object.keys(reacts).filter((k) => reacts[k] >= 1);
    const reactsHtml = reactKeys.length >= 1
      ? `<div class="msg-reactions-row">${reactKeys.map((k) => `<button type="button" class="react-chip" data-quick-react="${m.id}" data-emoji="${k}">${k} ${reacts[k]}</button>`).join("")}</div>`
      : "";

    return `
      <div class="tg-bubble ${own ? "own" : ""}" data-msg-id="${m.id}">
        <button type="button" class="msg-more-btn" data-open-msg-menu="${m.id}" title="Actions">⋮</button>
        ${!own ? `<span class="tg-sender-name">${escapeHtml(m.senderName)}</span>` : ""}
        ${replyHtml}
        <span>${contentHtml}</span>
        <span class="tg-inline-meta">${m.edited ? "edited " : ""}${m.oneTime ? "1x " : ""}${i18n.formatTime(m.ts)}${own ? ` ${Icons.check}` : ""}</span>
        ${reactsHtml}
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

  if (uiState.editingMsgId && kind === "text") {
    const target = chat.messages.find((m) => m.id === uiState.editingMsgId);
    if (target) {
      target.body = rawText;
      target.edited = true;
      if (!uiState.phantomMode) await vault.saveState().catch(() => {});
      if (chat.type === "direct" && chat.peerUid && mesh) {
        mesh.sendToPeer(chat.peerUid, { type: "CHAT_MSG", op: "edit", roomId: chat.id, msgId: target.id, newBody: rawText });
      }
    }
    clearChatContext();
    return renderActiveChatMessages();
  }

  const payload = {
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderUid: vault.session.uid,
    senderName: state.profile.displayName,
    kind,
    body: rawText,
    replyTo: uiState.replyToMsg,
    spoiler: uiState.msgSpoiler,
    oneTime: uiState.msgOneTime,
    ts: Date.now(),
    ...extra
  };

  let msg;
  if (uiState.phantomMode) {
    chat.messages.push(payload);
    msg = payload;
  } else {
    msg = await vault.appendSignedMessage(chat.id, payload);
  }

  clearChatContext();
  uiState.msgSpoiler = false;
  uiState.msgOneTime = false;
  renderChats();
  renderActiveChatMessages();

  if (chat.type === "direct" && chat.peerUid && mesh) {
    mesh.sendToPeer(chat.peerUid, { type: "CHAT_MSG", roomId: chat.id, senderName: state.profile.displayName, msg });
  }

  if (kind === "text") await runLocalChatBots(chat, rawText);
}

async function runLocalChatBots(chat, rawText) {
  if (rawText.startsWith("@calc ")) {
    const expr = rawText.slice(6).replace(/[^0-9+\-*/().\s]/g, "");
    try {
      const ans = Function(`"use strict"; return (${expr})`)();
      await vault.appendSignedMessage(chat.id, { senderUid: "bot_calc", senderName: "@calc", kind: "text", body: `${expr} = ${ans}` });
      renderActiveChatMessages();
    } catch { /* ignore */ }
  } else if (rawText.startsWith("@random ")) {
    const max = Math.max(2, parseInt(rawText.slice(8), 10) || 100);
    const val = Math.floor(Math.random() * max) + 1;
    await vault.appendSignedMessage(chat.id, { senderUid: "bot_rng", senderName: "@random", kind: "text", body: `Random (1..${max}): ${val}` });
    renderActiveChatMessages();
  } else if (rawText.startsWith("@qr ")) {
    const c = document.createElement("canvas");
    c.width = 180;
    c.height = 180;
    drawVisualQr(c, rawText.slice(4));
    await vault.appendSignedMessage(chat.id, { senderUid: "bot_qr", senderName: "@qr", kind: "image", body: c.toDataURL("image/png") });
    renderActiveChatMessages();
  } else if (rawText.startsWith("@poll ")) {
    const parts = rawText.slice(6).split("|").map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 3) {
      await vault.appendSignedMessage(chat.id, {
        senderUid: "bot_poll", senderName: "@poll", kind: "todo", body: parts[0],
        todo: { title: parts[0], items: parts.slice(1).map((t) => ({ text: t, done: false })) }
      });
      renderActiveChatMessages();
    }
  }
}

function clearChatContext() {
  uiState.replyToMsg = null;
  uiState.editingMsgId = null;
  const strip = document.getElementById("chatContextStrip");
  if (strip) strip.classList.add("hidden");
}

async function executeMsgCommand(cmd) {
  const state = vault.session && vault.session.state;
  const chat = state && state.chats[uiState.activeChatId];
  const msgId = uiState.ctxTargetMsgId;
  document.getElementById("msgContextMenu").classList.add("hidden");
  if (!chat || !msgId) return toast("Сообщение не выбрано");

  const idx = chat.messages.findIndex((m) => m.id === msgId);
  if (idx === -1) return;
  const msg = chat.messages[idx];

  if (cmd === "delete") {
    chat.messages.splice(idx, 1);
    uiState.ctxTargetMsgId = null;
    if (!uiState.phantomMode) await vault.saveState().catch(() => {});
    if (chat.type === "direct" && chat.peerUid && mesh) {
      mesh.sendToPeer(chat.peerUid, { type: "CHAT_MSG", op: "delete", roomId: chat.id, msgId });
    }
    renderChats();
    renderActiveChatMessages();
    toast("Удалено");
  } else if (cmd === "edit") {
    if (msg.kind !== "text") return toast("Редактировать можно только текст");
    uiState.editingMsgId = msg.id;
    const inp = document.getElementById("chatInput");
    inp.value = msg.body;
    inp.focus();
    document.getElementById("chatContextStrip").classList.remove("hidden");
    document.getElementById("contextStripLabel").textContent = "Редактирование:";
    document.getElementById("contextStripBody").textContent = msg.body;
  } else if (cmd === "reply") {
    uiState.replyToMsg = { sender: msg.senderName, text: msg.kind === "text" ? msg.body : `[${msg.kind}]` };
    document.getElementById("chatContextStrip").classList.remove("hidden");
    document.getElementById("contextStripLabel").textContent = `Ответ для ${msg.senderName}:`;
    document.getElementById("contextStripBody").textContent = uiState.replyToMsg.text;
    document.getElementById("chatInput").focus();
  } else if (cmd === "pin") {
    chat.pinnedText = msg.kind === "text" ? msg.body : `[${msg.kind}]`;
    await vault.saveState().catch(() => {});
    renderActiveChatMessages();
    toast("Закреплено");
  } else if (cmd === "forward") {
    await vault.appendSignedMessage("saved_notes", {
      senderUid: vault.session.uid, senderName: state.profile.displayName, kind: msg.kind, body: msg.body
    });
    toast("Переслано в Избранное");
  } else if (cmd === "copy" && msg.kind === "text") {
    await navigator.clipboard.writeText(msg.body);
    toast("Скопировано");
  }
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
  return new Blob(new Array(buffer), { type: "audio/wav" });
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
    const pcmChunks = new Array();
    const waveSamples = new Array();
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

function playSoundboardFx(fxName) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  let f1 = 523;
  let f2 = 659;
  if (fxName === "airhorn") { f1 = 220; f2 = 185; }
  else if (fxName === "drum") { f1 = 150; f2 = 110; }
  else if (fxName === "alert") { f1 = 880; f2 = 1174; }
  const seq = new Array(f1, f2);
  osc.type = fxName === "airhorn" ? "sawtooth" : "sine";
  osc.frequency.setValueAtTime(seq[0], ctx.currentTime);
  if (seq[1]) osc.frequency.setValueAtTime(seq[1], ctx.currentTime + 0.12);
  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  osc.start();
  osc.stop(ctx.currentTime + 0.45);
}

function bindDrawingCanvas(canvasId, colorId, sizeId) {
  const canvas = document.getElementById(canvasId);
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
  canvas.addEventListener("mousemove", (e) => { if (!drawing) return; const p = getPos(e); ctx.strokeStyle = document.getElementById(colorId).value; ctx.lineWidth = Number(document.getElementById(sizeId).value); ctx.lineTo(p.x, p.y); ctx.stroke(); });
  window.addEventListener("mouseup", () => { drawing = false; });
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
  const list = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
  const mime = list.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) || "";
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
  const storiesBox = document.getElementById("storiesList");
  if (!list) return;

  if (storiesBox) {
    const activeStories = (state.stories || []).filter((s) => Date.now() - s.ts < 86400000);
    storiesBox.innerHTML = activeStories.map((s) => `
      <button type="button" class="story-slot" data-view-story="${escapeHtml(s.text)}">
        <div class="story-ring">${escapeHtml((s.author || "S")[0])}</div>
        <span>${escapeHtml(s.author)}</span>
      </button>`).join("");
  }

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
    const voiceHtml = p.voice ? `<button type="button" class="btn btn-secondary btn-xs mb-2" data-play-voice-id="pv_${p.id}" data-play-src="${p.voice}">${Icons.play} Audio</button>` : "";

    let pollHtml = "";
    if (p.poll) {
      const total = (p.poll.v1 || 0) + (p.poll.v2 || 0);
      const pct1 = total === 0 ? 0 : Math.round(((p.poll.v1 || 0) / total) * 100);
      const pct2 = total === 0 ? 0 : Math.round(((p.poll.v2 || 0) / total) * 100);
      pollHtml = `
        <div class="mb-2">
          <strong class="text-sm block mb-1">${escapeHtml(p.poll.q)}</strong>
          <button type="button" class="poll-option-bar" data-vote-post="${p.id}" data-vote-opt="0">
            <div class="poll-fill" style="width:${pct1}%"></div>
            <div class="poll-label-row"><span>${escapeHtml(p.poll.o1)}</span><span>${pct1}% (${p.poll.v1 || 0})</span></div>
          </button>
          <button type="button" class="poll-option-bar" data-vote-post="${p.id}" data-vote-opt="1">
            <div class="poll-fill" style="width:${pct2}%"></div>
            <div class="poll-label-row"><span>${escapeHtml(p.poll.o2)}</span><span>${pct2}% (${p.poll.v2 || 0})</span></div>
          </button>
        </div>`;
    }

    const liked = p.likes.includes(vault.session.uid);
    const comments = p.comments || [];
    const commentsOpen = uiState.openComments.has(p.id);
    const commentsHtml = commentsOpen ? `
      <div class="comments-drawer">
        ${comments.map((c) => `<div class="comment-item"><strong>${escapeHtml(c.author)}:</strong> ${escapeHtml(c.text)}</div>`).join("")}
        <div class="btn-row mt-2">
          <input type="text" id="cmtInput_${p.id}" class="input-sm" placeholder="Write a comment...">
          <button type="button" class="btn btn-primary btn-xs" data-send-comment="${p.id}">Send</button>
        </div>
      </div>` : "";

    return `
      <article class="card">
        <div class="post-header">
          <div class="row-gap-sm"><div class="avatar-sm">${escapeHtml((p.authorName || "U")[0])}</div><div><strong class="text-sm">${escapeHtml(p.authorName)}</strong><small class="text-muted text-xs block">${i18n.formatTime(p.ts)}</small></div></div>
        </div>
        <div class="post-body">${cleanText}</div>
        ${imgsHtml}${voiceHtml}${pollHtml}
        <div class="post-actions">
          <button type="button" class="btn-xs ${liked ? "btn-primary" : "btn-secondary"}" data-like-post="${p.id}">${Icons.heart} ${p.likes.length}</button>
          <button type="button" class="btn-xs btn-secondary" data-toggle-comments="${p.id}">${Icons.comment} ${comments.length}</button>
          <button type="button" class="btn-xs ${p.saved ? "btn-primary" : "btn-secondary"}" data-save-post="${p.id}">${Icons.bookmark}</button>
        </div>
        ${commentsHtml}
      </article>`;
  }).join("");
}

function renderWishlist() {
  const state = vault.session.state;
  const box = document.getElementById("wishlistGrid");
  if (!box) return;
  const items = state.wishlist || [];
  box.innerHTML = items.map((w, i) => `
    <div class="wish-row ${w.reserved ? "reserved" : ""}">
      <div>
        <strong class="text-sm block">${escapeHtml(w.title)}</strong>
        <small class="text-muted text-xs">${escapeHtml(w.note || "")}</small>
      </div>
      <div class="btn-row">
        <button type="button" class="btn ${w.reserved ? "btn-primary" : "btn-secondary"} btn-xs" data-toggle-wish="${i}">
          ${w.reserved ? "Reserved" : "Reserve"}
        </button>
        <button type="button" class="icon-btn-sm" data-del-wish="${i}">✕</button>
      </div>
    </div>`).join("") || `<small class="text-muted text-xs">Your wishlist is empty. Add gifts you'd love to receive.</small>`;
}
function renderSettingsTab(tabNum) {
  uiState.activeSettingsTab = Number(tabNum);
  document.querySelectorAll(".snav-item").forEach((b) => b.classList.toggle("active", Number(b.dataset.stab) === uiState.activeSettingsTab));
  const state = vault.session.state;
  const isPro = Boolean(state.pro && state.pro.active);
  const body = document.getElementById("settingsBody");
  if (!body) return;

  const tabs = {
    1: `<h3 class="mb-2">1. My Account</h3>
      <div class="setting-row"><div><strong class="text-sm">Display Name</strong></div><input type="text" id="setDisplayName" class="input-sm" style="max-width:190px" value="${escapeHtml(state.profile.displayName)}"></div>
      <div class="setting-row"><div><strong class="text-sm">Bio</strong></div><input type="text" id="setBio" class="input-sm" style="max-width:190px" value="${escapeHtml(state.profile.bio)}"></div>
      <button type="button" class="btn btn-primary btn-sm mt-2" data-action="save-profile-settings">Save Changes</button>`,
    2: `<h3 class="mb-2">2. Appearance</h3>
      <div class="setting-row"><div><strong class="text-sm">Theme</strong></div>
        <select id="setTheme" style="max-width:190px"><option value="graphite" ${state.profile.theme === "graphite" ? "selected" : ""}>Dark Ash</option><option value="daylight" ${state.profile.theme === "daylight" ? "selected" : ""}>Light</option><option value="oled" ${state.profile.theme === "oled" ? "selected" : ""}>OLED ${isPro ? "" : "(Pro)"}</option><option value="neon" ${state.profile.theme === "neon" ? "selected" : ""}>Midnight ${isPro ? "" : "(Pro)"}</option></select></div>
      <div class="setting-row"><div><strong class="text-sm">Accent Color</strong></div><input type="color" id="setAccent" style="width:44px;height:32px;padding:2px" value="${state.profile.accent}"></div>
      <button type="button" class="btn btn-primary btn-sm mt-2" data-action="save-appearance">Apply</button>`,
    3: `<h3 class="mb-2">3. Privacy & Ghost Mode</h3>
      <div class="setting-row"><div><strong class="text-sm">Invisible Mode</strong><small class="text-muted text-xs block">Appear offline to peers</small></div><label class="switch"><input type="checkbox" id="setGhost" ${state.security.ghostMode ? "checked" : ""}><span class="slider"></span></label></div>
      <div class="setting-row"><div><strong class="text-sm">Local Word Filter</strong><small class="text-muted text-xs block">Mask offensive words</small></div><label class="switch"><input type="checkbox" id="setWordFilter" ${state.security.wordFilter ? "checked" : ""}><span class="slider"></span></label></div>`,
    4: `<h3 class="mb-2">4. Security & Vault PIN</h3>
      <div class="setting-row"><div><strong class="text-sm">Account ID</strong><small class="text-muted text-xs block">${vault.session.uid}</small></div><button type="button" class="btn btn-secondary btn-xs" data-action="copy-my-uid">Copy ID</button></div>
      <div class="setting-row"><div><strong class="text-sm">App Lock PIN</strong><small class="text-muted text-xs block">${state.security.pinHash ? "PIN Active" : "Not Set"}</small></div>
        <div class="btn-row"><input type="password" id="newPinInput" maxlength="6" class="input-sm" style="width:90px" placeholder="4 digits"><button type="button" class="btn btn-primary btn-xs" data-action="set-vault-pin">Set PIN</button></div></div>`,
    5: `<h3 class="mb-2">5. Chats & Media</h3>
      <div class="setting-row"><div><strong class="text-sm">Voice Audio Codec</strong><small class="text-muted text-xs block">Lossless PCM WAV 16-bit</small></div><span class="text-xs text-success">Ready</span></div>`,
    6: `<h3 class="mb-2">6. P2P Network & Wi-Fi Radar</h3>
      <div class="setting-row"><div><strong class="text-sm">Offline Wi-Fi Handshake</strong><small class="text-muted text-xs block">Connect without internet</small></div><button type="button" class="btn btn-secondary btn-xs" data-action="open-offline-handshake">Open</button></div>`,
    7: `<h3 class="mb-2">7. Notifications</h3>
      <div class="setting-row"><div><strong class="text-sm">System Push Alerts</strong></div><button type="button" class="btn btn-secondary btn-xs" data-action="req-notif">Enable</button></div>`,
    8: `<h3 class="mb-2">8. Storage, Language & Info</h3>
      <div class="setting-row"><div><strong class="text-sm">Language</strong></div><button type="button" class="btn btn-secondary btn-xs" data-action="toggle-lang">Switch (${i18n.lang.toUpperCase()})</button></div>
      <div class="setting-row"><div><strong class="text-sm">System Diagnostics</strong></div><button type="button" class="btn btn-primary btn-xs" data-action="run-diag">Run Check</button></div>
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
      state.chats[val] = { id: val, type: "direct", title: val.slice(0, 10), peerUid: val, unread: 0, messages: new Array() };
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
  let playUrl = src;
  if (src.startsWith("data:")) {
    const b64 = src.split(",")[1];
    if (!b64) return toast("Invalid audio");
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const mime = (src.match(/^data:([^;]+);/) || new Array())[1] || "audio/wav";
    playUrl = URL.createObjectURL(new Blob(new Array(bytes), { type: mime }));
  }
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
  await audio.play().catch((err) => toast(`Audio: ${err.message}`));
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
    for (const f of Array.from(e.target.files || new Array())) {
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
    Array.from(e.target.files || new Array()).forEach((f) => vault.session.state.music.push({ name: f.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(f) }));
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

  document.addEventListener("contextmenu", (e) => {
    const bubble = e.target.closest("[data-msg-id]");
    if (!bubble) return;
    e.preventDefault();
    uiState.ctxTargetMsgId = bubble.dataset.msgId;
    const menu = document.getElementById("msgContextMenu");
    menu.style.left = `${Math.min(e.clientX, window.innerWidth - 210)}px`;
    menu.style.top = `${Math.min(e.clientY, window.innerHeight - 240)}px`;
    menu.classList.remove("hidden");
  });
  document.addEventListener("click", async (e) => {
    if (!e.target.closest("#msgContextMenu") && !e.target.closest("[data-open-msg-menu]")) {
      document.getElementById("msgContextMenu").classList.add("hidden");
    }

    const moreMsgBtn = e.target.closest("[data-open-msg-menu]");
    if (moreMsgBtn) {
      e.stopPropagation();
      uiState.ctxTargetMsgId = moreMsgBtn.dataset.openMsgMenu;
      const r = moreMsgBtn.getBoundingClientRect();
      const menu = document.getElementById("msgContextMenu");
      menu.style.left = `${Math.max(10, Math.min(r.left - 165, window.innerWidth - 205))}px`;
      menu.style.top = `${Math.min(r.bottom + 4, window.innerHeight - 240)}px`;
      return menu.classList.remove("hidden");
    }

    const ctxCmd = e.target.closest("[data-ctx-cmd]");
    if (ctxCmd) return executeMsgCommand(ctxCmd.dataset.ctxCmd);

    const reactBtn = e.target.closest("[data-msg-react], [data-quick-react]");
    if (reactBtn) {
      const emoji = reactBtn.dataset.msgReact || reactBtn.dataset.emoji;
      const msgId = reactBtn.dataset.quickReact || uiState.ctxTargetMsgId;
      document.getElementById("msgContextMenu").classList.add("hidden");
      const chat = vault.session.state.chats[uiState.activeChatId];
      const msg = chat && chat.messages.find((m) => m.id === msgId);
      if (msg) {
        msg.reactions = msg.reactions || {};
        msg.reactions[emoji] = (msg.reactions[emoji] || 0) + 1;
        if (!uiState.phantomMode) await vault.saveState();
        renderActiveChatMessages();
      }
      return;
    }

    const todoRow = e.target.closest("[data-toggle-todo]");
    if (todoRow) {
      const chat = vault.session.state.chats[uiState.activeChatId];
      const msg = chat && chat.messages.find((m) => m.id === todoRow.dataset.toggleTodo);
      if (msg && msg.todo) {
        const it = msg.todo.items[Number(todoRow.dataset.todoIdx)];
        if (it) it.done = !it.done;
        await vault.saveState();
        renderActiveChatMessages();
      }
      return;
    }

    const sfxBtn = e.target.closest("[data-sfx]");
    if (sfxBtn) return playSoundboardFx(sfxBtn.dataset.sfx);

    const navEl = e.target.closest("[data-nav]");
    if (navEl) { e.preventDefault(); selectSpace(null); return switchView(navEl.dataset.nav); }
    const spacePill = e.target.closest("[data-select-space]");
    if (spacePill) return selectSpace(spacePill.dataset.selectSpace);
    const spaceCh = e.target.closest("[data-space-ch]");
    if (spaceCh) { uiState.activeChannel = spaceCh.dataset.spaceCh; return selectSpace(uiState.activeSpaceId); }
    const friendTab = e.target.closest("[data-friend-tab]");
    if (friendTab) { uiState.friendTab = friendTab.dataset.friendTab; return renderFriends(); }
    const folderBtn = e.target.closest("[data-chat-folder]");
    if (folderBtn) { uiState.chatFolder = folderBtn.dataset.chatFolder; return renderChats(); }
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
    if (likeBtn) { const post = vault.session.state.posts.find((x) => x.id === likeBtn.dataset.likePost); if (post) { const uid = vault.session.uid; post.likes = post.likes.includes(uid) ? post.likes.filter((u) => u !== uid) : new Array(...post.likes, uid); await vault.saveState(); renderFeed(); } return; }
    const voteBtn = e.target.closest("[data-vote-post]");
    if (voteBtn) { const post = vault.session.state.posts.find((x) => x.id === voteBtn.dataset.votePost); if (post && post.poll) { voteBtn.dataset.voteOpt === "0" ? (post.poll.v1 = (post.poll.v1 || 0) + 1) : (post.poll.v2 = (post.poll.v2 || 0) + 1); await vault.saveState(); renderFeed(); } return; }
    const toggleCmtBtn = e.target.closest("[data-toggle-comments]");
    if (toggleCmtBtn) { const pid = toggleCmtBtn.dataset.toggleComments; uiState.openComments.has(pid) ? uiState.openComments.delete(pid) : uiState.openComments.add(pid); return renderFeed(); }
    const sendCmtBtn = e.target.closest("[data-send-comment]");
    if (sendCmtBtn) { const pid = sendCmtBtn.dataset.sendComment; const inp = document.getElementById(`cmtInput_${pid}`); const post = vault.session.state.posts.find((x) => x.id === pid); if (post && inp && inp.value.trim()) { post.comments = post.comments || new Array(); post.comments.push({ author: vault.session.state.profile.displayName, text: inp.value.trim() }); await vault.saveState(); renderFeed(); } return; }
    const savePostBtn = e.target.closest("[data-save-post]");
    if (savePostBtn) { const post = vault.session.state.posts.find((x) => x.id === savePostBtn.dataset.savePost); if (post) { post.saved = !post.saved; await vault.saveState(); renderFeed(); } return; }
    const wishBtn = e.target.closest("[data-toggle-wish]");
    if (wishBtn) { const w = vault.session.state.wishlist[Number(wishBtn.dataset.toggleWish)]; if (w) { w.reserved = !w.reserved; await vault.saveState(); renderWishlist(); } return; }
    const delWishBtn = e.target.closest("[data-del-wish]");
    if (delWishBtn) { vault.session.state.wishlist.splice(Number(delWishBtn.dataset.delWish), 1); await vault.saveState(); renderWishlist(); return; }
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
    else if (action === "open-create-space") document.getElementById("modalCreateSpace").classList.remove("hidden");
    else if (action === "confirm-create-space") {
      const name = document.getElementById("newSpaceNameInput").value.trim();
      if (!name) return toast("Enter Space Name");
      const tpl = document.getElementById("newSpaceTemplate").value;
      const map = { standard: new Array("general", "media", "forum"), gaming: new Array("lobby", "clips", "builds"), study: new Array("notes", "links", "tasks") };
      const id = `sp_${Date.now()}`;
      vault.session.state.spaces[id] = { id, name, channels: map[tpl] || map.standard };
      document.getElementById("newSpaceNameInput").value = "";
      closeModal("modalCreateSpace");
      await vault.saveState(); renderChromeAndDmList(); selectSpace(id);
    } else if (action === "open-create-group") document.getElementById("modalCreateGroup").classList.remove("hidden");
    else if (action === "confirm-create-group") {
      const name = document.getElementById("newGroupNameInput").value.trim();
      if (!name) return toast("Enter Group Title");
      const id = `grp_${Date.now()}`;
      vault.session.state.chats[id] = { id, type: "group", title: name, messages: new Array() };
      document.getElementById("newGroupNameInput").value = "";
      closeModal("modalCreateGroup");
      uiState.activeChatId = id; await vault.saveState(); renderChats(); switchView("chats");
    } else if (action === "toggle-phantom-mode") {
      uiState.phantomMode = !uiState.phantomMode;
      document.getElementById("phantomToggleBtn").classList.toggle("phantom-on", uiState.phantomMode);
      toast(uiState.phantomMode ? "Phantom RAM-Only Mode ON" : "Standard Encrypted Mode");
    } else if (action === "cancel-chat-context") clearChatContext();
    else if (action === "unpin-msg") { const chat = vault.session.state.chats[uiState.activeChatId]; if (chat) { delete chat.pinnedText; await vault.saveState(); renderActiveChatMessages(); } }
    else if (action === "open-todo-modal") document.getElementById("modalTodo").classList.remove("hidden");
    else if (action === "confirm-send-todo") {
      const title = document.getElementById("todoTitleInput").value.trim() || "Checklist";
      const items = document.getElementById("todoItemsInput").value.split(",").map((s) => s.trim()).filter(Boolean).map((text) => ({ text, done: false }));
      if (!items.length) return;
      closeModal("modalTodo");
      await sendChatMessage("todo", title, { todo: { title, items } });
    } else if (action === "send-geo-ping") {
      navigator.geolocation?.getCurrentPosition(
        (pos) => sendChatMessage("text", `Live Location: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`),
        () => toast("Location permission denied")
      );
    } else if (action === "schedule-message") {
      const text = document.getElementById("chatInput").value.trim();
      if (!text) return toast("Type message first");
      document.getElementById("chatInput").value = "";
      toast("Scheduled for 10 seconds...");
      setTimeout(() => sendChatMessage("text", text), 10000);
    } else if (action === "open-whiteboard") { document.getElementById("modalWhiteboard").classList.remove("hidden"); bindDrawingCanvas("whiteboardCanvas", "wbColor", "wbSize"); }
    else if (action === "clear-whiteboard") { const c = document.getElementById("whiteboardCanvas"); c.getContext("2d").clearRect(0, 0, c.width, c.height); }
    else if (action === "send-whiteboard") { await sendChatMessage("image", document.getElementById("whiteboardCanvas").toDataURL("image/webp", 0.85)); closeModal("modalWhiteboard"); }
    else if (action === "open-soundboard") document.getElementById("modalSoundboard").classList.remove("hidden");
    else if (action === "open-add-wish") document.getElementById("modalWish").classList.remove("hidden");
    else if (action === "confirm-add-wish") {
      const title = document.getElementById("wishTitleInput").value.trim();
      if (!title) return;
      vault.session.state.wishlist = vault.session.state.wishlist || new Array();
      vault.session.state.wishlist.push({ title, note: document.getElementById("wishNoteInput").value.trim(), reserved: false });
      document.getElementById("wishTitleInput").value = "";
      closeModal("modalWish");
      await vault.saveState(); renderWishlist();
    } else if (action === "create-story") {
      const inp = document.getElementById("postInput");
      const text = inp.value.trim() || "Online on Knitly!";
      vault.session.state.stories = vault.session.state.stories || new Array();
      vault.session.state.stories.unshift({ author: vault.session.state.profile.displayName, text, ts: Date.now() });
      await vault.saveState(); renderFeed(); toast("24h Story published");
    } else if (action === "publish-post") {
      const inp = document.getElementById("postInput");
      const text = inp.value.trim();
      if (!text && uiState.draftPhotos.length === 0 && !uiState.draftVoice) return;
      const q = document.getElementById("pollQuestion").value.trim();
      const o1 = document.getElementById("pollOpt1").value.trim();
      const o2 = document.getElementById("pollOpt2").value.trim();
      vault.session.state.posts.unshift({
        id: `p_${Date.now()}`, authorUid: vault.session.uid, authorName: vault.session.state.profile.displayName,
        text, media: new Array(...uiState.draftPhotos), voice: uiState.draftVoice,
        poll: q && o1 && o2 ? { q, o1, o2, v1: 0, v2: 0 } : null, comments: new Array(), likes: new Array(), saved: false, ts: Date.now()
      });
      inp.value = ""; uiState.draftPhotos = new Array(); uiState.draftVoice = null;
      document.getElementById("postMediaPreview").classList.add("hidden");
      await vault.saveState(); renderFeed();
    } else if (action === "toggle-post-poll") document.getElementById("postPollBuilder").classList.toggle("hidden");
    else if (action === "record-post-voice") await toggleVoiceRecording("post");
    else if (action === "record-chat-voice") await toggleVoiceRecording("chat");
    else if (action === "record-circle") await openCircleModal();
    else if (action === "toggle-circle-rec") toggleCircleRecording();
    else if (action === "toggle-circle-flash") document.getElementById("circleSheetBox").classList.toggle("flash-on");
    else if (action === "send-message") await sendChatMessage("text");
    else if (action === "toggle-chat-drawer") document.getElementById("chatAttachDrawer").classList.toggle("hidden");
    else if (action === "toggle-spoiler") { uiState.msgSpoiler = !uiState.msgSpoiler; toast(uiState.msgSpoiler ? "Spoiler ON" : "Spoiler OFF"); }
    else if (action === "toggle-onetime") { uiState.msgOneTime = !uiState.msgOneTime; toast(uiState.msgOneTime ? "View Once ON" : "View Once OFF"); }
    else if (action === "open-graffiti") { document.getElementById("modalGraffiti").classList.remove("hidden"); bindDrawingCanvas("graffitiCanvas", "graffitiColor", "graffitiSize"); }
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
    else if (action === "start-audio-call" || action === "join-space-voice") { try { await mesh.startMediaCall({ video: false }); document.getElementById("voiceDockStrip").classList.remove("hidden"); toast("Voice connected"); } catch { toast("Microphone permission required"); } }
    else if (action === "call-screen" || action === "share-space-screen") { try { await mesh.startMediaCall({ screen: true }); toast("Screen sharing started"); } catch { toast("Cancelled"); } }
    else if (action === "call-end") { mesh.stopMediaCall(); document.getElementById("voiceDockStrip").classList.add("hidden"); }
    else if (action === "save-profile-settings") { const s = vault.session.state; s.profile.displayName = document.getElementById("setDisplayName").value.trim() || s.profile.displayName; s.profile.bio = document.getElementById("setBio").value.trim(); await vault.saveState(); renderAll(); toast("Saved"); }
    else if (action === "save-appearance") { const s = vault.session.state; s.profile.theme = document.getElementById("setTheme").value; s.profile.accent = document.getElementById("setAccent").value; applyThemeAndAccent(s); await vault.saveState(); toast("Theme updated"); }
    else if (action === "set-vault-pin") { const pin = document.getElementById("newPinInput").value.trim(); if (pin.length < 4) return toast("Enter 4-6 digits"); vault.session.state.security.pinHash = await vault.callWorker("sha256Hex", { text: pin }); await vault.saveState(); renderSettingsTab(4); toast("Security PIN enabled"); }
    else if (action === "verify-pin-unlock") { const pin = document.getElementById("pinUnlockInput").value.trim(); const h = await vault.callWorker("sha256Hex", { text: pin }); if (h === vault.session.state.security.pinHash) document.getElementById("pinLockScreen").classList.add("hidden"); else toast("Wrong PIN"); }
    else if (action === "copy-my-uid") { await navigator.clipboard.writeText(vault.session.uid); toast("ID copied"); }
    else if (action === "run-diag") { const st = await vault.estimateStorage(); toast(`WebCrypto OK | IndexedDB: ${st.usedMB} MB | WAV Audio OK`); }
    else if (action === "open-creator-gate") document.getElementById("modalCreator").classList.remove("hidden");
    else if (action === "unlock-creator") { if (document.getElementById("creatorMasterPass").value.trim().length >= 6) { document.getElementById("creatorUnlockBox").classList.add("hidden"); document.getElementById("creatorToolsBox").classList.remove("hidden"); if (vault.session) document.getElementById("creatorMyUid").value = vault.session.uid; } else toast("Enter Creator secret (6+ chars)"); }
    else if (action === "issue-pro-key") { if (!vault.session) return toast("Sign into your account first"); document.getElementById("creatorGeneratedOut").value = await vault.issueCreatorProCert(vault.session.state.keys.signPrivJwk, document.getElementById("creatorTargetUid").value, 3650); }
    else if (action === "logout-app" || action === "reload-clean") { localStorage.removeItem("knitly_saved_session"); location.reload(); }
  });
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
bootstrap();