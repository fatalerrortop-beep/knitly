/**
 * Социальные мок-данные: лента, истории, друзья, музыка, вишлист.
 * Только данные — без импорта ядра, чтобы UI оставался независимым слоем.
 */
const svg = (label, c1, c2, w = 800, h = 500) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>` +
      `</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>` +
      `<text x="50%" y="50%" fill="rgba(255,255,255,.85)" font-family="sans-serif" ` +
      `font-size="${Math.round(h / 11)}" font-weight="600" text-anchor="middle" ` +
      `dominant-baseline="middle">${label}</text></svg>`,
  );

const T = (ms) => Date.now() - ms;

export const POSTS = [
  {
    id: 'p1',
    authorUid: 'u_mira',
    authorName: 'Mira Volkova',
    time: T(1000 * 60 * 18),
    text: 'Собрала прототип панели Active Now. Теперь видно, кто в голосовой комнате, кто слушает трек, а кто печатает. #design #react',
    media: [svg('UI Preview', '#4c5ce0', '#14b8a6', 900, 520)],
    audio: null,
    poll: null,
    likes: ['u_kenji', 'u_lena'],
    comments: [
      { id: 'c1', authorName: 'Kenji Ito', text: 'Выглядит как нативный клиент.', time: T(1000 * 60 * 9) },
    ],
    shares: 3,
    saved: false,
  },
  {
    id: 'p2',
    authorUid: 'u_kenji',
    authorName: 'Kenji Ito',
    time: T(1000 * 60 * 60 * 2),
    text: 'Ночной сет из механики: 60 клавиш, lubricant, звук как дождь по крыше. #lofi #keyboard',
    media: [svg('Desk Setup', '#f59e0b', '#f43f5e', 900, 520)],
    audio: { title: 'Audio City — Lo-Fi', duration: 154 },
    poll: null,
    likes: ['u_self'],
    comments: [],
    shares: 1,
    saved: true,
  },
  {
    id: 'p3',
    authorUid: 'u_lena',
    authorName: 'Лена Соколова',
    time: T(1000 * 60 * 60 * 5),
    text: 'Голосуем: какой акцент ставим дефолтом в Graphite Dark? #poll',
    media: [],
    audio: null,
    poll: {
      question: 'Дефолтный акцент интерфейса',
      options: [
        { id: 'o1', text: 'Indigo', votes: 12 },
        { id: 'o2', text: 'Teal', votes: 8 },
        { id: 'o3', text: 'Violet', votes: 5 },
      ],
      votedOptionId: null,
    },
    likes: [],
    comments: [{ id: 'c2', authorName: 'Sofia Marin', text: 'Indigo, но проверь контраст в OLED.', time: T(1000 * 60 * 40) }],
    shares: 0,
    saved: false,
  },
];

/** Истории 24ч (VK Stories). */
export const STORIES = [
  {
    id: 's1', authorUid: 'u_self', authorName: 'Ты', time: T(1000 * 60 * 30), seen: false, isOwn: true,
    items: [{ id: 'si1', body: svg('Моя история', '#5865f2', '#8b5cf6', 720, 1280) }],
  },
  {
    id: 's2', authorUid: 'u_mira', authorName: 'Mira', time: T(1000 * 60 * 60), seen: false,
    items: [
      { id: 'si2', body: svg('Mira 1', '#14b8a6', '#06b6d4', 720, 1280) },
      { id: 'si3', body: svg('Mira 2', '#06b6d4', '#4c5ce0', 720, 1280) },
    ],
  },
  {
    id: 's3', authorUid: 'u_kenji', authorName: 'Kenji', time: T(1000 * 60 * 60 * 6), seen: true,
    items: [{ id: 'si4', body: svg('Kenji', '#f59e0b', '#fb923c', 720, 1280) }],
  },
  {
    id: 's4', authorUid: 'u_lena', authorName: 'Лена', time: T(1000 * 60 * 60 * 9), seen: false,
    items: [{ id: 'si5', body: svg('Лена', '#f43f5e', '#ec4899', 720, 1280) }],
  },
  {
    id: 's5', authorUid: 'u_pavel', authorName: 'Павел', time: T(1000 * 60 * 60 * 20), seen: true,
    items: [{ id: 'si6', body: svg('Павел', '#22c55e', '#14b8a6', 720, 1280) }],
  },
];

/** Друзья для раздела Friends и панели Active Now. */
export const FRIENDS = [
  { uid: 'u_mira', requestSent: false, blocked: false },
  { uid: 'u_kenji', requestSent: false, blocked: false },
  { uid: 'u_lena', requestSent: false, blocked: false },
  { uid: 'u_arthur', requestSent: false, blocked: false },
  { uid: 'u_sofia', requestSent: false, blocked: false },
  { uid: 'u_pavel', requestSent: false, blocked: false },
  { uid: 'u_dev', requestSent: false, blocked: false },
  { uid: 'u_pending1', requestSent: 'incoming', blocked: false },
  { uid: 'u_pending2', requestSent: 'outgoing', blocked: false },
  { uid: 'u_blocked1', requestSent: false, blocked: true },
];

export const PENDING_NAMES = {
  u_pending1: { displayName: 'Nadia Rush', handle: 'nadia', tag: '#2211' },
  u_pending2: { displayName: 'Igor Sens', handle: 'igor', tag: '#7788' },
  u_blocked1: { displayName: 'Spam Bot', handle: 'spam_bot', tag: '#0000' },
};

/** Локальные треки для раздела Музыка. */
export const TRACKS = [
  { id: 't1', title: 'Audio City', artist: 'Lo-Fi Lab', album: 'Night Drive', duration: 154, size: '7.2 MB' },
  { id: 't2', title: 'Mechanical Rain', artist: 'Kenji Ito', album: 'Switches', duration: 203, size: '9.1 MB' },
  { id: 't3', title: 'Peer to Peer', artist: 'Mesh Collective', album: 'Direct', duration: 187, size: '8.4 MB' },
  { id: 't4', title: 'Graphite Skies', artist: 'Nocturne', album: 'Dark Mode', duration: 241, size: '10.8 MB' },
  { id: 't5', title: 'Handshake', artist: 'Offline', album: 'Wi-Fi Direct', duration: 132, size: '5.9 MB' },
];

/** Пять полос эквалайзера: 60Hz / 230Hz / 910Hz / 3.6kHz / 14kHz. */
export const EQ_BANDS = [
  { id: 'b60', label: '60Hz', value: 2 },
  { id: 'b230', label: '230Hz', value: 0 },
  { id: 'b910', label: '910Hz', value: 0 },
  { id: 'b3600', label: '3.6kHz', value: 1 },
  { id: 'b14000', label: '14kHz', value: 3 },
];

export const EQ_PRESETS = [
  { id: 'flat', name: 'Flat', bands: [0, 0, 0, 0, 0] },
  { id: 'bass', name: 'Bass Boost', bands: [6, 4, 0, 0, 1] },
  { id: 'vocal', name: 'Vocal', bands: [-1, 1, 4, 3, 0] },
  { id: 'electronic', name: 'Electronic', bands: [5, 2, -1, 2, 5] },
];

/** Вишлист подарков в профиле (Telegram/VK-подобный). */
export const WISHLIST = [
  { id: 'w1', title: 'Механические 스위ты', note: 'Тёплые, тактильные — 70 шт.', price: 'от 3 200 ₽', reserved: false },
  { id: 'w2', title: 'Кольцевая лампа', note: 'Для стримов, 18 дюймов', price: '4 800 ₽', reserved: false },
  { id: 'w3', title: '«Designing Data-Intensive Apps»', note: 'Хочу на печатной', price: '2 900 ₽', reserved: true },
  { id: 'w4', title: 'Оплётка для кабелей', note: 'Нейлон, 2 метра', price: '650 ₽', reserved: false },
];

/** Устройства для блока синхронизации. */
export const DEVICES = [
  { id: 'd1', label: 'This Device (Windows)', lastSeen: Date.now(), current: true },
  { id: 'd2', label: 'iPhone 15 Pro', lastSeen: Date.now() - 1000 * 60 * 40 },
  { id: 'd3', label: 'MacBook Air M2', lastSeen: Date.now() - 1000 * 60 * 60 * 26 },
];