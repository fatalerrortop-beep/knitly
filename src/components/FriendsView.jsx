/**
 * FriendsView — друзья: поиск, вкладки, запросы в друзья,
 * блокировки, онлайн-полоса Active Now.
 */
import { useMemo, useState } from 'react';
import { UserPlus, Users, Search, ShieldBan, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils.js';
import { Tabs, Avatar, EmptyState } from './ui/Primitives.jsx';
import { USERS, STATUS_META } from '../mock/mockData.js';
import { FRIENDS, PENDING_NAMES } from '../mock/socialData.js';

const TABS = [
  { id: 'all', label: 'Все друзья', count: FRIENDS.filter((f) => !f.requestSent && !f.blocked).length },
  { id: 'online', label: 'Сейчас в сети' },
  { id: 'requests', label: 'Запросы', count: FRIENDS.filter((f) => f.requestSent === 'incoming').length },
  { id: 'blocked', label: 'Чёрный список' },
];

export default function FriendsView({ onNotify }) {
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [list, setList] = useState(FRIENDS);

  const resolve = (uid) => USERS[uid] || (PENDING_NAMES[uid] ? { ...PENDING_NAMES[uid], uid, status: 'offline' } : null);

  const filtered = useMemo(() => {
    return list
      .map((f) => ({ ...f, user: resolve(f.uid) }))
      .filter((f) => f.user)
      .filter((f) => {
        if (query && !f.user.displayName.toLowerCase().includes(query.toLowerCase())) return false;
        if (tab === 'online') return f.user.status === 'online' && !f.blocked;
        if (tab === 'blocked') return f.blocked;
        if (tab === 'requests') return f.requestSent === 'incoming';
        return !f.requestSent && !f.blocked;
      });
  }, [list, tab, query]);

  const act = (uid, action) => {
    setList((prev) =>
      prev.map((f) => {
        if (f.uid !== uid) return f;
        if (action === 'accept') return { ...f, requestSent: false };
        if (action === 'decline') return { ...f, requestSent: null };
        if (action === 'add') return { ...f, requestSent: 'outgoing' };
        if (action === 'block') return { ...f, blocked: true, requestSent: null };
        if (action === 'unblock') return { ...f, blocked: false };
        return f;
      }),
    );
    onNotify?.({ type: 'success', text: LABELS[action] || 'Готово' });
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-stage">
      <header className="sticky top-0 z-10 shrink-0 border-b border-line bg-sidebar/80 px-4 py-2.5 backdrop-blur-sm">
        <h1 className="mb-2 flex items-center gap-2 text-sm font-bold text-main">
          <Users size={15} className="text-accent" />
          Друзья
        </h1>

        <div className="relative mb-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="field pl-8"
            placeholder="Найти по имени или @handle…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </header>

      <div className="mx-auto w-full max-w-stage px-4 py-4">
        {filtered.length ? (
          <div className="space-y-2">
            {filtered.map((f) => (
              <div key={f.uid} className="surface flex items-center gap-3 p-3">
                <Avatar user={f.user} size="lg" status={f.user.status} showStatus />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-main">
                    {f.user.displayName}
                    {f.blocked && <span className="ml-2 text-[10px] font-semibold text-danger">в чёрном списке</span>}
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    @{f.user.handle}{f.user.tag || ''} ·{' '}
                    {f.user.activityText || STATUS_META[f.user.status]?.label || 'Не в сети'}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {f.requestSent === 'incoming' && (
                    <>
                      <button type="button" className="btn btn-solid btn-xs" onClick={() => act(f.uid, 'accept')}>Принять</button>
                      <button type="button" className="btn btn-ghost btn-xs" onClick={() => act(f.uid, 'decline')}>Отклонить</button>
                    </>
                  )}

                  {f.requestSent === 'outgoing' && (
                    <span className="chip cursor-default">Запрос отправлен</span>
                  )}

                  {f.blocked ? (
                    <button type="button" className="btn btn-subtle btn-xs" onClick={() => act(f.uid, 'unblock')}>Разблокировать</button>
                  ) : (
                    !f.requestSent && (
                      <>
                        <button type="button" className="icon-btn icon-btn-sm" aria-label="Написать" onClick={() => onNotify?.({ type: 'info', text: 'Открыт чат' })}>
                          <MessageSquare size={14} />
                        </button>
                        <button type="button" className="icon-btn icon-btn-sm" aria-label="Добавить в друзья" onClick={() => act(f.uid, 'add')}>
                          <UserPlus size={14} />
                        </button>
                        <button type="button" className="icon-btn icon-btn-sm text-danger" aria-label="Заблокировать" onClick={() => act(f.uid, 'block')}>
                          <ShieldBan size={14} />
                        </button>
                      </>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Users} title="Никого не найдено" hint="Попробуй другой фильтр или добавь друга по @handle." />
        )}
      </div>
    </section>
  );
}

const LABELS = {
  accept: 'Запрос принят',
  decline: 'Запрос отклонён',
  add: 'Запрос отправлен',
  block: 'Пользователь заблокирован',
  unblock: 'Пользователь разблокирован',
};
