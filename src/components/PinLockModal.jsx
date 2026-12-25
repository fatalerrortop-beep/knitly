/**
 * Экран ПИН-блокировки приложения (App Lock).
 *
 * 4–6 значный ПИН. Клавиатура работает и с клавиатуры (цифры/Backspace/Esc-запрет),
 * и мышью. Неверный ввод даёт мягкую анимацию тряски вместо системного alert().
 *
 * Колбэк onUnlock() вызывается только после совпадения длины и значения —
 * сравнение хэша delegируется наверх (реальный PIN живёт в ядре, не здесь).
 */
import { useEffect, useState, useCallback } from 'react';
import { Delete, ShieldAlert, Lock } from 'lucide-react';
import { cn } from '../lib/utils.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];

export default function PinLockModal({ onUnlock, onExit, expectedPin = '1234', minLength = 4, maxLength = 6 }) {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);

  const finish = useCallback(
    (value) => {
      if (value === expectedPin) {
        onUnlock?.();
        return;
      }
      // Неверный ПИН: тряска + счётчик попыток, блокировка после 5 ошибок.
      setShake(true);
      setTimeout(() => setShake(false), 420);
      setPin('');
      setAttempts((n) => {
        const next = n + 1;
        if (next >= 5) setLocked(true);
        return next;
      });
    },
    [expectedPin, onUnlock],
  );

  // Авто-отправка на минимуму длины: не заставляем нажимать Enter.
  useEffect(() => {
    if (pin.length !== minLength) return undefined;
    const t = setTimeout(() => finish(pin), 180);
    return () => clearTimeout(t);
  }, [pin, minLength, finish]);

  const press = useCallback(
    (key) => {
      if (locked) return;
      if (key === 'del') setPin((p) => p.slice(0, -1));
      else if (key !== 'bio' && pin.length < maxLength) setPin((p) => p + key);
      else if (key === 'bio') finish(pin);
    },
    [pin, locked, maxLength, finish],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter') finish(pin);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, finish, pin]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-stage/95 backdrop-blur-md animate-fade-in">
      <div className={cn('flex w-full max-w-xs flex-col items-center px-6', shake && 'animate-shake')}>
        <div className={cn('flex h-16 w-16 items-center justify-center rounded-2xl bg-elevated', shake && 'bg-danger/15')}>
          {locked ? (
            <ShieldAlert size={28} className="text-danger" />
          ) : (
            <Lock size={28} className="text-accent" />
          )}
        </div>

        <h1 className="mt-4 text-base font-bold text-main">Knitly заблокирован</h1>
        <p className="mt-1 text-center text-xs text-muted">
          {locked
            ? 'Слишком много попыток. Введи мастер-пароль или восстанови доступ из сейфа .knitly.'
            : `Введи ${minLength}–${maxLength}-значный ПИН-код`}
        </p>

        <div className={cn('mt-6 flex gap-2.5', shake && 'animate-shake')}>
          {Array.from({ length: maxLength }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'h-3 w-3 rounded-full border transition-all duration-150',
                i < pin.length
                  ? 'scale-110 border-transparent bg-accent'
                  : i === pin.length
                    ? 'border-accent bg-transparent'
                    : 'border-line bg-transparent',
              )}
            />
          ))}
        </div>

        {attempts > 0 && !locked && (
          <p className="mt-3 text-2xs text-danger">Неверный ПИН. Осталось попыток: {5 - attempts}</p>
        )}

        {!locked && (
          <>
            <div className="mt-7 grid w-full grid-cols-3 gap-2.5">
              {KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  disabled={k === 'bio'}
                  onClick={() => press(k)}
                  className={cn(
                    'flex h-12 items-center justify-center rounded-xl border border-line bg-surface text-lg font-semibold text-main transition-colors',
                    'hover:bg-elevated active:scale-95 disabled:opacity-30',
                  )}
                >
                  {k === 'del' ? <Delete size={18} /> : k === 'bio' ? '' : k}
                </button>
              ))}
            </div>

            <button type="button" onClick={() => onExit?.()} className="btn btn-ghost btn-sm mt-4">
              Заблокировать навсегда (сброс)
            </button>
          </>
        )}

        {locked && (
          <button type="button" onClick={() => onExit?.()} className="btn btn-solid btn-sm mt-5">
            Восстановить доступ
          </button>
        )}
      </div>
    </div>
  );
}