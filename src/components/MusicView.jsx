/**
 * MusicView — локальный плейер: плейлист, обложка,
 * эквалайзер 5 полос с пресетами, очередь треков, volume.
 *
 * Звук не проигрывается: реальный <audio> подключит ядро, когда отдаст
 * blob из local-vault. Здесь UI-логика плейера (последующий/пауза/перемотка).
 */
import { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Music2, ListMusic, Sliders } from 'lucide-react';
import { cn, formatDuration } from '../lib/utils.js';
import { TRACKS, EQ_BANDS, EQ_PRESETS } from '../mock/socialData.js';

export default function MusicView({ onNotify }) {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(72);
  const [tab, setTab] = useState('player');
  const [bands, setBands] = useState(EQ_BANDS.map((b) => b.value));

  const track = TRACKS[current];
  const timer = useRef(null);

  /* Псевдо-воспроизведение: продвигает прогресс, не трогая сеть. */
  useEffect(() => {
    if (!playing) return undefined;
    timer.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setCurrent((c) => (c + 1) % TRACKS.length);
          return 0;
        }
        return p + 100 / track.duration;
      });
    }, 1000);
    return () => clearInterval(timer.current);
  }, [playing, track.duration]);

  const next = () => {
    setCurrent((c) => (c + 1) % TRACKS.length);
    setProgress(0);
  };
  const prev = () => {
    setCurrent((c) => (c - 1 + TRACKS.length) % TRACKS.length);
    setProgress(0);
  };

  const applyPreset = (preset) => {
    setBands(preset.bands);
    onNotify?.({ type: 'success', text: `Пресет: ${preset.name}` });
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-stage">
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-sidebar/80 px-4 backdrop-blur-sm">
        <h1 className="flex items-center gap-2 text-sm font-bold text-main">
          <Music2 size={15} className="text-accent" />
          Музыка
        </h1>

        <div className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={() => setTab('player')}
            className={cn('btn btn-ghost btn-xs', tab === 'player' && 'bg-elevated text-main')}
          >
            <ListMusic size={13} />
            Плейлист
          </button>
          <button
            type="button"
            onClick={() => setTab('eq')}
            className={cn('btn btn-ghost btn-xs', tab === 'eq' && 'bg-elevated text-main')}
          >
            <Sliders size={13} />
            Эквалайзер
          </button>
        </div>
      </header>

      {tab === 'player' ? (
        <div className="mx-auto w-full max-w-stage px-4 py-4">
          {/* ---------------------- Сейчас играет ---------------------- */}
          <div className="surface flex flex-col items-center gap-4 p-5 sm:flex-row">
            <div
              className={cn(
                'flex h-32 w-32 shrink-0 items-center justify-center rounded-xl2 bg-accent-soft text-accent',
                playing && 'animate-spin-slow',
              )}
            >
              <Music2 size={40} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Сейчас играет</p>
              <h2 className="mt-0.5 truncate text-lg font-extrabold text-main">{track.title}</h2>
              <p className="truncate text-sm text-secondary">{track.artist} · {track.album}</p>

              <div
                className="mt-3 h-1.5 cursor-pointer overflow-hidden rounded-full bg-hover"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setProgress(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
                }}
                role="slider"
                aria-label="Позиция трека"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
                tabIndex={0}
              >
                <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>

              <div className="mt-1 flex justify-between text-[10px] tabular text-muted">
                <span>{formatDuration((progress / 100) * track.duration)}</span>
                <span>{formatDuration(track.duration)}</span>
              </div>

              <div className="mt-3 flex items-center justify-center gap-2">
                <button type="button" className="icon-btn" onClick={prev} aria-label="Предыдущий трек">
                  <SkipBack size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => setPlaying((v) => !v)}
                  className="btn btn-solid h-11 w-11 !p-0 rounded-full"
                  aria-label={playing ? 'Пауза' : 'Воспроизвести'}
                >
                  {playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                </button>

                <button type="button" className="icon-btn" onClick={next} aria-label="Следующий трек">
                  <SkipForward size={17} />
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <Volume2 size={15} className="shrink-0 text-muted" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="flex-1 accent-[var(--color-accent)]"
                  aria-label="Громкость"
                />
                <span className="w-8 shrink-0 text-right text-[10px] tabular text-muted">{volume}%</span>
              </div>
            </div>
          </div>

          {/* ------------------------- Плейлист ------------------------- */}
          <div className="mt-4">
            <p className="mb-2 text-2xs font-bold uppercase tracking-wide text-muted">
              Треки · {TRACKS.length} · локально
            </p>

            <div className="space-y-1">
              {TRACKS.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setCurrent(i);
                    setProgress(0);
                    setPlaying(true);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors',
                    i === current ? 'bg-elevated' : 'hover:bg-hover',
                  )}
                >
                  <span className="w-4 shrink-0 text-center text-[10px] tabular text-muted">{i + 1}</span>

                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-sm font-semibold', i === current ? 'text-accent' : 'text-main')}>
                      {t.title}
                    </span>
                    <span className="block truncate text-[11px] text-muted">{t.artist}</span>
                  </span>

                  <span className="shrink-0 text-[10px] text-muted">{t.size}</span>
                  <span className="shrink-0 text-[10px] tabular text-muted">{formatDuration(t.duration)}</span>

                  {i === current && playing && (
                    <span className="eq-bar ml-1 flex h-3 shrink-0 items-end gap-[2px]" aria-hidden="true">
                      {[0, 1, 2].map((k) => (
                        <span
                          key={k}
                          className="w-[2px] flex-1 bg-accent eq-bar"
                          style={{ animationDelay: `${k * 0.18}s`, height: '100%' }}
                        />
                      ))}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ------------------------- Эквалайзер ------------------------- */
        <div className="mx-auto w-full max-w-stage px-4 py-4">
          <div className="surface p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Пресеты</h3>
            <div className="flex flex-wrap gap-1.5">
              {EQ_PRESETS.map((p) => (
                <button key={p.id} type="button" className="chip" onClick={() => applyPreset(p)}>
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="surface mt-3 p-4">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-wide text-muted">
              5 полос · 60Hz — 14kHz
            </h3>

            <div className="flex items-end justify-between gap-3" style={{ height: '180px' }}>
              {EQ_BANDS.map((b, i) => (
                <div key={b.id} className="flex h-full flex-1 flex-col items-center gap-2">
                  <input
                    type="range"
                    min={-6}
                    max={6}
                    value={bands[i]}
                    onChange={(e) =>
                      setBands((prev) => prev.map((v, idx) => (idx === i ? Number(e.target.value) : v)))
                    }
                    className="w-full appearance-none"
                    style={{ writingMode: 'vertical-lr', direction: 'rtl', flex: 1 }}
                    aria-label={`Полоса ${b.label}`}
                  />

                  <div className="text-center">
                    <p className="text-[10px] font-bold tabular text-accent">
                      {bands[i] > 0 ? '+' : ''}
                      {bands[i]}
                    </p>
                    <p className="text-[10px] text-muted">{b.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}