/**
 * ChatStage — сцена диалога.
 *
 * Здесь собраны: закреплённая плашка, лента пузырей с разделителями дат,
 * индикатор «печатает…», композер с вложениями (фото/файл/кружочек/граффити),
 * запись голосового с таймером и отменой свайпом, а также состояния
 * «сворачивание» и «молния» (typing).
 */
import { useEffect, useRef, useState } from 'react';
import {
  Pin, X, Paperclip, Image as ImageIcon, Mic, Send, SmilePlus,
  Video, Palette, ListTodo, MapPin, Trash2, Eye, Phone, Search,
} from 'lucide-react';
import { cn, formatDuration, formatTime, formatUnread } from '../lib/utils.js';
import { Avatar } from './ui/Primitives.jsx';
import MessageBubble from './MessageBubble.jsx';
import { USERS } from '../mock/mockData.js';

export default function ChatStage({
  chat,
  messages = [],
  onSendMessage,
  onAction,
  onToggleReaction,
  onToggleTodoItem,
  onVotePoll,
  onOpenLightbox,
  onOpenMap,
  onOpenProfile,
  onUnpin,
  onCall,
  onToggleSidebar,
}) {
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);

  const listRef = useRef(null);
  const inputRef = useRef(null);

  const peer = USERS[chat.peerUid];

  /* Авто-скролл к последнему сообщению, но не дёргаем, если юзер прокрутил вверх. */
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 220;
    if (nearBottom) el.scrollTop = el.scrollHeight;
  }, [messages.length, chat.id]);

  /* Сброс состояния при смене чата. */
  useEffect(() => {
    setDraft('');
    setRecording(false);
    setAttachOpen(false);
    setCollapsed(false);
  }, [chat.id]);

  /* Таймер записи голосового. */
  useEffect(() => {
    if (!recording) return undefined;
    const t = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onSendMessage({ kind: 'text', body: text });
    setDraft('');
  };

  const onKeyDown = (e) => {
    // Enter — отправить, Shift+Enter — перенос строки (стандарт мессенджеров).
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const finishVoice = (cancel) => {
    setRecording(false);
    if (!cancel && recSeconds > 0) {
      onSendMessage({ kind: 'voice', body: '', dur: recSeconds });
    }
    setRecSeconds(0);
  };

  const attach = (kind) => {
    setAttachOpen(false);
    if (kind === 'todo') onAction?.('open-todo-modal');
    else if (kind === 'geo') onSendMessage({ kind: 'geo', body: 'Студия на Никольской', geo: { lat: 55.7631, lng: 37.6112, label: 'Студия на Никольской' } });
    else onSendMessage({ kind, body: `mock://${kind}` });
  };

  const groups = groupByDate(messages);

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col bg-stage">
      {/* ---------------------------- Заголовок ---------------------------- */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-sidebar/70 px-3 backdrop-blur-sm">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="icon-btn icon-btn-sm lg:hidden"
          aria-label="Открыть боковую панель"
        >
          ☰
        </button>

        <button
          type="button"
          onClick={() => onOpenProfile?.(chat.peerUid)}
          className="flex min-w-0 items-center gap-2.5 text-left"
        >
          {chat.type === 'saved' ? (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-fg">
              <Pin size={15} />
            </span>
          ) : (
            <Avatar user={peer} size="md" status={peer?.status} showStatus />
          )}

          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-bold text-main">{chat.title}</span>
              {chat.type === 'group' && <span className="shrink-0 text-2xs text-muted">#</span>}
            </span>
            <span className="block truncate text-[11px] text-muted">
              {chat.typing ? (
                <span className="text-accent">печатает…</span>
              ) : chat.subtitle ? (
                chat.subtitle
              ) : (
                peer?.activityText || STATUS_HINT[peer?.status] || 'Не в сети'
              )}
            </span>
          </span>
        </button>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button type="button" className="icon-btn icon-btn-sm" aria-label="Поиск в чате" onClick={() => onAction?.('open-search')}>
            <Search size={15} />
          </button>
          {chat.type !== 'saved' && (
            <button type="button" className="icon-btn icon-btn-sm" aria-label="Позвонить" onClick={onCall}>
              <Phone size={15} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
            onClick={() => setCollapsed((v) => !v)}
            title="Свернуть правую панель"
          >
            {collapsed ? '»' : '«'}
          </button>
        </div>
      </header>

      {/* ----------------------- Закреплённое сообщение ----------------------- */}
      {chat.pinnedText && (
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-elevated/60 px-3 py-1.5">
          <Pin size={13} className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold uppercase tracking-wide text-muted">Закреплено</span>
            <span className="block truncate text-xs text-secondary">{chat.pinnedText}</span>
          </span>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onUnpin} aria-label="Открепить">
            <X size={13} />
          </button>
        </div>
      )}

      {/* ------------------------------ Лента ------------------------------ */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 sm:px-5" role="log" aria-live="polite">
        <div className="mx-auto flex max-w-stage flex-col gap-1">
          {groups.map((grp) => (
            <div key={grp.label}>
              <div className="my-3 flex items-center gap-3">
                <span className="h-px flex-1 bg-line" />
                <span className="rounded-full bg-elevated px-2.5 py-0.5 text-[10px] font-semibold text-muted">
                  {grp.label}
                </span>
                <span className="h-px flex-1 bg-line" />
              </div>

              {grp.items.map((m) => (
                <div key={m.id} className="py-[3px]">
                  <MessageBubble
                    message={m}
                    own={m.senderUid === 'u_self'}
                    isGroup={chat.type === 'group'}
                    onAction={onAction}
                    onToggleReaction={onToggleReaction}
                    onToggleTodoItem={onToggleTodoItem}
                    onVotePoll={onVotePoll}
                    onOpenLightbox={onOpenLightbox}
                    onOpenMap={onOpenMap}
                    onOpenProfile={onOpenProfile}
                  />
                </div>
              ))}
            </div>
          ))}

          {/* Индикатор «печатает…» с тремя точками */}
          {chat.typing && (
            <div className="flex items-center gap-2 py-2 animate-fade-in">
              <Avatar user={peer} size="sm" />
              <span className="flex items-center gap-1 rounded-full bg-elevated px-2.5 py-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-muted animate-typing-dot"
                    style={{ animationDelay: `${i * 0.16}s` }}
                  />
                ))}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ----------------------------- Композер ----------------------------- */}
      <footer className="shrink-0 border-t border-line bg-sidebar/60 px-3 py-2.5 sm:px-5">
        <div className="mx-auto max-w-composer">
          {recording ? (
            <div className="flex items-center gap-3 rounded-xl border border-danger/40 bg-danger/5 px-3 py-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger animate-rec-pulse" aria-hidden="true" />
              <span className="tabular text-sm font-semibold text-danger">{formatDuration(recSeconds)}</span>
              <span className="min-w-0 flex-1 truncate text-xs text-muted">Идёт запись голосового…</span>

              <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => finishVoice(true)}>
                <Trash2 size={14} />
                Отменить
              </button>
              <button type="button" className="btn btn-solid btn-sm" onClick={() => finishVoice(false)}>
                <Send size={14} />
                Отправить
              </button>
            </div>
          ) : (
            <div className="flex items-end gap-1.5">
              <div className="relative">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Прикрепить медиа"
                  aria-expanded={attachOpen}
                  onClick={() => setAttachOpen((v) => !v)}
                >
                  <Paperclip size={18} />
                </button>

                {attachOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Закрыть меню вложений"
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setAttachOpen(false)}
                    />
                    <div className="absolute bottom-11 left-0 z-50 w-56 rounded-lg border border-line bg-elevated py-1 shadow-pop animate-scale-in">
                      <AttachRow icon={ImageIcon} label="Фото или изображение" onClick={() => attach('image')} />
                      <AttachRow icon={Video} label="Видео-кружочек" onClick={() => attach('circle')} />
                      <AttachRow icon={Palette} label="Граффити" onClick={() => attach('graffiti')} />
                      <AttachRow icon={ListTodo} label="Чек-лист" onClick={() => attach('todo')} />
                      <AttachRow icon={MapPin} label="Геопозиция" onClick={() => attach('geo')} />
                      <AttachRow icon={SmilePlus} label="Стикер" onClick={() => attach('sticker')} />
                    </div>
                  </>
                )}
              </div>

              <textarea
                ref={inputRef}
                rows={1}
                className="field max-h-32 flex-1 resize-none py-2.5"
                placeholder="Напишите сообщение…  @calc 2+2  ·  #теги  ·  /команды"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                aria-label="Поле ввода сообщения"
              />

              {draft.trim() ? (
                <button type="button" className="btn btn-solid h-9 w-9 !p-0" onClick={send} aria-label="Отправить">
                  <Send size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="icon-btn h-9 w-9"
                  aria-label="Записать голосовое"
                  onClick={() => setRecording(true)}
                >
                  <Mic size={18} />
                </button>
              )}
            </div>
          )}

          <p className="mt-1.5 px-1 text-[10px] text-muted">
            Enter — отправить · Shift+Enter — новая строка
          </p>
        </div>
      </footer>
    </section>
  );
}

const STATUS_HINT = {
  online: 'В сети',
  idle: 'Отошёл',
  dnd: 'Не беспокоить',
  invisible: 'Не в сети',
};

function AttachRow({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-secondary transition-colors hover:bg-hover hover:text-main"
    >
      <Icon size={15} className="text-muted" />
      {label}
    </button>
  );
}

/** Разбивает ленту на блоки по календарным дням. */
function groupByDate(messages) {
  const out = [];
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  for (const m of messages) {
    const d = new Date(m.ts).toDateString();
    const label = d === today ? 'Сегодня' : d === yesterday ? 'Вчера' : formatTime(m.ts) && new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(m.ts));

    const last = out[out.length - 1];
    if (last && last.label === label) last.items.push(m);
    else out.push({ label, items: [m] });
  }

  return out;
}