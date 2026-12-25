/**
 * MessageBubble — единый рендерер всех типов сообщений.
 *
 * Ключевое UX-решение (фикс бага наезда кнопки на текст):
 * кнопка «⋮» и панель действий выносятся ЗА границы пузыря в отведённый
 * flex-слот, а не позиционируются абсолютно поверх контента. Поэтому
 * текст никогда не перекрывается, а кнопка не «уезжает» на длинных строках.
 *
 * Все тексты проходят через React-рендер сегментов (parseTextSegments),
 * dangerouslySetInnerHTML здесь не используется в принципе.
 */
import { useState } from 'react';
import {
  MoreVertical, Reply, Pencil, Forward, Copy, Pin, Trash2, Ban, Clock,
} from 'lucide-react';
import { cn, formatTime, parseTextSegments, colorFromString, initials } from '../lib/utils.js';
import { USERS } from '../mock/mockData.js';
import { VoiceNote, RoundVideo, TodoCard, GeoPing, PollCard, FileCard } from './MessageCards.jsx';

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '😂', '😮', '🙏'];

export default function MessageBubble({
  message: m,
  own,
  isGroup,
  onAction,
  onToggleReaction,
  onToggleTodoItem,
  onVotePoll,
  onRevealSpoiler,
  onOpenLightbox,
  onOpenMap,
  onOpenProfile,
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [revealed, setRevealed] = useState(!m.spoiler);

  const author = USERS[m.senderUid];

  /* ------------------------- Видео-кружочек ------------------------- */
  if (m.kind === 'circle') {
    return (
      <Row own={own} onAction={onAction} menu={showMenu} setMenu={setShowMenu} id={m.id}>
        <RoundVideo message={m} own={own} onOpen={onOpenLightbox} />
      </Row>
    );
  }

  return (
    <Row own={own} onAction={onAction} menu={showMenu} setMenu={setShowMenu} id={m.id}>
      <article
        className={cn(
          'bubble group max-w-[520px]',
          own && 'bubble-own',
          m.oneTime && 'border-dashed',
        )}
        data-msg-id={m.id}
      >
        {/* Имя автора в групповых чатах */}
        {isGroup && !own && (
          <button
            type="button"
            onClick={() => onOpenProfile?.(m.senderUid)}
            className="mb-0.5 block text-xs font-bold transition-opacity hover:opacity-80"
            style={{ color: own ? undefined : colorFromString(m.senderUid) }}
          >
            {m.senderName}
          </button>
        )}

        {/* Цитата-ответ */}
        {m.replyTo && (
          <div
            className={cn(
              'mb-1.5 rounded-md border-l-2 px-2 py-1',
              own ? 'border-white/60 bg-white/10' : 'border-accent bg-accent-soft',
            )}
          >
            <p className={cn('truncate text-[11px] font-bold', own ? 'text-white' : 'text-accent')}>
              {m.replyTo.sender}
            </p>
            <p className={cn('truncate text-[11px]', own ? 'text-white/80' : 'text-muted')}>{m.replyTo.text}</p>
          </div>
        )}

        {/* ---------------------- Содержимое ---------------------- */}
        {m.kind === 'image' || m.kind === 'graffiti' ? (
          <figure className="-mx-1 -my-0.5">
            <button
              type="button"
              onClick={() => revealed && onOpenLightbox?.(m.body)}
              className="block overflow-hidden rounded-lg"
              aria-label="Открыть изображение"
            >
              <img
                src={m.body}
                alt={m.caption || 'Изображение'}
                className={cn(
                  'max-h-[280px] w-full object-cover transition-transform',
                  revealed && 'hover:scale-[1.015]',
                  m.spoiler && 'blur-xl',
                )}
                draggable="false"
                loading="lazy"
              />
            </button>
            {m.caption && (
              <figcaption className={cn('mt-1 px-1 text-xs', own ? 'text-white/85' : 'text-secondary')}>
                {m.caption}
              </figcaption>
            )}
          </figure>
        ) : m.kind === 'voice' ? (
          <VoiceNote message={m} own={own} />
        ) : m.kind === 'todo' ? (
          <TodoCard message={m} own={own} onToggleItem={onToggleTodoItem} />
        ) : m.kind === 'geo' ? (
          <GeoPing message={m} own={own} onOpenMap={onOpenMap} />
        ) : m.kind === 'poll' ? (
          <PollCard message={m} own={own} onVote={onVotePoll} />
        ) : m.kind === 'file' ? (
          <FileCard message={m} own={own} />
        ) : (
          /* Текст: сегменты текста/ссылки/хэштеги/упоминания */
          <p className="whitespace-pre-wrap break-words">
            {parseTextSegments(m.body).map((seg, i) => {
              if (seg.type === 'link')
                return (
                  <a
                    key={i}
                    href={seg.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn('underline decoration-dotted', own ? 'text-white' : 'text-accent')}
                  >
                    {seg.value}
                  </a>
                );
              if (seg.type === 'hashtag' || seg.type === 'mention')
                return (
                  <span key={i} className={cn('font-semibold', own ? 'text-white' : 'text-accent')}>
                    {seg.value}
                  </span>
                );
              return <span key={i}>{seg.value}</span>;
            })}
          </p>
        )}

        {/* Спойлер: плёнка поверх контента до раскрытия */}
        {m.spoiler && !revealed && (
          <button
            type="button"
            onClick={() => {
              setRevealed(true);
              onRevealSpoiler?.(m.id);
            }}
            className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/55 text-[11px] font-bold text-white backdrop-blur-sm transition-opacity hover:opacity-90"
          >
            Показать скрытый контент
          </button>
        )}

        {/* Реакции */}
        {Object.keys(m.reactions || {}).some((k) => m.reactions[k] > 0) && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {Object.entries(m.reactions)
              .filter(([, v]) => v > 0)
              .map(([emoji, count]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onToggleReaction?.(m.id, emoji)}
                  className={cn(
                    'flex items-center gap-1 rounded-full border px-1.5 py-[1px] text-[11px] font-semibold transition-colors',
                    own
                      ? 'border-white/30 bg-white/15 text-white hover:bg-white/25'
                      : 'border-line bg-elevated text-secondary hover:bg-hover',
                  )}
                >
                  <span>{emoji}</span>
                  <span className="tabular">{count}</span>
                </button>
              ))}
          </div>
        )}

        {/* Метаданные */}
        <span
          className={cn(
            'mt-1 flex items-center justify-end gap-1 text-[10px]',
            own ? 'text-white/70' : 'text-muted',
          )}
        >
          {m.oneTime && (
            <span className="flex items-center gap-0.5">
              <Clock size={9} />
              1x
            </span>
          )}
          {m.edited && <span>изменено</span>}
          <span className="tabular">{formatTime(m.ts)}</span>
        </span>

        {/* Пикер реакций появляется при наведении */}
        {showPicker && (
          <div className="absolute -top-9 left-1/2 z-30 flex -translate-x-1/2 gap-0.5 rounded-full border border-line bg-elevated px-1.5 py-1 shadow-lift animate-scale-in">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onToggleReaction?.(m.id, emoji);
                  setShowPicker(false);
                }}
                className="rounded-full px-1 text-sm transition-transform hover:scale-125"
                aria-label={`Реакция ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </article>
    </Row>
  );
}

/**
 * Обёртка пузыря: даёт отведённый слот под кнопки справа (⋮ и выбор реакции)
 * и выносную панель действий. Кнопки НЕ перекрывают текст.
 */
function Row({ own, children, onAction, menu, setMenu, id }) {
  return (
    <div
      className={cn('group/row flex w-full items-end gap-1.5 animate-fade-up', own ? 'justify-end' : 'justify-start')}
      onMouseLeave={() => setMenu(false)}
    >
      {!own && (
        <button type="button" onClick={() => setMenu((v) => !v)} className="icon-btn icon-btn-sm mb-1 opacity-0 transition-opacity group-hover/row:opacity-100" aria-label="Выбрать реакцию">
          🙂
        </button>
      )}

      <div className={cn('relative min-w-0', own ? 'order-2' : 'order-1')}>{children}</div>

      {/* Слот действий — фиксированная ширина, поэтому текст не сдвигается */}
      <div className={cn('relative flex w-7 shrink-0 items-center justify-center gap-0.5', own ? 'order-1' : 'order-2')}>
        <button
          type="button"
          onClick={() => setMenu((v) => !v)}
          className={cn(
            'icon-btn icon-btn-sm opacity-0 transition-opacity group-hover/row:opacity-100',
            menu && 'opacity-100 bg-hover text-main',
          )}
          aria-label="Действия с сообщением"
          aria-expanded={menu}
        >
          <MoreVertical size={14} />
        </button>

        {menu && <ContextMenu messageId={id} onAction={onAction} />}
      </div>
    </div>
  );
}

/** Контекстное меню сообщения (без системных confirm — удаление через тост-подтверждение). */
function ContextMenu({ messageId, onAction }) {
  const items = [
    { id: 'reply', label: 'Ответить', icon: Reply },
    { id: 'edit', label: 'Редактировать', icon: Pencil },
    { id: 'forward', label: 'Переслать', icon: Forward },
    { id: 'copy', label: 'Копировать текст', icon: Copy },
    { id: 'pin', label: 'Закрепить', icon: Pin },
    { id: 'delete', label: 'Удалить', icon: Trash2, danger: true },
    { id: 'block', label: 'Заблокировать', icon: Ban, danger: true },
  ];

  return (
    <>
      {/* Кликабельная подложка для закрытия меню */}
      <button
        type="button"
        aria-label="Закрыть меню"
        className="fixed inset-0 z-40 cursor-default"
        onClick={() => onAction?.('close-menu')}
      />

      <div className="absolute bottom-0 right-7 z-50 w-48 overflow-hidden rounded-lg border border-line bg-elevated py-1 shadow-pop animate-scale-in">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => {
                onAction?.(it.id, messageId);
                onAction?.('close-menu');
              }}
              className={cn(
                'flex w-full items-center gap-2.5 px-3 py-[7px] text-left text-xs font-medium transition-colors',
                it.danger ? 'text-danger hover:bg-danger/10' : 'text-secondary hover:bg-hover hover:text-main',
              )}
            >
              <Icon size={14} />
              {it.label}
            </button>
          );
        })}
      </div>
    </>
  );
}