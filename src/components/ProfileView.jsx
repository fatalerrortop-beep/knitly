/**
 * ProfileView — своя страница: обложка, статус, моод-текст,
 * вкладки (о себе / друзья / фото / клипы / закладки / вишлист),
 * настройки темы и экспорта сейфа.
 *
 * Все аватары и обложки — офлайн SVG из мок-слоя.
 */
import { useState } from 'react';
import {
  Camera, Pencil, Link2, Gift, Check, Crown, Download, ShieldCheck, Palette,
} from 'lucide-react';
import { cn, formatRelative } from '../lib/utils.js';
import { Tabs, Avatar, EmptyState } from './ui/Primitives.jsx';
import { CURRENT_USER, USERS } from '../mock/mockData.js';
import { WISHLIST, POSTS } from '../mock/socialData.js';
import { THEMES } from '../lib/theme.js';

const TABS = [
  { id: 'about', label: 'О себе' },
  { id: 'friends', label: 'Друзья', count: 148 },
  { id: 'photos', label: 'Фото' },
  { id: 'clips', label: 'Клипы' },
  { id: 'bookmarks', label: 'Закладки' },
  { id: 'wishlist', label: 'Вишлист' },
];

export default function ProfileView({ theme, onThemeChange, onNotify }) {
  const [tab, setTab] = useState('about');
  const [status, setStatus] = useState(CURRENT_USER.statusText);
  const [mood, setMood] = useState(CURRENT_USER.mood);
  const [editing, setEditing] = useState(false);

  const savedPosts = POSTS.filter((p) => p.saved);
  const currentTheme = THEMES.find((t) => t.id === theme.themeId);

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-stage">
      {/* ------------------------- Обложка ------------------------- */}
      <div className="relative h-36 shrink-0 sm:h-44">
        <img src={CURRENT_USER.cover} alt="Обложка" className="h-full w-full object-cover" />

        <button
          type="button"
          className="icon-btn absolute right-3 top-3 bg-black/40 text-white hover:bg-black/60"
          aria-label="Сменить обложку"
          onClick={() => onNotify?.({ type: 'info', text: 'Загрузка новой обложки' })}
        >
          <Camera size={15} />
        </button>
      </div>

      {/* ------------------------- Шапка --------------------------- */}
      <div className="relative mx-auto w-full max-w-stage px-4">
        <div className="-mt-10 flex items-end gap-3">
          <span className="rounded-full border-4 border-stage">
            <Avatar size="lg" src={`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#5865f2"/><text x="40" y="54" fill="#fff" font-size="34" font-family="sans-serif" text-anchor="middle" font-weight="bold">Z</text></svg>')}`} />
          </span>

          <button
            type="button"
            className="btn btn-subtle btn-sm mb-1"
            onClick={() => setEditing((v) => !v)}
          >
            <Pencil size={13} />
            Редактировать
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm mb-1"
            onClick={() => onNotify?.({ type: 'success', text: 'Ссылка на профиль скопирована' })}
          >
            <Link2 size={13} />
            Поделиться
          </button>
        </div>

        <header className="mt-2.5">
          <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-main">
            {CURRENT_USER.displayName}
            <span className="text-xs font-medium text-muted">@{CURRENT_USER.handle}{CURRENT_USER.tag}</span>
            {!CURRENT_USER.isPro && (
              <span className="flex items-center gap-1 rounded-full border border-line bg-elevated px-2 py-0.5 text-[10px] font-bold text-warning">
                <Crown size={10} />
                Free
              </span>
            )}
          </h1>

          <p className="mt-1 max-w-xl text-sm leading-relaxed text-secondary">{CURRENT_USER.bio}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
            <span>{CURRENT_USER.friendsCount} друзей</span>
            <span>{CURRENT_USER.postsCount} постов</span>
            <span>с {new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(new Date(CURRENT_USER.joinedAt))}</span>
          </div>
        </header>

        {/* ---------------------- Инлайн-редактор --------------------- */}
        {editing && (
          <div className="mt-3 space-y-2.5 rounded-xl2 border border-line bg-surface p-3.5 animate-fade-up">
            <div>
              <label className="label">Статус</label>
              <input className="field" value={status} onChange={(e) => setStatus(e.target.value)} maxLength={48} />
            </div>
            <div>
              <label className="label">Настроение</label>
              <input className="field" value={mood} onChange={(e) => setMood(e.target.value)} maxLength={64} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Отмена</button>
              <button
                type="button"
                className="btn btn-solid btn-sm"
                onClick={() => {
                  setEditing(false);
                  onNotify?.({ type: 'success', text: 'Профиль обновлён' });
                }}
              >
                <Check size={14} />
                Сохранить
              </button>
            </div>
          </div>
        )}

        <Tabs tabs={TABS} active={tab} onChange={setTab} className="mt-4 border-b border-line pb-2" />

        {/* ------------------------ Вкладки --------------------------- */}
        <div className="py-4">
          {tab === 'about' && (
            <div className="space-y-3">
              <Card title="Статус и настроение">
                <p className="text-sm text-secondary">{status}</p>
                <p className="mt-1 text-sm text-muted">{mood}</p>
              </Card>

              <Card title="Тема интерфейса">
                <div className="flex flex-wrap items-center gap-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onThemeChange?.({ themeId: t.id })}
                      className={cn('chip', theme.themeId === t.id && 'chip-active')}
                    >
                      {t.tier === 'pro' && <Crown size={10} />}
                      {t.name}
                    </button>
                  ))}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                  <Palette size={12} />
                  {currentTheme?.desc}
                </p>
              </Card>

              <Card title="Приватность и данные">
                <p className="flex items-start gap-2 text-xs leading-relaxed text-secondary">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-success" />
                  Сейф .knitly хранится локально и не покидает устройство. Экспорт — только по твоему явному действию.
                </p>
                <button
                  type="button"
                  className="btn btn-subtle btn-sm mt-2.5"
                  onClick={() => onNotify?.({ type: 'success', text: 'Сейф экспортирован' })}
                >
                  <Download size={14} />
                  Экспортировать .knitly
                </button>
              </Card>
            </div>
          )}

          {tab === 'friends' && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {Object.values(USERS)
                .filter((u) => u.uid !== 'u_self' && !u.uid.startsWith('bot_'))
                .map((u) => (
                  <div key={u.uid} className="surface flex items-center gap-2.5 p-2.5">
                    <Avatar user={u} size="md" status={u.status} showStatus />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-main">{u.displayName}</p>
                      <p className="truncate text-[10px] text-muted">{u.activityText || 'Не в сети'}</p>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {tab === 'photos' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <img
                  key={i}
                  src={`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(${210 + i * 26},60%,42%)"/><text x="150" y="165" fill="#fff" font-size="40" font-family="sans-serif" text-anchor="middle">${i + 1}</text></svg>`)}`}
                  alt={`Фото ${i + 1}`}
                  className="aspect-square w-full rounded-lg object-cover transition-transform hover:scale-[1.02]"
                />
              ))}
            </div>
          )}

          {tab === 'clips' && (
            <EmptyState
              icon={Camera}
              title="Клипов пока нет"
              hint="Записанные клипы появятся здесь после первой публикации."
            />
          )}

          {tab === 'bookmarks' && (
            savedPosts.length ? (
              <div className="space-y-2.5">
                {savedPosts.map((p) => (
                  <div key={p.id} className="surface p-3">
                    <p className="text-xs font-bold text-main">{p.authorName}</p>
                    <p className="mt-1 text-xs text-secondary">{p.text}</p>
                    <p className="mt-1 text-[10px] text-muted">{formatRelative(p.time)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Check} title="Закладок пусто" hint="Сохраняй посты из ленты, чтобы вернуться к ним позже." />
            )
          )}

          {tab === 'wishlist' && (
            <div className="space-y-2">
              {WISHLIST.map((w) => (
                <div key={w.id} className="surface flex items-start gap-3 p-3">
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', w.reserved ? 'bg-success/15 text-success' : 'bg-accent-soft text-accent')}>
                    <Gift size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-main">{w.title}</p>
                    <p className="text-xs text-muted">{w.note}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-bold text-secondary">{w.price}</p>
                    {w.reserved && <p className="text-[10px] font-semibold text-success">Забронировано</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Card({ title, children }) {
  return (
    <div className="surface p-3.5">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </div>
  );
}