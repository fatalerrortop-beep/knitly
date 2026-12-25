/**
 * RightPanel — четвёртая колонка (300px), появляется только на экранах ≥1200px.
 *
 * Контекстная: в чате показывает профиль собеседника и общие медиа/файлы/ссылки
 * этого диалога, в «Друзьях» и «Ленте» — карточки «Активны сейчас».
 * На узких экранах колонка полностью схлопывается (hidden wide:flex), поэтому
 * сцена чата никогда не отжимается и колонка max-w-stage остаётся в центре.
 */
import { useMemo } from 'react';
import {
  X, FileText, Link2, ImageOff, Bell, BellOff, Users, Music2, Radio,
} from 'lucide-react';
import { cn, formatRelative } from '../lib/utils.js';
import { Avatar, EmptyState } from './ui/Primitives.jsx';
import { USERS, STATUS_META } from '../mock/mockData.js';

/* ------------------------------------------------------------------ */
/* Мелкие блоки                                                        */
/* ------------------------------------------------------------------ */
function PanelSection({ title, action, children, className }) {
  return (
    <section className={cn('border-b border-line px-3.5 py-3', className)}>
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-bold uppercase tracking-wide text-muted">{title}</h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function ActivityRow({ user, onOpenProfile }) {
  const meta = STATUS_META[user.status] || STATUS_META.offline;
  return (
    <button
      type="button"
      onClick={() => onOpenProfile?.(user.uid)}
      className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-hover"
    >
      <Avatar user={user} size="sm" status={user.status} showStatus />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-main">{user.displayName}</span>
        <span className="block truncate text-[10px]" style={{ color: meta.color }}>
          {user.activityText || meta.label}
        </span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Панель                                                              */
/* ------------------------------------------------------------------ */
export default function RightPanel({
  view,
  chat,
  messages = [],
  onOpenLightbox,
  onOpenProfile,
  onNotify,
  onToggleCollapsed,
}) {
  /* ---------------- Контент для чата ---------------- */
  const chatData = useMemo(() => {
    const peer = chat ? USERS[chat.peerUid] : null;
    const media = messages.filter((m) => m.kind === 'image' || m.kind === 'graffiti');
    const files = messages.filter((m) => m.kind === 'file');
    const links = messages
      .filter((m) => m.kind === 'text' && typeof m.body === 'string')
      .flatMap((m) => m.body.match(/https?:\/\/[^\s]+/g) || []);
    const voiceCount = messages.filter((m) => m.kind === 'voice' || m.kind === 'circle').length;
    const memberUids = chat?.memberUids || (peer ? [peer.uid] : []);

    return { peer, media, files, links, voiceCount, memberUids };
  }, [chat, messages]);

  /* ---------------- Контент для соц-разделов ---------------- */
  const activeNow = useMemo(
    () => Object.values(USERS).filter((u) => u.uid !== 'u_self' && u.status === 'online'),
    [],
  );
  const awayList = useMemo(
    () => Object.values(USERS).filter((u) => u.uid !== 'u_self' && u.status === 'idle'),
    [],
  );

  const isChat = Boolean(chat);
  const title = isChat ? 'О собеседнике' : 'Активны сейчас';

  return (
    <aside
      className="hidden h-full w-rpanelwide shrink-0 flex-col overflow-y-auto border-l border-line bg-sidebar/70 wide:flex"
      aria-label="Правая панель"
    >
      {/* ------------------------------ Шапка ------------------------------ */}
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-sidebar/80 px-3.5 backdrop-blur-sm">
        <h2 className="min-w-0 flex-1 truncate text-xs font-bold text-main">{title}</h2>
        <button
          type="button"
          className="icon-btn icon-btn-sm"
          aria-label="Скрыть правую панель"
          title="Скрыть правую панель"
          onClick={onToggleCollapsed}
        >
          <X size={14} />
        </button>
      </header>

      {/* ============================ ЧАТ ============================ */}
      {isChat && (
        <>
          {/* Профиль собеседника */}
          <section className="flex flex-col items-center gap-2 border-b border-line px-3.5 py-4 text-center">
            {chat.type === 'saved' ? (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-fg">
                <FileText size={26} />
              </span>
            ) : (
              <Avatar
                user={chatData.peer}
                size="lg"
                status={chatData.peer?.status}
                showStatus
                className="[&_div]:!h-16 [&_div]:!w-16"
              />
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-main">{chat.title}</p>
              <p className="truncate text-[11px] text-muted">
                {chat.type === 'saved'
                  ? 'Только ты'
                  : chatData.peer
                    ? `@${chatData.peer.handle} ${chatData.peer.tag}`
                    : ''}
              </p>
            </div>

            {chatData.peer && (
              <p
                className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-semibold"
                style={{ color: (STATUS_META[chatData.peer.status] || STATUS_META.offline).color }}
              >
                {chatData.peer.activityText ||
                  (STATUS_META[chatData.peer.status] || STATUS_META.offline).label}
              </p>
            )}

            <p className="text-[10px] text-muted">
              {chatData.peer?.lastSeen ? `Был(а) ${formatRelative(chatData.peer.lastSeen)}` : 'Онлайн сейчас'}
            </p>

            <div className="mt-1 flex w-full gap-1.5">
              <button
                type="button"
                className="btn btn-subtle btn-sm flex-1"
                onClick={() => onNotify?.({ type: 'info', text: 'Профиль открыт' })}
              >
                Профиль
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Отключить уведомления чата"
                onClick={() => onNotify?.({ type: 'info', text: 'Уведомления отключены' })}
              >
                <BellOff size={16} />
              </button>
            </div>
          </section>

          {/* Статистика диалога */}
          <div className="grid grid-cols-3 gap-px border-b border-line bg-line">
            {[
              { k: 'Медиа', v: chatData.media.length },
              { k: 'Голос', v: chatData.voiceCount },
              { k: 'Файлы', v: chatData.files.length },
            ].map((s) => (
              <div key={s.k} className="bg-sidebar px-2 py-2.5 text-center">
                <p className="tabular text-sm font-bold text-main">{s.v}</p>
                <p className="text-[10px] uppercase tracking-wide text-muted">{s.k}</p>
              </div>
            ))}
          </div>

          {/* Общие медиа */}
          <PanelSection title={`Общие медиа · ${chatData.media.length}`}>
            {chatData.media.length === 0 ? (
              <p className="flex items-center gap-2 text-[11px] text-muted">
                <ImageOff size={13} />
                В этом чате пока нет изображений
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {chatData.media.slice(0, 9).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenLightbox?.(m.body)}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-line"
                    aria-label="Открыть изображение"
                  >
                    <img
                      src={m.body}
                      alt={m.caption || 'Медиа чата'}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      loading="lazy"
                      draggable="false"
                    />
                  </button>
                ))}
              </div>
            )}
          </PanelSection>

          {/* Общие файлы */}
          {chatData.files.length > 0 && (
            <PanelSection title={`Файлы · ${chatData.files.length}`}>
              <ul className="flex flex-col gap-1">
                {chatData.files.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onNotify?.({ type: 'info', text: `Скачивание: ${m.body}` })}
                      className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-hover"
                    >
                      <FileText size={14} className="shrink-0 text-accent" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-medium text-secondary">{m.body}</span>
                        <span className="block text-[10px] text-muted">{m.fileSize || '—'}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </PanelSection>
          )}

          {/* Общие ссылки */}
          {chatData.links.length > 0 && (
            <PanelSection title={`Ссылки · ${chatData.links.length}`}>
              <ul className="flex flex-col gap-1">
                {chatData.links.slice(0, 5).map((href, i) => (
                  <li key={`${href}-${i}`}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 truncate rounded-lg px-1.5 py-1.5 text-[11px] text-accent transition-colors hover:bg-hover"
                    >
                      <Link2 size={13} className="shrink-0" />
                      <span className="truncate">{href.replace(/^https?:\/\//, '')}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </PanelSection>
          )}

          {/* Участники */}
          {chat.type !== 'saved' && chatData.memberUids.length > 0 && (
            <PanelSection title={`Участники · ${chatData.memberUids.length}`}>
              <div className="flex flex-col gap-0.5">
                {chatData.memberUids.map((id) => USERS[id]).filter(Boolean).map((u) => (
                  <ActivityRow key={u.uid} user={u} onOpenProfile={onOpenProfile} />
                ))}
              </div>
            </PanelSection>
          )}
        </>
      )}

      {/* ==================== SOCIAL (Друзья / Лента) ==================== */}
      {!isChat && (
        <>
          <PanelSection title={`Активны сейчас · ${activeNow.length}`}>
            {activeNow.length === 0 ? (
              <EmptyState icon={Users} title="Никого нет в сети" hint="Как только друзья появятся онлайн, они окажутся здесь." />
            ) : (
              <div className="flex flex-col gap-0.5">
                {activeNow.map((u) => (
                  <ActivityRow key={u.uid} user={u} onOpenProfile={onOpenProfile} />
                ))}
              </div>
            )}
          </PanelSection>

          {awayList.length > 0 && (
            <PanelSection title={`Отошли · ${awayList.length}`}>
              <div className="flex flex-col gap-0.5">
                {awayList.map((u) => (
                  <ActivityRow key={u.uid} user={u} onOpenProfile={onOpenProfile} />
                ))}
              </div>
            </PanelSection>
          )}

          <PanelSection title="Сейчас в эфире">
            <ul className="flex flex-col gap-1.5">
              <li className="flex items-center gap-2 rounded-lg bg-elevated px-2 py-2">
                <Radio size={14} className="shrink-0 text-danger" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold text-secondary">Voice Lounge</span>
                  <span className="block text-[10px] text-muted">2 участника · Лена, Мира</span>
                </span>
              </li>
              <li className="flex items-center gap-2 rounded-lg bg-elevated px-2 py-2">
                <Music2 size={14} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold text-secondary">Audio City — Lo-Fi</span>
                  <span className="block text-[10px] text-muted">Слушает Kenji Ito</span>
                </span>
              </li>
            </ul>
          </PanelSection>

          <PanelSection title="Уведомления" className="border-b-0">
            <p className="text-[11px] leading-relaxed text-muted">
              Здесь появятся упоминания, новые друзья и посты, на которые ты подписался.
            </p>
            <button
              type="button"
              className="btn btn-subtle btn-sm mt-2 w-full"
              onClick={() => onNotify?.({ type: 'info', text: 'Настройки уведомлений' })}
            >
              <Bell size={14} />
              Настроить
            </button>
          </PanelSection>
        </>
      )}
    </aside>
  );
}