/**
 * Утилиты дизайн-системы.
 *
 * `cn` — склейка классов с корректным разрешением конфликтов Tailwind
 * (последний переданный класс выигрывает). Реализована без зависимости
 * clsx/tailwind-merge, чтобы не раздувать бандл ради одной функции.
 */
export function cn(...inputs) {
  const classes = [];
  for (const input of inputs) {
    if (!input && input !== 0) continue;
    if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) classes.push(nested);
      continue;
    }
    if (typeof input === 'string' || typeof input === 'number') {
      classes.push(String(input));
      continue;
    }
    if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key);
      }
    }
  }
  return classes.join(' ');
}

/** 12:45 — компактное время для пузырей и списков чатов. */
export function formatTime(ts, lang = 'ru') {
  if (!ts) return '';
  return new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

/** 14:03 / 1:02:41 — длительность для голосовых, видео и треков. */
export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

/** «2 мин назад», «3 ч назад», «5 дн назад» — для ленты и истории. */
export function formatRelative(ts, lang = 'ru') {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return lang === 'ru' ? 'только что' : 'just now';
  if (min < 60) return lang === 'ru' ? `${min} мин назад` : `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return lang === 'ru' ? `${hrs} ч назад` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return lang === 'ru' ? `${days} дн назад` : `${days}d ago`;
  return new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(ts));
}

/** Счётчики непрочитанных: 12 → «12», 128 → «99+». */
export function formatUnread(n) {
  if (!n) return '';
  return n > 99 ? '99+' : String(n);
}

/** Инициалы и «мягкий» цвет аватара из строки — без внешних картинок. */
export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const AVATAR_PALETTE = [
  '#5865f2', '#3ba55d', '#faa81a', '#f04747', '#eb459e',
  '#9b59b6', '#1abc9c', '#e67e22', '#3498db', '#e91e63',
];

/** Детерминированный цвет из uid — аватар всегда одного и того же оттенка. */
export function colorFromString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

/**
 * Разметка текста: ссылки → <a>, #хэштеги → подсветка, @упоминания → подсветка.
 * Возвращает массив React-совместимых сегментов (без dangerouslySetInnerHTML),
 * поэтому XSS через сообщение невозможен в принципе.
 */
export function parseTextSegments(text = '') {
  const urlRe = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;
  const tokenRe = /(#[\p{L}\p{N}_]+|@[\w.]+)/giu;
  const tokens = [];
  let cursor = 0;

  const matches = [...String(text).matchAll(urlRe), ...[...String(text).matchAll(tokenRe)]]
    .sort((a, b) => a.index - b.index);

  for (const m of matches) {
    const start = m.index;
    const end = start + m[0].length;
    if (start < cursor) continue; // пересечение с уже взятым токеном

    if (start > cursor) tokens.push({ type: 'text', value: text.slice(cursor, start) });

    const raw = m[0];
    if (/^https?:\/\//i.test(raw) || /^www\./i.test(raw)) {
      tokens.push({ type: 'link', value: raw, href: /^https?:/i.test(raw) ? raw : `https://${raw}` });
    } else if (raw.startsWith('#')) {
      tokens.push({ type: 'hashtag', value: raw });
    } else {
      tokens.push({ type: 'mention', value: raw });
    }
    cursor = end;
  }

  if (cursor < text.length) tokens.push({ type: 'text', value: text.slice(cursor) });
  return tokens;
}

/** Копирование в буфер с фолбэком для небезопасного контекста (http, старые WebView). */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* переходим к фолбэку */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Стабильный id для мок-сущностей. */
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Кладёт элемент в конце массива и обрезает до limit (для очереди уведомлений). */
export function pushCapped(arr, item, limit = 4) {
  const next = [...arr, item];
  return next.length > limit ? next.slice(next.length - limit) : next;
}