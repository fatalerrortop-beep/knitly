/**
 * Менеджер тем Knitly.
 *
 * Тема, акцент и размер шрифта применяются CSS-переменными на <html>,
 * поэтому переключение мгновенное и не требует пересборки CSS.
 *
 * Хранилище: ключи с префиксом `knitly_ui_`, чтобы не пересекаться
 * с ключами ядра (`knitly_lang`, `knitly_device_id`, `knitly_pro_cert`).
 */
export const THEMES = [
  {
    id: 'graphite',
    name: 'Graphite Dark',
    tier: 'free',
    desc: 'Глубокий матовый графит. Основная тема по умолчанию.',
    swatches: ['#18191c', '#2b2d31', '#5865f2'],
  },
  {
    id: 'daylight',
    name: 'Daylight Light',
    tier: 'free',
    desc: 'Чистая светлая тема без слепящего белого.',
    swatches: ['#f4f5f7', '#ffffff', '#4c5ce0'],
  },
  {
    id: 'oled',
    name: 'OLED Pure Black',
    tier: 'pro',
    desc: 'Абсолютный чёрный. Экономия энергии на AMOLED.',
    swatches: ['#000000', '#16161b', '#6b7bff'],
  },
  {
    id: 'neon',
    name: 'Midnight Neon',
    tier: 'pro',
    desc: 'Глубокий тёмно-синий с неоновыми акцентами.',
    swatches: ['#0d1124', '#1e2650', '#7c5cff'],
  },
];

export const ACCENT_PRESETS = [
  { id: 'indigo', name: 'Indigo', value: '#5865f2' },
  { id: 'teal', name: 'Teal', value: '#14b8a6' },
  { id: 'emerald', name: 'Emerald', value: '#22c55e' },
  { id: 'amber', name: 'Amber', value: '#f59e0b' },
  { id: 'rose', name: 'Rose', value: '#f43f5e' },
  { id: 'violet', name: 'Violet', value: '#8b5cf6' },
  { id: 'cyan', name: 'Cyan', value: '#06b6d4' },
  { id: 'orange', name: 'Orange', value: '#fb923c' },
];

export const FONT_SCALES = [
  { id: 'sm', name: 'Компактный', px: 13 },
  { id: 'md', name: 'Обычный', px: 14 },
  { id: 'lg', name: 'Крупный', px: 15.5 },
  { id: 'xl', name: 'Очень крупный', px: 17 },
];

const KEY_THEME = 'knitly_ui_theme';
const KEY_ACCENT = 'knitly_ui_accent';
const KEY_FONT = 'knitly_ui_font';

/** Осветление/затемнение hex для генерации hover и soft-вариантов акцента. */
function shadeHex(hex, amount) {
  const clean = String(hex).replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;

  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Акцент → полупрозрачный фон для пилюль активности и ring-подсветки. */
function withAlpha(hex, alpha) {
  const clean = String(hex).replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(num)) return `rgba(88,101,242,${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

/**
 * Записывает токены темы в <html>. Вызывается при каждой смене темы/акцента
 * и один раз при монтировании приложения.
 */
export function applyTheme({ themeId = 'graphite', accent = '#5865f2', fontScale = 14 } = {}) {
  const root = document.documentElement;
  root.setAttribute('data-theme', themeId);

  root.style.setProperty('--color-accent', accent);
  root.style.setProperty('--color-accent-hover', shadeHex(accent, -22));
  root.style.setProperty('--color-accent-soft', withAlpha(accent, themeId === 'daylight' ? 0.14 : 0.18));

  // Читаемый контраст над акцентом: тёмный текст на светлых акцентах, белый на тёмных.
  const clean = accent.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  root.style.setProperty('--color-accent-fg', luminance > 0.62 ? '#15171c' : '#ffffff');

  root.style.setProperty('--ui-font-size', `${fontScale}px`);

  // Синхронизация цвета системной панели/адресной строки.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      'content',
      themeId === 'daylight' ? '#f4f5f7' : themeId === 'oled' ? '#000000' : accent,
    );
  }
}

export function readStoredTheme() {
  let themeId = 'graphite';
  let accent = '#5865f2';
  let fontScale = 14;
  try {
    const storedTheme = localStorage.getItem(KEY_THEME);
    if (storedTheme && THEMES.some((t) => t.id === storedTheme)) themeId = storedTheme;

    const storedAccent = localStorage.getItem(KEY_ACCENT);
    if (storedAccent && /^#[0-9a-fA-F]{6}$/.test(storedAccent)) accent = storedAccent;

    const storedFont = parseFloat(localStorage.getItem(KEY_FONT));
    if (storedFont >= 12 && storedFont <= 19) fontScale = storedFont;
  } catch {
    /* приватный режим / заблокированный storage — работаем с дефолтами */
  }
  return { themeId, accent, fontScale };
}

export function persistTheme({ themeId, accent, fontScale }) {
  try {
    if (themeId) localStorage.setItem(KEY_THEME, themeId);
    if (accent) localStorage.setItem(KEY_ACCENT, accent);
    if (fontScale) localStorage.setItem(KEY_FONT, String(fontScale));
  } catch {
    /* не критично для UI */
  }
}

/** Полный цикл: применить + сохранить одной операцией. */
export function setThemeState(next) {
  applyTheme(next);
  persistTheme(next);
}

/** Тема доступна только в Pro — Used для блокировки превью в настройках. */
export function isThemeLocked(themeId, isPro) {
  const theme = THEMES.find((t) => t.id === themeId);
  return Boolean(theme && theme.tier === 'pro' && !isPro);
}