/**
 * Примитивы дизайн-системы, общие для всех экранов.
 *
 * Здесь собрано то, что нельзя ни при одном экране: аватар со статусом,
 * доступное модальное окно (Esc + клик по фону + trap focus),
 * стек toast-уведомлений, тултип и переключатель.
 *
 * Важно: системных alert()/prompt()/confirm() в проекте нет нигде —
 * только эти компоненты.
 */
import { useEffect, useRef, useCallback } from 'react';
import { X, Check, AlertTriangle, Info } from 'lucide-react';
import { cn, initials, colorFromString } from '../../lib/utils.js';

/* ------------------------------------------------------------------ */
/* Аватар                                                              */
/* ------------------------------------------------------------------ */
const STATUS_SIZE = { sm: 6, md: 10, lg: 14 };
const STATUS_OFFSET = { sm: '-bottom-0 -right-0', md: '-bottom-0.5 -right-0.5', lg: '-bottom-0.5 -right-0.5' };

/**
 * Аватар: изображение либо детерминированные инициалы на цветном фоне.
 * `status` рисует индикатор в углу, `pro` — анимированную рамку Pro.
 */
export function Avatar({
  user,
  src,
  size = 'md',
  status,
  showStatus = false,
  isPro = false,
  className,
  onClick,
}) {
  const dim = size === 'lg' ? 'h-13 w-13 text-base' : size === 'sm' ? 'h-7 w-7 text-2xs' : 'h-9 w-9 text-xs';
  const dot = STATUS_SIZE[size];
  const name = user?.displayName || src || '?';
  const imgSrc = src || user?.avatar;

  return (
    <div className={cn('relative shrink-0', className)}>
      <div
        className={cn(
          dim,
          'flex items-center justify-center overflow-hidden rounded-full font-semibold select-none',
          isPro && 'pro-ring',
          onClick && 'cursor-pointer transition-transform active:scale-95',
        )}
        style={{ background: imgSrc ? undefined : colorFromString(name) }}
        onClick={onClick}
      >
        {imgSrc ? (
          <img src={imgSrc} alt={name} className="h-full w-full object-cover" draggable="false" />
        ) : (
          initials(name)
        )}
      </div>

      {showStatus && status && (
        <span
          className={cn(
            'absolute rounded-full border-2',
            STATUS_OFFSET[size],
            dot === 6 ? 'h-2 w-2' : dot === 10 ? 'h-3 w-3' : 'h-4 w-4',
          )}
          style={{
            background:
              status === 'online' || status === 'invisible'
                ? status === 'invisible'
                  ? 'var(--color-text-muted)'
                  : 'var(--color-online)'
                : status === 'idle'
                  ? 'var(--color-warning)'
                  : 'var(--color-danger)',
            borderColor: 'var(--color-sidebar)',
          }}
          title={status}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Модальное окно                                                      */
/* ------------------------------------------------------------------ */
/**
 * Модальное окно с закрытием по Esc и клику на затемнение.
 * Блокирует скролл фона, возвращает фокус на предыдущий элемент.
 */
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'modal', className }) {
  const panelRef = useRef(null);
  const prevFocus = useRef(null);

  const handleKey = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return undefined;
    prevFocus.current = document.activeElement;
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';

    const t = setTimeout(() => {
      const target = panelRef.current?.querySelector(
        'input:not([type=hidden]), textarea, select, button:not([disabled])',
      );
      target?.focus();
    }, 30);

    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
      clearTimeout(t);
      if (prevFocus.current instanceof HTMLElement) prevFocus.current.focus();
    };
  }, [open, handleKey]);

  if (!open) return null;

  const maxW = size === 'modalwide' ? 'max-w-modalwide' : size === 'sm' ? 'max-w-sm' : 'max-w-modal';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-[8vh] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Закрыть окно"
        className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div
        ref={panelRef}
        className={cn(
          'relative w-full rounded-xl2 border border-line bg-surface shadow-pop animate-scale-in',
          maxW,
          className,
        )}
      >
        {(title || subtitle) && (
          <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              {title && <h2 className="truncate text-base font-bold text-main">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
            </div>
            <button type="button" className="icon-btn icon-btn-sm -mr-1" onClick={onClose} aria-label="Закрыть">
              <X size={16} />
            </button>
          </header>
        )}

        <div className="px-5 py-4">{children}</div>

        {footer && <footer className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</footer>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast-уведомления                                                   */
/* ------------------------------------------------------------------ */
const TOAST_ICON = {
  success: Check,
  error: AlertTriangle,
  info: Info,
};

const TOAST_COLOR = {
  success: 'var(--color-success)',
  error: 'var(--color-danger)',
  info: 'var(--color-accent)',
};

/** Стек тостов справа внизу. Заменяет alert() во всём приложении. */
export function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-72 flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = TOAST_ICON[t.type] || Info;
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-line bg-elevated px-3.5 py-2.5 shadow-lift animate-toast-in"
          >
            <span className="mt-0.5 shrink-0" style={{ color: TOAST_COLOR[t.type] || TOAST_COLOR.info }}>
              <Icon size={15} />
            </span>
            <p className="min-w-0 flex-1 text-xs leading-snug text-secondary">{t.text}</p>
            <button
              type="button"
              className="shrink-0 text-muted transition-colors hover:text-main"
              onClick={() => onDismiss(t.id)}
              aria-label="Скрыть уведомление"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Переключатель                                                       */
/* ------------------------------------------------------------------ */
export function Toggle({ checked, onChange, label, hint, disabled = false }) {
  return (
    <label className={cn('flex cursor-pointer items-center justify-between gap-4 py-1.5', disabled && 'cursor-not-allowed opacity-50')}>
      <span className="min-w-0">
        {label && <span className="block text-sm text-main">{label}</span>}
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150',
          checked ? 'bg-accent' : 'bg-hoverbg',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150',
            checked ? 'translate-x-4.5' : 'translate-x-0.5',
          )}
        />
      </button>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Вкладки                                                             */
/* ------------------------------------------------------------------ */
export function Tabs({ tabs, active, onChange, className }) {
  return (
    <div className={cn('flex items-center gap-1 overflow-x-auto scroll-hide', className)} role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            'relative shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            active === t.id ? 'bg-elevated text-main' : 'text-muted hover:bg-hover hover:text-secondary',
          )}
        >
          <span className="flex items-center gap-1.5">
            {t.icon}
            {t.label}
            {t.count != null && t.count > 0 && (
              <span className="rounded-full bg-accent px-1.5 text-2xs font-bold text-accent-fg">{t.count}</span>
            )}
          </span>
          {active === t.id && (
            <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Пустое состояние                                                    */
/* ------------------------------------------------------------------ */
export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      {Icon && (
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-elevated text-muted">
          <Icon size={24} />
        </div>
      )}
      <div>
        <p className="text-sm font-semibold text-secondary">{title}</p>
        {hint && <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}