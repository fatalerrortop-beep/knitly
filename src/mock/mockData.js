/**
 * Knitly UI — мок-данные
 *
 * Здесь живут только ДАННЫЕ для интерфейса. Никакого импорта ядра
 * (local-vault / p2p-mesh / crypto-worker) в этом слое нет и быть не должно:
 * UI полностью независим и работает на прозрачных пропсах-колбэках,
 * чтобы следующий разработчик подключил реальное ядро без правок компонентов.
 *
 * Все изображения — инлайн SVG data-URI, поэтому интерфейс работает
 * офлайн и не делает ни одного внешнего сетевого запроса.
 */

/* ------------------------------------------------------------------ */
/* Генератор плейсхолдеров (офлайн, без сети)                          */
/* ------------------------------------------------------------------ */
const svgPlaceholder = (label, c1, c2, w = 800, h = 500) =>
  `data:image/svg+xml,` +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>` +
      `</linearGradient></defs>` +
      `<rect width="${w}" height="${h}" fill="url(#g)"/>` +
      `<text x="50%" y="50%" fill="rgba(255,255,255,.85)" font-family="sans-serif" ` +
      `font-size="${Math.round(h / 9)}" font-weight="600" text-anchor="middle" ` +
      `dominant-baseline="middle">${label}</text></svg>`,
  );

/** Волна из 28 полос для голосовых сообщений (как в Telegram). */
const wave = (seed = 0) =>
  Array.from({ length: 28 }, (_, i) => 22 + ((i * 17 + seed * 29) % 74));

/* ------------------------------------------------------------------ */
/* Пользователи                                                         */
/* ------------------------------------------------------------------ */
export const CURRENT_USER = {
  uid: 'u_self',
  handle: 'zakon',
  tag: '#0000',
  displayName: 'Zakon TN',
  bio: 'P2P-инженер. Пижу на React, коллекционирую механические клавиатуры и лофи-биты.',
  statusText: 'В сети',
  mood: '🎧 Собираю сет из 60 клавиш',
  avatar: '',
  cover: svgPlaceholder('Cover', '#2b2d31', '#5865f2', 1600, 420),
  isPro: false,
  friendsCount: 148,
  postsCount: 62,
  joinedAt: Date.now() - 1000 * 60 * 60 * 24 * 412,
};

export const USERS = {
  u_self: CURRENT_USER,

  u_mira: {
    uid: 'u_mira',
    handle: 'mira',
    tag: '#1024',
    displayName: 'Mira Volkova',
    avatar: '',
    status: 'online',
    activity: 'typing',
    activityText: 'печатает в #general',
    lastSeen: Date.now(),
  },
  u_kenji: {
    uid: 'u_kenji',
    handle: 'kenji',
    tag: '#0077',
    displayName: 'Kenji Ito',
    avatar: '',
    status: 'online',
    activity: 'music',
    activityText: 'слушает Audio City — Lo-Fi',
    lastSeen: Date.now(),
  },
  u_lena: {
    uid: 'u_lena',
    handle: 'lena',
    tag: '#3300',
    displayName: 'Лена Соколова',
    avatar: '',
    status: 'online',
    activity: 'voice',
    activityText: 'в Voice Lounge',
    lastSeen: Date.now(),
  },
  u_arthur: {
    uid: 'u_arthur',
    handle: 'arthur',
    tag: '#8811',
    displayName: 'Arthur Reid',
    avatar: '',
    status: 'idle',
    activity: 'none',
    lastSeen: Date.now() - 1000 * 60 * 24,
  },
  u_sofia: {
    uid: 'u_sofia',
    handle: 'sofia',
    tag: '#0420',
    displayName: 'Sofia Marin',
    avatar: '',
    status: 'dnd',
    activity: 'none',
    lastSeen: Date.now() - 1000 * 60 * 12,
  },
  u_dev: {
    uid: 'u_dev',
    handle: 'devora',
    tag: '#9001',
    displayName: 'Devora Khan',
    avatar: '',
    status: 'invisible',
    activity: 'none',
    lastSeen: Date.now() - 1000 * 60 * 60 * 5,
  },
  u_pavel: {
    uid: 'u_pavel',
    handle: 'pavel',
    tag: '#5150',
    displayName: 'Павел Дорн',
    avatar: '',
    status: 'online',
    activity: 'chat',
    activityText: 'в чате с тобой',
    lastSeen: Date.now(),
  },

  bot_calc: {
    uid: 'bot_calc', handle: 'calc', tag: '#BOT', displayName: '@calc', avatar: '', status: 'online',
  },
  bot_rng: {
    uid: 'bot_rng', handle: 'random', tag: '#BOT', displayName: '@random', avatar: '', status: 'online',
  },
  bot_qr: {
    uid: 'bot_qr', handle: 'qr', tag: '#BOT', displayName: '@qr', avatar: '', status: 'online',
  },
  bot_poll: {
    uid: 'bot_poll', handle: 'poll', tag: '#BOT', displayName: '@poll', avatar: '', status: 'online',
  },
};

/* ------------------------------------------------------------------ */
/* Чаты и сообщения                                                     */
/* ------------------------------------------------------------------ */
const T = (ms) => Date.now() - ms;

/**
 * Типы пузырей, которые поддерживает MessageBubble:
 * text | image | graffiti | voice | circle | todo | geo | poll | file
 * Каждый мок-сообщение ниже демонстрирует свой тип и все его состояния.
 */
export const CHATS = {
  saved_notes: {
    id: 'saved_notes',
    type: 'saved',
    title: 'Избранное',
    subtitle: 'Заметки, синхронизируемые между твоими устройствами',
    peerUid: 'u_self',
    pinned: true,
    unread: 0,
    mentionCount: 0,
    folder: 'saved',
    lastMessageTs: T(1000 * 60 * 34),
    pinnedText: 'Чек-лист переезда: роутер, NAS, бэкап сейфа .knitly перед форматом диска',
    messages: [
      {
        id: 'm_saved_1',
        senderUid: 'u_self',
        senderName: 'Zakon TN',
        kind: 'text',
        body: 'Заметка: не забыть экспортировать .knitly-сейф перед обновлением прошивки роутера.',
        ts: T(1000 * 60 * 34),
        reactions: { '🔖': 1 },
      },
      {
        id: 'm_saved_2',
        senderUid: 'u_self',
        senderName: 'Zakon TN',
        kind: 'todo',
        body: '',
        ts: T(1000 * 60 * 90),
        todo: {
          title: 'Чек-лист переезда',
          items: [
            { text: 'Перенести NAS в новую стойку', done: true },
            { text: 'Перекалибровать роутер', done: true },
            { text: 'Экспорт .knitly-бэкапа', done: false },
            { text: 'Заменить патч-корд 5м', done: false },
          ],
        },
      },
    ],
  },

  c_mira: {
    id: 'c_mira',
    type: 'direct',
    title: 'Mira Volkova',
    peerUid: 'u_mira',
    pinned: true,
    unread: 2,
    mentionCount: 1,
    folder: 'direct',
    typing: true,
    lastMessageTs: T(1000 * 12),
    messages: [
      {
        id: 'm_m1',
        senderUid: 'u_mira',
        senderName: 'Mira Volkova',
        kind: 'text',
        body: 'Привет! Ты уже посмотрел новый прототип интерфейса? 🎉',
        ts: T(1000 * 60 * 42),
      },
      {
        id: 'm_m2',
        senderUid: 'u_self',
        senderName: 'Zakon TN',
        kind: 'text',
        body: 'Да, сетка на 21:9 теперь не растягивается — колонка чата держит max-w-4xl и центрируется.',
        ts: T(1000 * 60 * 40),
        reactions: { '🔥': 2, '👍': 1 },
        replyTo: null,
      },
      {
        id: 'm_m3',
        senderUid: 'u_mira',
        senderName: 'Mira Volkova',
        kind: 'voice',
        body: '',
        dur: 18,
        wave: wave(1),
        ts: T(1000 * 60 * 26),
      },
      {
        id: 'm_m4',
        senderUid: 'u_mira',
        senderName: 'Mira Volkova',
        kind: 'image',
        body: svgPlaceholder('Скрин макета', '#4c5ce0', '#14b8a6', 720, 480),
        caption: 'Макет правой панели Active Now',
        ts: T(1000 * 60 * 14),
        reactions: { '😮': 1 },
      },
      {
        id: 'm_m5',
        senderUid: 'u_mira',
        senderName: 'Mira Volkova',
        kind: 'text',
        body: 'Ключ от стейджа: hunter2-matrix',
        spoiler: true,
        ts: T(1000 * 60 * 6),
      },
      {
        id: 'm_m6',
        senderUid: 'u_mira',
        senderName: 'Mira Volkova',
        kind: 'image',
        body: svgPlaceholder('View once', '#f43f5e', '#8b5cf6', 640, 420),
        oneTime: true,
        ts: T(1000 * 60 * 2),
      },
    ],
  },

  c_kenji: {
    id: 'c_kenji',
    type: 'direct',
    title: 'Kenji Ito',
    peerUid: 'u_kenji',
    pinned: false,
    unread: 0,
    mentionCount: 0,
    folder: 'direct',
    lastMessageTs: T(1000 * 60 * 60 * 3),
    messages: [
      {
        id: 'm_k1',
        senderUid: 'u_kenji',
        senderName: 'Kenji Ito',
        kind: 'circle',
        body: '',
        dur: 9,
        ts: T(1000 * 60 * 60 * 3),
      },
      {
        id: 'm_k2',
        senderUid: 'u_self',
        senderName: 'Zakon TN',
        kind: 'text',
        body: 'Кружочек получил, звук чистый. Какую DAW используешь?',
        ts: T(1000 * 60 * 60 * 2.8),
        edited: true,
        replyTo: { sender: 'Kenji Ito', text: '[видео-кружочек]' },
      },
      {
        id: 'm_k3',
        senderUid: 'u_kenji',
        senderName: 'Kenji Ito',
        kind: 'geo',
        body: 'Студия на Никольской',
        geo: { lat: 55.7631, lng: 37.6112, label: 'Студия на Никольской' },
        ts: T(1000 * 60 * 60 * 2),
      },
    ],
  },

  c_lena: {
    id: 'c_lena',
    type: 'group',
    title: 'Дизайн-ревью',
    subtitle: '4 участника',
    memberUids: ['u_lena', 'u_mira', 'u_self', 'u_sofia'],
    pinned: false,
    unread: 5,
    mentionCount: 0,
    folder: 'groups',
    lastMessageTs: T(1000 * 45),
    messages: [
      {
        id: 'm_l1',
        senderUid: 'u_lena',
        senderName: 'Лена Соколова',
        kind: 'text',
        body: 'Собрала ревью по теме: 4 варианта акцента. Кто за индиго?',
        ts: T(1000 * 60 * 30),
      },
      {
        id: 'm_l2',
        senderUid: 'u_sofia',
        senderName: 'Sofia Marin',
        kind: 'text',
        body: 'За индиго, но в OLED-теме он слишком холодный.',
        ts: T(1000 * 60 * 28),
        reactions: { '👍': 2 },
      },
      {
        id: 'm_l3',
        senderUid: 'u_self',
        senderName: 'Zakon TN',
        kind: 'poll',
        body: '',
        poll: {
          question: 'Какой акцент ставим дефолтом?',
          options: [
            { id: 'o1', text: 'Indigo', votes: 7 },
            { id: 'o2', text: 'Teal', votes: 3 },
            { id: 'o3', text: 'Violet', votes: 2 },
          ],
          votedOptionId: null,
        },
        ts: T(1000 * 60 * 10),
      },
    ],
  },

  c_team: {
    id: 'c_team',
    type: 'group',
    title: 'Команда P2P',
    subtitle: '8 участников',
    memberUids: ['u_dev', 'u_pavel', 'u_self'],
    pinned: false,
    unread: 0,
    mentionCount: 0,
    folder: 'groups',
    lastMessageTs: T(1000 * 60 * 60 * 20),
    messages: [
      {
        id: 'm_t1',
        senderUid: 'u_dev',
        senderName: 'Devora Khan',
        kind: 'file',
        body: 'mesh-handshake-spec.pdf',
        fileSize: '2.4 MB',
        ts: T(1000 * 60 * 60 * 20),
      },
    ],
  },

  c_pavel: {
    id: 'c_pavel',
    type: 'direct',
    title: 'Павел Дорн',
    peerUid: 'u_pavel',
    pinned: false,
    unread: 1,
    mentionCount: 0,
    folder: 'direct',
    lastMessageTs: T(1000 * 60 * 60 * 30),
    messages: [
      {
        id: 'm_p1',
        senderUid: 'u_pavel',
        senderName: 'Павел Дорн',
        kind: 'text',
        body: 'Скинь офлайн-код, соединимся по Wi-Fi без интернета.',
        ts: T(1000 * 60 * 60 * 30),
      },
    ],
  },
};

/** Каналы Пространств (Discord-подобная структура). */
export const SPACES = [
  {
    id: 'sp_knitly',
    name: 'Knitly HQ',
    initials: 'KH',
    color: '#5865f2',
    unread: 3,
    mention: 1,
    channels: [
      { id: 'ch_general', name: 'general', type: 'text', unread: 2 },
      { id: 'ch_media', name: 'media', type: 'text', unread: 0 },
      { id: 'ch_forum', name: 'forum', type: 'text', unread: 1 },
      { id: 'ch_voice', name: 'Voice Lounge', type: 'voice', members: ['u_lena', 'u_mira'] },
    ],
  },
  {
    id: 'sp_react',
    name: 'React Guild',
    initials: 'RG',
    color: '#14b8a6',
    unread: 0,
    mention: 0,
    channels: [
      { id: 'ch_help', name: 'help', type: 'text', unread: 0 },
      { id: 'ch_showcase', name: 'showcase', type: 'text', unread: 0 },
      { id: 'ch_voice2', name: 'Pair Programming', type: 'voice', members: ['u_dev'] },
    ],
  },
  {
    id: 'sp_music',
    name: 'Lo-Fi Lab',
    initials: 'LL',
    color: '#f59e0b',
    unread: 7,
    mention: 0,
    channels: [
      { id: 'ch_beats', name: 'beats', type: 'text', unread: 7 },
      { id: 'ch_gear', name: 'gear', type: 'text', unread: 0 },
      { id: 'ch_voice3', name: 'Listening Party', type: 'voice', members: ['u_kenji', 'u_pavel', 'u_self'] },
    ],
  },
];

/** Шаблоны каналов при создании Пространства. */
export const SPACE_TEMPLATES = [
  {
    id: 'std',
    name: 'Стандартный',
    desc: 'Для команды или сообщества',
    channels: ['general', 'media', 'forum'],
  },
  {
    id: 'gaming',
    name: 'Игровой',
    desc: 'Клан или сервер',
    channels: ['lobby', 'clips', 'builds'],
  },
  {
    id: 'study',
    name: 'Учебный',
    desc: 'Курс или проект',
    channels: ['notes', 'links', 'tasks'],
  },
];

/** Звуковая панель Soundboard FX. */
export const SOUNDBOARD_FX = [
  { id: 'airhorn', name: 'Airhorn', emoji: '📢', color: '#f59e0b' },
  { id: 'chime', name: 'Chime', emoji: '🔔', color: '#14b8a6' },
  { id: 'drum', name: 'Drum', emoji: '🥁', color: '#f43f5e' },
  { id: 'alert', name: 'Alert', emoji: '🚨', color: '#e5484d' },
  { id: 'rimshot', name: 'Rimshot', emoji: '🥁', color: '#8b5cf6' },
  { id: 'cricket', name: 'Cricket', emoji: '🦗', color: '#22c55e' },
];

export const STATUS_META = {
  online: { label: 'В сети', color: 'var(--color-online)' },
  idle: { label: 'Не беспокоить', color: 'var(--color-warning)' },
  dnd: { label: 'Не беспокоить', color: 'var(--color-danger)' },
  invisible: { label: 'Невидимка', color: 'var(--color-text-muted)' },
  offline: { label: 'Не в сети', color: 'var(--color-text-muted)' },
};
