/**
 * Поиск по локальным данным: сообщения, чаты и участники.
 *
 * Никакого сетевого запроса — всё считается по тому, что уже лежит в стейте.
 * Возвращает готовые к рендеру группы результатов, чтобы SearchModal
 * не занимался нормализацией регистра и нарезкой сниппетов.
 */
import { USERS } from '../mock/mockData.js';

const norm = (s) => String(s ?? '').toLowerCase();

/**
 * Ищет запрос по чатам, их сообщениям и участникам.
 * @param {string} query что ищем
 * @param {object} chats словарь чатов из стейта
 * @param {number} limit максимум результатов на группу
 */
export function searchAll(query, chats, limit = 6) {
  const q = norm(query).trim();
  if (!q) return { chats: [], messages: [], people: [] };

  const chatHits = [];
  const messageHits = [];
  const seen = new Set();

  for (const chat of Object.values(chats || {})) {
    if (norm(chat.title).includes(q)) {
      chatHits.push({ id: chat.id, title: chat.title, subtitle: chat.subtitle || chatTypeLabel(chat) });
    }

    for (const m of chat.messages || []) {
      const body = norm(m.body);
      if (!body.includes(q)) continue;
      messageHits.push({
        id: m.id,
        chatId: chat.id,
        chatTitle: chat.title,
        sender: m.senderName,
        snippet: snippet(m.body, q),
        ts: m.ts,
      });
      if (messageHits.length >= limit) break;
    }
    if (messageHits.length >= limit) break;
  }

  const peopleHits = Object.values(USERS)
    .filter((u) => u.uid !== 'u_self' && !seen.has(u.uid))
    .filter(
      (u) =>
        norm(u.displayName).includes(q) ||
        norm(u.handle).includes(q) ||
        norm(u.activityText).includes(q),
    )
    .slice(0, limit)
    .map((u) => ({ uid: u.uid, name: u.displayName, handle: u.handle, status: u.status }));

  return {
    chats: chatHits.slice(0, limit),
    messages: messageHits.slice(0, limit),
    people: peopleHits,
  };
}

function chatTypeLabel(chat) {
  if (chat.type === 'saved') return 'Заметки';
  if (chat.type === 'group') return `Группа · ${chat.memberUids?.length ?? 0}`;
  return 'Личный чат';
}

/** Вырезает кусок текста вокруг совпадения, чтобы сниппет был по делу. */
function snippet(text, q) {
  const s = String(text);
  const i = s.toLowerCase().indexOf(q);
  if (i < 0) return s.slice(0, 60);
  const start = Math.max(0, i - 24);
  const end = Math.min(s.length, i + q.length + 36);
  return (start > 0 ? '…' : '') + s.slice(start, end) + (end < s.length ? '…' : '');
}

/** Есть ли вообще хоть что-то найдено. */
export function isEmptyResult(res) {
  return !res.chats.length && !res.messages.length && !res.people.length;
}