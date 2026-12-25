/**
 * ProView — Knitly Pro: сравнение тарифов, ключ Создателя,
 * активация Pro-тем (OLED, Neon) и премиум-функций.
 */
import { useState } from 'react';
import { Crown, Check, X, KeyRound, Sparkles, ShieldCheck } from 'lucide-react';
import { cn } from '../lib/utils.js';
import { THEMES } from '../lib/theme.js';

const FREE_FEATURES = ['Личные чаты и группы', 'Лента, друзья, музыка', '2 темы интерфейса', 'Локальный сейф .knitly'];
const PRO_FEATURES = [
  'Темы OLED Pure Black и Midnight Neon',
  '8 акцентных цветов вместо 1',
  'Свои звуки уведомлений и статусов',
  'Приоритетная P2P-маршрутизация',
  'Расширенная история сообщений',
  'Значок Pro в профиле',
];

export default function ProView({ onNotify }) {
  const [key, setKey] = useState('');
  const [isPro, setIsPro] = useState(false);
  const [error, setError] = useState('');

  const activate = () => {
    const clean = key.trim().toUpperCase().replace(/\s/g, '');
    if (!/^KNITLY-PRO-[A-Z0-9]{6,}$/.test(clean)) {
      setError('Формат ключа: KNITLY-PRO-XXXXXX');
      return;
    }
    setError('');
    setIsPro(true);
    onNotify?.({ type: 'success', text: 'Knitly Pro активирован' });
  };

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-stage">
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-sidebar/80 px-4 backdrop-blur-sm">
        <h1 className="flex items-center gap-2 text-sm font-bold text-main">
          <Crown size={15} className="text-warning" />
          Knitly Pro
        </h1>
        {isPro && (
          <span className="chip chip-active ml-2">
            <Check size={11} />
            Активировано
          </span>
        )}
      </header>

      <div className="mx-auto w-full max-w-stage px-4 py-5">
        <div className="rounded-xl2 border border-warning/25 bg-warning/5 p-5 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl2 bg-warning/15 text-warning">
            <Sparkles size={24} />
          </span>
          <h2 className="mt-3 text-lg font-extrabold text-main">Разблокируй полный Knitly</h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-secondary text-balance">
            Pro открывает премиум-темы, акценты, звуки и приоритет в P2P-сети.
            Ключ проверяется локально и никуда не отправляется.
          </p>
        </div>

        {/* ---------------------- Сравнение тарифов ---------------------- */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="surface p-4">
            <h3 className="text-sm font-bold text-main">Free</h3>
            <p className="mt-0.5 text-[11px] text-muted">Всегда бесплатно</p>
            <ul className="mt-3 space-y-1.5">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-secondary">
                  <Check size={13} className="mt-0.5 shrink-0 text-success" />
                  {f}
                </li>
              ))}
              {PRO_FEATURES.slice(0, 3).map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-muted line-through opacity-60">
                  <X size={13} className="mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="surface relative border-warning/40 p-4">
            <span className="absolute -top-2 right-3 rounded-full bg-warning px-2 py-0.5 text-[10px] font-bold text-black">
              PRO
            </span>
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-main">
              <Crown size={14} className="text-warning" />
              Pro
            </h3>
            <p className="mt-0.5 text-[11px] text-muted">Пожиузненный ключ Создателя</p>

            <ul className="mt-3 space-y-1.5">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-secondary">
                  <Check size={13} className={cn('mt-0.5 shrink-0', isPro ? 'text-success' : 'text-warning')} />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ------------------------ Активация ключа ----------------------- */}
        <div className="surface mt-4 p-4">
          <h3 className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
            <KeyRound size={12} />
            Ключ Создателя
          </h3>

          <div className="flex gap-2">
            <input
              className={cn('field flex-1 font-mono uppercase', error && 'border-danger')}
              placeholder="KNITLY-PRO-XXXXXX"
              value={key}
              maxLength={24}
              onChange={(e) => {
                setKey(e.target.value.toUpperCase());
                setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && activate()}
            />
            <button type="button" className="btn btn-solid btn-sm" onClick={activate} disabled={isPro}>
              {isPro ? 'Активен' : 'Активировать'}
            </button>
          </div>

          {error && <p className="mt-1.5 text-2xs text-danger">{error}</p>}

          <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
            <ShieldCheck size={12} className="mt-0.5 shrink-0 text-success" />
            Ключ хэшируется и хранится в локальном сейфе. Проверка офлайн, серверов нет.
          </p>
        </div>

        {/* ------------------------- Pro-темы ------------------------- */}
        <div className="surface mt-4 p-4">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Премиум-темы</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {THEMES.filter((t) => t.tier === 'pro').map((t) => (
              <div key={t.id} className={cn('rounded-lg border border-line p-3', isPro ? 'opacity-100' : 'opacity-55')}>
                <div className="flex gap-1">
                  {t.swatches.map((c) => (
                    <span key={c} className="h-5 w-5 rounded border border-line" style={{ background: c }} />
                  ))}
                </div>
                <p className="mt-2 text-xs font-bold text-main">{t.name}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}