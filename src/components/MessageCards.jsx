/**
 * Карточки сложных типов сообщений: голосовое, видео-кружочек,
 * чек-лист, гео-пинг, опрос, файл.
 *
 * Держу их отдельно от MessageBubble, чтобы основной компонент
 * читался целиком и не разрастался на 600 строк.
 */
import { useEffect, useRef, useState } from 'react';
import { Play, Pause, CheckSquare, Square, MapPin, FileText, Timer } from 'lucide-react';
import { cn, formatDuration } from '../lib/utils.js';

/* ------------------------------------------------------------------ */
/* Голосовое сообщение: плеер с 28-полосной волной и скоростью         */
/* ------------------------------------------------------------------ */
const SPEEDS = [1, 1.5, 2];

export function VoiceNote({ message, own }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);
  const timer = useRef(null);

  const wave = message.wave?.length === 28 ? message.wave : Array.from({ length: 28 }, (_, i) => 22 + ((i * 17) % 74));
  const total = message.dur || 12;

  useEffect(() => () => clearInterval(timer.current), []);

  const toggle = () => {
    if (playing) {
      clearInterval(timer.current);
      setPlaying(false);
      return;
    }
    setPlaying(true);
    const step = 100 / (total * 10);
    timer.current = setInterval(() => {
      setProgress((p) => {
        const next = p + step * SPEEDS[speedIdx];
        if (next >= 100) {
          clearInterval(timer.current);
          setPlaying(false);
          return 0;
        }
        return next;
      });
    }, 100);
  };

  const seek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setProgress(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
  };

  return (
    <div className="flex min-w-[220px] items-center gap-2.5 py-0.5">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Пауза' : 'Воспроизвести голосовое'}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors',
          own ? 'bg-white/25 hover:bg-white/35' : 'bg-accent text-accent-fg hover:brightness-110',
        )}
      >
        {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <div
          className="flex h-6 cursor-pointer items-center gap-[2px]"
          onClick={seek}
          role="slider"
          aria-label="Позиция воспроизведения"
          aria-valuenow={Math.round(progress)}
          tabIndex={0}
        >
          {wave.map((h, i) => {
            const played = (i / wave.length) * 100 <= progress;
            return (
              <span
                key={i}
                className={cn(
                  'flex-1 rounded-sm transition-colors',
                  own ? (played ? 'bg-white' : 'bg-white/35') : played ? 'bg-accent' : 'bg-muted/40',
                )}
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>

        <div className="mt-1 flex items-center justify-between">
          <span className={cn('tabular text-[11px]', own ? 'text-white/75' : 'text-muted')}>
            {formatDuration((progress / 100) * total)} / {formatDuration(total)}
          </span>

          <button
            type="button"
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            className={cn(
              'rounded px-1.5 text-[10px] font-bold transition-colors',
              own ? 'text-white/80 hover:bg-white/20' : 'text-muted hover:bg-hover',
            )}
            aria-label="Скорость воспроизведения"
          >
            {SPEEDS[speedIdx]}x
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Видео-кружочек (Round Video Note)                                   */
/* ------------------------------------------------------------------ */
export function RoundVideo({ message, own, onOpen }) {
  const [playing, setPlaying] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        setPlaying((v) => !v);
        onOpen?.(message);
      }}
      aria-label="Воспроизвести видео-кружочек"
      className="group relative aspect-square w-[168px] shrink-0 overflow-hidden rounded-full border-2 transition-colors"
      style={{ borderColor: own ? 'rgba(255,255,255,.35)' : 'var(--color-line)', background: 'var(--color-rail)' }}
    >
      {/* Плейсхолдер вместо реального <video>: ядро отдаёт blob, который
          следующий разработчик подставит в src. */}
      <span className="absolute inset-0 flex items-center justify-center bg-elevated">
        <span
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-full transition-opacity',
            own ? 'bg-white/25 text-white' : 'bg-accent text-accent-fg',
            playing ? 'opacity-0' : 'opacity-100 group-hover:opacity-100',
          )}
        >
          <Play size={18} className="ml-0.5" />
        </span>
      </span>

      <span
        className={cn(
          'absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full px-1.5 text-[10px] font-bold tabular',
          own ? 'bg-black/45 text-white' : 'bg-rail/85 text-secondary',
        )}
      >
        {formatDuration(message.dur || 9)}
      </span>

      {message.spoiler && <span className="spoiler-text absolute inset-0" aria-hidden="true" />}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Интерактивный чек-лист (To-Do Card)                                 */
/* ------------------------------------------------------------------ */
export function TodoCard({ message, onToggleItem, own }) {
  const todo = message.todo || { title: 'Список', items: [] };
  const done = todo.items.filter((i) => i.done).length;
  const pct = todo.items.length ? Math.round((done / todo.items.length) * 100) : 0;

  return (
    <div className={cn('min-w-[230px] max-w-[300px] py-0.5')}>
      <div className="mb-2 flex items-start gap-2">
        <CheckSquare size={15} className={own ? 'mt-0.5 text-white/80' : 'mt-0.5 text-accent'} />
        <p className={cn('text-sm font-bold', own ? 'text-white' : 'text-main')}>{todo.title}</p>
      </div>

      <ul className="space-y-0.5">
        {todo.items.map((item, idx) => (
          <li key={idx}>
            <button
              type="button"
              onClick={() => onToggleItem?.(message.id, idx)}
              className="flex w-full items-center gap-2 rounded-md px-1 py-[3px] text-left transition-colors hover:bg-black/10"
            >
              {item.done ? (
                <CheckSquare size={14} className={own ? 'shrink-0 text-white' : 'shrink-0 text-success'} />
              ) : (
                <Square size={14} className={own ? 'shrink-0 text-white/60' : 'shrink-0 text-muted'} />
              )}
              <span
                className={cn(
                  'truncate text-xs',
                  item.done ? 'line-through opacity-55' : own ? 'text-white/90' : 'text-secondary',
                )}
              >
                {item.text}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-2.5">
        <div className={cn('h-1 overflow-hidden rounded-full', own ? 'bg-white/25' : 'bg-hover')}>
          <div
            className={cn('h-full rounded-full transition-all duration-300', own ? 'bg-white' : 'bg-accent')}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className={cn('mt-1 text-[10px] font-medium', own ? 'text-white/70' : 'text-muted')}>
          {done} из {todo.items.length} · {pct}%
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Геопозиция (Geo-Ping)                                               */
export function GeoPing({ message, own, onOpenMap }) {
  const geo = message.geo || {};

  return (
    <button
      type="button"
      onClick={() => onOpenMap?.(geo)}
      className="min-w-[240px] overflow-hidden rounded-lg border text-left transition-colors"
      style={{ borderColor: own ? 'rgba(255,255,255,.25)' : 'var(--color-line)' }}
    >
      {/* Стилизованная «карта» — офлайн-плейсхолдер вместо тайлов OSM */}
      <span className="relative flex h-24 items-center justify-center" style={{ background: 'var(--color-rail)' }}>
        <span className="absolute inset-0 opacity-30" aria-hidden="true">
          <svg width="100%" height="100%">
            <defs>
              <pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse">
                <path d="M22 0H0v22" fill="none" stroke="currentColor" strokeWidth="1" style={{ color: 'var(--color-text-muted)' }} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </span>

        <span className="relative flex flex-col items-center">
          <MapPin size={26} className="text-danger drop-shadow" />
          <span className={cn('mt-1 text-[10px] font-semibold tabular', own ? 'text-white/80' : 'text-muted')}>
            {geo.lat?.toFixed(4)}, {geo.lng?.toFixed(4)}
          </span>
        </span>
      </span>

      <span className="block px-2.5 py-1.5">
        <span className={cn('block truncate text-xs font-semibold', own ? 'text-white' : 'text-main')}>
          {geo.label || message.body}
        </span>
        <span className={cn('block text-[10px]', own ? 'text-white/70' : 'text-muted')}>Нажми, чтобы открыть карту</span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Опрос с живыми процентами                                           */
/* ------------------------------------------------------------------ */
export function PollCard({ message, own, onVote }) {
  const poll = message.poll || {};
  const options = poll.options || [];
  const totalVotes = options.reduce((s, o) => s + o.votes, 0);
  const hasVoted = Boolean(poll.votedOptionId);

  return (
    <div className="min-w-[250px] max-w-[320px] py-0.5">
      <p className={cn('mb-2.5 text-sm font-bold', own ? 'text-white' : 'text-main')}>{poll.question}</p>

      <div className="space-y-1.5">
        {options.map((o) => {
          const pct = totalVotes ? Math.round((o.votes / totalVotes) * 100) : 0;
          const voted = poll.votedOptionId === o.id;

          return (
            <button
              key={o.id}
              type="button"
              disabled={hasVoted}
              onClick={() => onVote?.(message.id, o.id)}
              className={cn(
                'relative block w-full overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-colors',
                own ? 'border-white/25' : 'border-line',
                !hasVoted && 'cursor-pointer hover:bg-black/10',
                voted && (own ? 'border-white' : 'border-accent'),
              )}
            >
              {/* Заполнение варианта пропорционально голосам */}
              <span
                className={cn('absolute inset-y-0 left-0 transition-all duration-500', own ? 'bg-white/20' : 'bg-accent/15')}
                style={{ width: hasVoted ? `${pct}%` : '0%' }}
                aria-hidden="true"
              />

              <span className="relative flex items-center gap-2">
                <span className={cn('flex-1 truncate text-xs font-medium', own ? 'text-white' : 'text-secondary')}>
                  {o.text}
                </span>

                {hasVoted && (
                  <span className={cn('shrink-0 text-xs font-bold tabular', own ? 'text-white' : 'text-accent')}>
                    {pct}%
                  </span>
                )}
                {voted && <span className="shrink-0 text-2xs">✓</span>}
              </span>
            </button>
          );
        })}
      </div>

      <p className={cn('mt-2 flex items-center gap-1 text-[10px]', own ? 'text-white/70' : 'text-muted')}>
        <Timer size={10} />
        {totalVotes} голосов · {hasVoted ? 'спасибо за участие' : 'выбери один вариант'}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Файл                                                                */
/* ------------------------------------------------------------------ */
export function FileCard({ message, own }) {
  return (
    <div className={cn('flex min-w-[220px] items-center gap-2.5 py-0.5')}>
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          own ? 'bg-white/25 text-white' : 'bg-accent-soft text-accent',
        )}
      >
        <FileText size={16} />
      </span>

      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-xs font-semibold', own ? 'text-white' : 'text-main')}>
          {message.body}
        </span>
        <span className={cn('block text-[10px]', own ? 'text-white/70' : 'text-muted')}>
          {message.fileSize || '—'}
        </span>
      </span>
    </div>
  );
}