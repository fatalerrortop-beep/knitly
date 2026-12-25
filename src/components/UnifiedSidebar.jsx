/**
 * Unified Sidebar — единая боковая панель шириной 272px.
 *
 * Один компонент обслуживает два режима (как в Discord):
 *  - Home: навигация соцсети + список чатов с папками (Telegram folders);
 *  - Пространство: список текстовых каналов, голосовой комнаты, Soundboard,
 *    Whiteboard и Screen Share.
 *
 * Отступы и типографика выверены, чтобы исключить тесную левую панель
 * и сырые ключи интерфейса из легаси-версии.
 */
import { useMemo, useState } from 'react';
import {
  Hash, Volume2, Users, Music2, Image, Film, Bookmark, Settings,
  Plus, Search, Pin, Mic2, Palette, MonitorUp, ChevronDown, UserRound, Compass,
} from 'lucide-react';
import { cn, formatUnread, formatRelative } from '../lib/utils.js';
import { Avatar } from './ui/Primitives.jsx';
import { USERS, STATUS_META, SOUNDBOARD_FX } from '../mock/mockData.js';

const FOLDERS = [
  { id: 'all', label: 'Все' },
  { id: 'direct', label: 'Личные' },
  { id: 'groups', label: 'Группы' },
  { id: 'saved', label: 'Избранное' },
  { id: 'unread', label: 'Непрочитанные' },
];

const SOCIAL_NAV = [
  { id: 'profile', label: 'Моя страница', icon: UserRound },
  { id: 'feed', label: 'Лента', icon: Compass },
  { id: 'people', label: 'Друзья', icon: Users },
  { id: 'music', label: 'Музыка', icon: Music2 },
  { id: 'photos', label: 'Фото', icon: Image },
  { id: 'clips', label: 'Клипы', icon: Film },
  { id: 'bookmarks', label: 'Закладки', icon: Bookmark },
];

export default function UnifiedSidebar({
  view,
  onNavigate,
  chats = {},
  activeChatId,
  onOpenChat,
  space,
  activeChannelId,
  onOpenChannel,
  onCreateSpace,
  onCreateGroup,
  onSearch,
  onSoundboard,
  onWhiteboard,
  onScreenShare,
  onOpenSettings,
  onOpenInvite,
}) {
  const [folder, setFolder] = useState('all');
  const [query, setQuery] = useState('');
  const [showSocial, setShowSocial] = useState(true);

  const chatList = useMemo(() => {
    const all = Object.values(chats);
    const filtered = all.filter((c) => {
      if (folder === 'unread' && !c.unread && !c.mentionCount) return false;
      if (['direct', 'groups', 'saved'].includes(folder) && c.folder !== folder) return false;
      if (query && !c.title.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
    // Закреплённые сверху, затем по свежести сообщения.
    return filtered.sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return (b.lastMessageTs || 0) - (a.lastMessageTs || 0);
    });
  }, [chats, folder, query]);

  const isSpace = Boolean(space);

  return (
    <aside className="flex h-full w-sidebarx shrink-0 flex-col border-r border-line bg-sidebar" aria-label="Навигация">
      {/* Заголовок панели */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
        <button
          type="button"
          onClick={onSearch}
          className="flex flex-1 items-center gap-2 rounded-lg bg-rail px-2.5 py-1.5 text-left text-xs text-muted transition-colors hover:text-secondary"
        >
          <Search size={13} />
          <span className="flex-1 truncate">Поиск…</span>
          <kbd className="rounded border border-line px-1 text-[10px] text-muted">Ctrl K</kbd>
        </button>
      </header>

      {isSpace ? (
        <SpaceContent
          space={space}
          activeChannelId={activeChannelId}
          onOpenChannel={onOpenChannel}
          onSoundboard={onSoundboard}
          onWhiteboard={onWhiteboard}
          onScreenShare={onScreenShare}
          onBack={() => onNavigate('chats')}
        />
      ) : (
        <div className="flex-1 overflow-y-auto px-2 py-2.5">
          {/* Соц-навигация (сворачиваемая, чтобы не красть место у чатам) */}
          <section className="mb-2">
            <button
              type="button"
              onClick={() => setShowSocial((v) => !v)}
              className="mb-1 flex w-full items-center justify-between rounded-md px-2 py-1 text-2xs font-bold uppercase tracking-wide text-muted transition-colors hover:text-secondary"
            >
              Навигация
              <ChevronDown size={12} className={cn('transition-transform', !showSocial && '-rotate-90')} />
            </button>

            {showSocial && (
              <div className="space-y-0.5">
                {SOCIAL_NAV.map((n) => {
                  const Icon = n.icon;
                  const active = view === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onNavigate(n.id)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2 py-[7px] text-sm transition-colors',
                        active ? 'bg-elevated font-semibold text-main' : 'text-secondary hover:bg-hover hover:text-main',
                      )}
                    >
                      <Icon size={16} className={active ? 'text-accent' : 'text-muted'} />
                      <span className="truncate">{n.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <div className="divider mb-2" />

          {/* Папки чатов */}
          <section>
            <div className="mb-1.5 flex items-center justify-between px-2">
              <span className="text-2xs font-bold uppercase tracking-wide text-muted">Чаты</span>
              <button
                type="button"
                onClick={onCreateGroup}
                className="icon-btn icon-btn-sm"
                aria-label="Создать групповой чат"
                title="Создать групповой чат"
              >
                <Plus size={15} />
              </button>
            </div>

            <div className="mb-2 flex gap-1 overflow-x-auto scroll-hide px-1">
              {FOLDERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFolder(f.id)}
                  className={cn('chip shrink-0', folder === f.id && 'chip-active')}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <input
              className="field mb-2 px-2.5 py-1.5 text-xs"
              placeholder="Фильтр по названию…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <div className="space-y-0.5">
              {chatList.map((c) => (
                <ChatRow
                  key={c.id}
                  chat={c}
                  active={activeChatId === c.id}
                  onClick={() => onOpenChat(c.id)}
                  onInvite={onOpenInvite}
                />
              ))}

              {!chatList.length && (
                <p className="px-3 py-6 text-center text-xs text-muted">В этой папке пусто</p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Подвал: приглашение + настройки */}
      <footer className="flex shrink-0 items-center justify-between gap-1 border-t border-line bg-dock px-2 py-2">
        <button type="button" onClick={onOpenInvite} className="btn btn-ghost btn-xs flex-1 justify-start">
          <Plus size={14} />
          Пригласить
        </button>
        <button type="button" onClick={onOpenSettings} className="icon-btn icon-btn-sm" aria-label="Настройки" title="Настройки">
          <Settings size={16} />
        </button>
      </footer>
    </aside>
  );
}

/**
 * Содержимое боковой панели внутри Пространства:
 * текстовые каналы (#), голосовые комнаты с участниками и панель активности
 * (Soundboard FX / Shared Whiteboard / Screen Share).
 */
function SpaceContent({ space, activeChannelId, onOpenChannel, onSoundboard, onWhiteboard, onScreenShare, onBack }) {
  const textChannels = space.channels.filter((c) => c.type === 'text');
  const voiceChannels = space.channels.filter((c) => c.type === 'voice');

  return (
    <div className="flex-1 overflow-y-auto px-2 py-2.5">
      <button
        type="button"
        onClick={onBack}
        className="mb-2 flex w-full items-center gap-2 rounded-lg bg-elevated px-2.5 py-2 text-left transition-colors hover:bg-hover"
      >
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
          style={{ background: space.color }}
        >
          {space.initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-main">{space.name}</span>
          <span className="block text-2xs text-muted">Пространство · {space.channels.length} каналов</span>
        </span>
      </button>

      <SectionLabel>Текстовые каналы</SectionLabel>
      <div className="space-y-0.5">
        {textChannels.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onOpenChannel(c.id)}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-2 py-[7px] text-sm transition-colors',
              activeChannelId === c.id ? 'bg-elevated font-semibold text-main' : 'text-secondary hover:bg-hover hover:text-main',
            )}
          >
            <Hash size={15} className={activeChannelId === c.id ? 'text-accent' : 'text-muted'} />
            <span className="truncate">{c.name}</span>
            {c.unread > 0 && activeChannelId !== c.id && (
              <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-main" aria-label="Непрочитанное" />
            )}
          </button>
        ))}
      </div>

      <SectionLabel>Голосовые комнаты</SectionLabel>
      <div className="space-y-1">
        {voiceChannels.map((c) => (
          <div key={c.id} className="rounded-lg bg-elevated/40 px-2 py-1.5">
            <button
              type="button"
              onClick={() => onOpenChannel(c.id)}
              className="flex w-full items-center gap-2 text-sm text-secondary transition-colors hover:text-main"
            >
              <Volume2 size={15} className="text-success" />
              <span className="truncate">{c.name}</span>
              <span className="ml-auto shrink-0 text-2xs text-muted">{c.members.length}</span>
            </button>

            <div className="mt-1.5 space-y-0.5 pl-6">
              {c.members.map((uid) => {
                const u = USERS[uid];
                if (!u) return null;
                return (
                  <div key={uid} className="flex items-center gap-2">
                    <Avatar user={u} size="sm" status={u.status} showStatus />
                    <span className="truncate text-xs text-muted">{u.displayName}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <SectionLabel>Активность</SectionLabel>
      <div className="space-y-0.5">
        <SideAction icon={Mic2} label="Soundboard FX" onClick={onSoundboard} />
        <SideAction icon={Palette} label="Shared Whiteboard" onClick={onWhiteboard} />
        <SideAction icon={MonitorUp} label="Демонстрация экрана" onClick={onScreenShare} />
      </div>

      <SectionLabel>Звуки</SectionLabel>
      <div className="grid grid-cols-3 gap-1.5">
        {SOUNDBOARD_FX.slice(0, 6).map((fx) => (
          <button
            key={fx.id}
            type="button"
            onClick={() => onSoundboard?.(fx)}
            className="flex flex-col items-center gap-1 rounded-lg border border-line bg-elevated py-2 transition-colors hover:bg-hover active:scale-95"
            title={fx.name}
          >
            <span className="text-base leading-none">{fx.emoji}</span>
            <span className="text-[10px] text-muted">{fx.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <p className="mb-1 mt-3 px-2 text-2xs font-bold uppercase tracking-wide text-muted first:mt-0">{children}</p>
  );
}

function SideAction({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-[7px] text-sm text-secondary transition-colors hover:bg-hover hover:text-main"
    >
      <Icon size={16} className="text-muted" />
      <span className="truncate">{label}</span>
    </button>
  );
}

/** Строка чата: аватар, статус, превью, непрочитанное, «печатает…». */
function ChatRow({ chat, active, onClick }) {
  const peer = USERS[chat.peerUid];
  const lastMsg = chat.messages?.[chat.messages.length - 1];
  const preview = lastMsg
    ? lastMsg.kind === 'voice'
      ? '🎤 Голосовое сообщение'
      : lastMsg.kind === 'image'
        ? '🖼 Фотография'
        : lastMsg.kind === 'circle'
          ? '⭕️ Видео-кружочек'
          : lastMsg.kind === 'todo'
            ? '✅ Чек-лист'
            : lastMsg.kind === 'poll'
              ? '📊 Опрос'
              : lastMsg.kind === 'geo'
                ? '📍 Геопозиция'
                : lastMsg.body
    : 'Нет сообщений';

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors',
        active ? 'bg-elevated' : 'hover:bg-hover',
      )}
    >
      <Avatar user={peer} src={peer?.avatar} size="md" status={peer?.status} showStatus />

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          {chat.pinned && <Pin size={11} className="shrink-0 text-muted" />}
          <span className={cn('truncate text-sm', chat.unread || chat.mentionCount ? 'font-bold text-main' : 'font-medium text-secondary')}>
            {chat.title}
          </span>
        </span>

        <span className="mt-0.5 flex items-center gap-1.5">
          {chat.typing ? (
            <span className="truncate text-xs font-medium text-accent">печатает…</span>
          ) : (
            <span className={cn('truncate text-xs', chat.unread ? 'text-secondary' : 'text-muted')}>{preview}</span>
          )}
          <span className="ml-auto shrink-0 text-[10px] text-muted">{formatRelative(chat.lastMessageTs)}</span>
        </span>
      </span>

      {(chat.unread > 0 || chat.mentionCount > 0) && (
        <span
          className={cn(
            'shrink-0 rounded-full px-1.5 text-center text-[10px] font-bold leading-[16px]',
            chat.mentionCount ? 'bg-danger text-white' : 'bg-accent text-accent-fg',
          )}
        >
          {formatUnread(chat.unread || chat.mentionCount)}
        </span>
      )}
    </button>
  );
}