/**
 * Мок-бот: обрабатывает команды в тексте сообщения.
 *
 * Арифметика — через безопасный разбор из lib/expr.js, никакого Function()/eval.
 * Возвращает текст ответа или null, если команды не распознаны.
 */
import { evaluateExpression } from './expr.js';

/**
 * Разбирает входящее сообщение.
 * @returns {string|null} текст ответа бота, либо null.
 */
export function botReply(rawText) {
  const text = String(rawText).trim();

  if (text.startsWith('@calc ')) {
    const result = evaluateExpression(text.slice(6));
    return result.ok
      ? `${text.slice(6).trim()} = ${result.value}`
      : 'Не удалось вычислить выражение';
  }

  if (text.startsWith('@random ')) {
    const max = Math.max(2, parseInt(text.slice(8), 10) || 100);
    return `Случайное число (1..${max}): ${Math.floor(Math.random() * max) + 1}`;
  }

  if (text.startsWith('/')) {
    return `Команда ${text.split(' ')[0]} выполнена`;
  }

  return null;
}

/** Добавляет сообщение бота в чат. */
export function botMessage(id, reply, makeId) {
  return {
    id: makeId('m'),
    senderUid: 'bot_calc',
    senderName: '@calc',
    kind: 'text',
    body: reply,
    ts: Date.now(),
    reactions: {},
  };
}