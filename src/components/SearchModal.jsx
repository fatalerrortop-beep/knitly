/**
 * SearchModal — быстрый поиск по Ctrl+K.
 *
 * Ищет по локальному стейту (см. lib/search.js): чаты, сообщения и участников.
 * Ничего не отправляет по сети и не хранит историю запросов. Строка поиска
 * живёт только здесь, поэтому при закрытии окна она исчезает вместе с ним.
 */
import { useMemo, useState } from 'react';
import { Hash, MessageSquare, Users, Search } from 'lucide-react';
import { Modal, EmptyState } from './ui/Primitives.jsx';
import { searchAll, isEmptyResult } from '../lib/search.js';
import { formatRelative } from '../lib/utils.js';

export default function SearchModal({ chats, onClose, onOpenChat, onOpenProfile }) {
  const [q, setQ] = useState('');

  // Поиск дешёвый, поэтому дебаунс не нужен — считаем прямо в рендере.
  const result = useMemo(() => searchAll(q, chats), [q, chats]);
  const empty = isEmptyResult(result);

  return (
    <Modal open onClose={onClose} title="Поиск" subtitle="Чаты, сообщения и участники">
      <div className="flex items-center gap-2 rounded-lg border border-line bg-rail px-2.5 py-2">
        <Search size={15} className="shrink-0 text-muted" />
        <input
          className="w-full bg-transparent text-sm text-main outline-none placeholder:text-muted"
          placeholder="Начни вводить запрос…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
          aria-label="Поисковый запрос"
        />
      </div>

      {!q.trim() && (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Введите запрос — поиск идёт по названию чатов, тексту сообщений и участникам.
          Ctrl + K открывает это окно из любого раздела.
        </p>
      )}

      {q.trim() && empty && (
        <div className="mt-2">
          <EmptyState icon={Search} title="Ничего не найдено" hint="Попробуй другое слово или более короткий запрос." />
        </div>
      )}

      {q.trim() && !empty && (
        <div className="mt-3 flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
          {result.chats.length > 0 && (
            <Group title="Чаты">
              {result.chats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onOpenChat?.(c.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-hover"
                >
                  <Hash size={14} className="shrink-0 text-accent" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-main">{c.title}</span>
                    <span className="block truncate text-[10px] text-muted">{c.subtitle}</span>
                  </span>
                </button>
              ))}
            </Group>
          )}

          {result.messages.length > 0 && (
            <Group title={`Сообщения · ${result.messages.length}`}>
              {result.messages.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenChat?.(m.chatId)}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-hover"
                >
                  <MessageSquare size={14} className="mt-0.5 shrink-0 text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-medium text-secondary">
                      {m.sender} · {m.chatTitle}
                    </span>
                    <span className="block truncate text-[11px] text-muted">{m.snippet}</span>
                  </span>
                  {m.ts && <span className="shrink-0 text-[10px] text-muted">{formatRelative(m.ts)}</span>}
                </button>
              ))}
            </Group>
          )}

          {result.people.length > 0 && (
            <Group title={`Участники · ${result.people.length}`}>
              {result.people.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => onOpenProfile?.(u.uid)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-hover"
                >
                  <Users size={14} className="shrink-0 text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-main">{u.name}</span>
                    <span className="block truncate text-[10px] text-muted">@{u.handle}</span>
                  </span>
                </button>
              ))}
            </Group>
          )}
        </div>
      )}
    </Modal>
  );
}

function Group({ title, children }) {
  return (
    <section>
      <h4 className="mb-1 px-2 text-[10px] font-bold uppercase tracking-wide text-muted">{title}</h4>
      <div className="flex flex-col gap-0.5">{children}</div>
    </section>
  );
}