/**
 * FeedView — лента (VK-подобная): истории, композер поста,
 * посты с медиа/опросом/аудио, лайки, комментарии, репосты.
 *
 * Все изображения офлайн (data-URI из мок-слоя) — никаких сетевых запросов.
 */
import { useState } from 'react';
import { Heart, MessageCircle, Repeat2, Bookmark, Send, MoreHorizontal, BarChart3, Music2, Plus } from 'lucide-react';
import { cn, formatRelative } from '../lib/utils.js';
import { Avatar, Modal } from './ui/Primitives.jsx';
import { POSTS, STORIES } from '../mock/socialData.js';

export default function FeedView({ onNotify }) {
  const [posts, setPosts] = useState(POSTS);
  const [stories, setStories] = useState(STORIES);
  const [composer, setComposer] = useState(false);
  const [openStory, setOpenStory] = useState(null);
  const [commentsFor, setCommentsFor] = useState(null);

  const toggleLike = (id) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const liked = p.likes.includes('u_self');
        return { ...p, likes: liked ? p.likes.filter((u) => u !== 'u_self') : [...p.likes, 'u_self'] };
      }),
    );
  };

  const toggleSave = (id) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, saved: !p.saved } : p)));
    onNotify?.({ type: 'success', text: 'Сохранено в закладки' });
  };

  const votePost = (postId, optionId) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId || !p.poll || p.poll.votedOptionId) return p;
        const options = p.poll.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o));
        return { ...p, poll: { ...p.poll, options, votedOptionId: optionId } };
      }),
    );
    onNotify?.({ type: 'success', text: 'Голос учтён' });
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-stage">
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-sidebar/80 px-4 backdrop-blur-sm">
        <h1 className="text-sm font-bold text-main">Лента</h1>
        <button type="button" className="btn btn-solid btn-xs ml-auto" onClick={() => setComposer(true)}>
          <Plus size={13} />
          Создать пост
        </button>
      </header>

      <div className="mx-auto w-full max-w-stage px-4 py-4">
        {/* ------------------------- Истории ------------------------- */}
        <div className="mb-4 flex gap-3 overflow-x-auto scroll-hide pb-1">
          <button
            type="button"
            onClick={() => setComposer(true)}
            className="flex w-16 shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-line text-muted">
              <Plus size={20} />
            </span>
            <span className="w-full truncate text-center text-[10px] text-muted">Твоя история</span>
          </button>

          {stories.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setStories((prev) => prev.map((x) => (x.id === s.id ? { ...x, seen: true } : x)));
                setOpenStory(s);
              }}
              className="flex w-16 shrink-0 flex-col items-center gap-1.5"
            >
              <span className={cn('rounded-full', s.seen ? 'story-ring-seen' : 'story-ring-unseen')}>
                <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-sidebar bg-elevated">
                  <img src={s.items[0].body} alt={s.authorName} className="h-full w-full rounded-full object-cover" />
                </span>
              </span>
              <span className={cn('w-full truncate text-center text-[10px]', s.seen ? 'text-muted' : 'font-semibold text-secondary')}>
                {s.authorName}
              </span>
            </button>
          ))}
        </div>

        {/* -------------------------- Посты -------------------------- */}
        <div className="space-y-3">
          {posts.map((p) => {
            const liked = p.likes.includes('u_self');
            const totalVotes = p.poll ? p.poll.options.reduce((s, o) => s + o.votes, 0) : 0;

            return (
              <article key={p.id} className="surface p-3.5">
                <header className="mb-2.5 flex items-center gap-2.5">
                  <Avatar size="md" src={`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#5865f2"/><text x="20" y="26" fill="#fff" font-size="16" font-family="sans-serif" text-anchor="middle">${p.authorName[0]}</text></svg>`)}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-main">{p.authorName}</p>
                    <p className="text-[11px] text-muted">{formatRelative(p.time)}</p>
                  </div>
                  <button type="button" className="icon-btn icon-btn-sm" aria-label="Ещё" onClick={() => onNotify?.({ type: 'info', text: 'Меню поста' })}>
                    <MoreHorizontal size={15} />
                  </button>
                </header>

                <p className="whitespace-pre-wrap text-sm leading-relaxed text-secondary">{p.text}</p>

                {p.media?.length > 0 && (
                  <div className={cn('mt-2.5 grid gap-1.5 overflow-hidden rounded-lg', p.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
                    {p.media.map((src, i) => (
                      <img key={i} src={src} alt="Медиа поста" className="max-h-72 w-full rounded-lg object-cover" loading="lazy" />
                    ))}
                  </div>
                )}

                {p.audio && (
                  <div className="mt-2.5 flex items-center gap-2.5 rounded-lg border border-line bg-elevated px-3 py-2">
                    <Music2 size={16} className="shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-main">{p.audio.title}</span>
                      <span className="block text-[10px] text-muted">{Math.floor(p.audio.duration / 60)}:{String(p.audio.duration % 60).padStart(2, '0')}</span>
                    </span>
                  </div>
                )}

                {p.poll && (
                  <div className="mt-2.5 space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-main">
                      <BarChart3 size={13} className="text-accent" />
                      {p.poll.question}
                    </p>
                    {p.poll.options.map((o) => {
                      const pct = totalVotes ? Math.round((o.votes / totalVotes) * 100) : 0;
                      const voted = p.poll.votedOptionId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          disabled={Boolean(p.poll.votedOptionId)}
                          onClick={() => votePost(p.id, o.id)}
                          className={cn(
                            'relative block w-full overflow-hidden rounded-lg border border-line px-2.5 py-1.5 text-left',
                            !p.poll.votedOptionId && 'hover:bg-hover',
                            voted && 'border-accent',
                          )}
                        >
                          <span
                            className="absolute inset-y-0 left-0 bg-accent-soft transition-all duration-500"
                            style={{ width: p.poll.votedOptionId ? `${pct}%` : '0%' }}
                          />
                          <span className="relative flex items-center justify-between">
                            <span className="truncate text-xs font-medium text-secondary">{o.text}</span>
                            {p.poll.votedOptionId && <span className="text-xs font-bold tabular text-accent">{pct}%</span>}
                          </span>
                        </button>
                      );
                    })}
                    <p className="text-[10px] text-muted">{totalVotes} голосов</p>
                  </div>
                )}

                {/* --------------------- Действия --------------------- */}
                <footer className="mt-3 flex items-center gap-1 border-t border-line pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleLike(p.id)}
                    className={cn('btn btn-ghost btn-xs', liked && 'text-danger')}
                    aria-pressed={liked}
                  >
                    <Heart size={14} className={liked ? 'fill-current' : ''} />
                    {p.likes.length || ''}
                  </button>

                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => setCommentsFor(p)}>
                    <MessageCircle size={14} />
                    {p.comments.length || ''}
                  </button>

                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => onNotify?.({ type: 'success', text: 'Репост опубликован' })}>
                    <Repeat2 size={14} />
                    {p.shares || ''}
                  </button>

                  <button
                    type="button"
                    className={cn('btn btn-ghost btn-xs ml-auto', p.saved && 'text-accent')}
                    onClick={() => toggleSave(p.id)}
                    aria-pressed={p.saved}
                  >
                    <Bookmark size={14} className={p.saved ? 'fill-current' : ''} />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </div>

      {/* ---------------------- Просмотр истории ---------------------- */}
      <Modal open={Boolean(openStory)} onClose={() => setOpenStory(null)} size="sm" title={openStory?.authorName}>
        {openStory && (
          <div className="space-y-2">
            {openStory.items.map((it) => (
              <img key={it.id} src={it.body} alt="История" className="max-h-[60vh] w-full rounded-lg object-contain" />
            ))}
          </div>
        )}
      </Modal>

      {/* ------------------------- Комментарии ------------------------- */}
      <CommentModal post={commentsFor} onClose={() => setCommentsFor(null)} onNotify={onNotify} />

      {/* -------------------------- Композер -------------------------- */}
      <Modal open={composer} onClose={() => setComposer(false)} title="Новый пост" footer={null}>
        <textarea
          className="field min-h-28 resize-none"
          placeholder="Что происходит? Поддерживаются #хэштеги и @упоминания"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            className="btn btn-solid btn-sm"
            onClick={() => {
              setComposer(false);
              onNotify?.({ type: 'success', text: 'Пост опубликован' });
            }}
          >
            <Send size={14} />
            Опубликовать
          </button>
        </div>
      </Modal>
    </section>
  );
}

function CommentModal({ post, onClose, onNotify }) {
  const [draft, setDraft] = useState('');
  if (!post) return null;

  return (
    <Modal open onClose={onClose} title="Комментарии" subtitle={`${post.comments.length} записей`}>
      <div className="max-h-64 space-y-2 overflow-y-auto">
        {post.comments.map((c) => (
          <div key={c.id} className="rounded-lg bg-elevated px-3 py-2">
            <p className="text-xs font-bold text-main">{c.authorName}</p>
            <p className="mt-0.5 text-xs text-secondary">{c.text}</p>
            <p className="mt-1 text-[10px] text-muted">{formatRelative(c.time)}</p>
          </div>
        ))}
        {!post.comments.length && <p className="py-6 text-center text-xs text-muted">Пока нет комментариев</p>}
      </div>

      <div className="mt-3 flex gap-2">
        <input className="field flex-1" placeholder="Написать комментарий…" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button
          type="button"
          className="btn btn-solid btn-sm"
          onClick={() => {
            setDraft('');
            onNotify?.({ type: 'success', text: 'Комментарий добавлен' });
          }}
        >
          <Send size={14} />
        </button>
      </div>
    </Modal>
  );
}