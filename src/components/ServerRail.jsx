/**
 * Server Rail — левая полоса 72px в духе Discord.
 *
 * Анимированная пилюля активности слева: её высота растёт при наведении
 * и уменьшается при выборе (классический Discord-морф), счётчик непрочитанных
 * выводится бейджем справа внизу иконки.
 * Test
 */
import { useState } from 'react';
import { Home, Plus, Settings, Crown } from 'lucide-react';
import { cn, formatUnread } from '../lib/utils.js';

export default function ServerRail({ spaces = [], activeSpaceId, onSelectSpace, onSelectHome, onOpenSettings, onCreateSpace }) {
  const [hovered, setHovered] = useState(null);

  const isHome = !activeSpaceId;

  return (
    <nav
      className="flex h-full w-rail shrink-0 flex-col items-center gap-2 overflow-y-auto scroll-hide bg-rail py-3"
      aria-label="Пространства"
    >
      {/* Кнопка Home Hub: личные сообщения + соцсеть */}
      <RailItem
        active={isHome}
        hovered={hovered === 'home'}
        onHover={setHovered}
        id="home"
        label="Личные сообщения и лента"
        onClick={onSelectHome}
        pillHeight={isHome ? 32 : 8}
      >
        <Home size={20} strokeWidth={isHome ? 2.4 : 2} />
      </RailItem>

      <div className="my-1 h-px w-8 shrink-0 bg-line" />

      {spaces.map((sp) => {
        const active = activeSpaceId === sp.id;
        const unread = (sp.unread || 0) > 0;
        return (
          <RailItem
            key={sp.id}
            active={active}
            hovered={hovered === sp.id}
            onHover={setHovered}
            id={sp.id}
            label={sp.name}
            onClick={() => onSelectSpace(sp.id)}
            pillHeight={active ? 40 : hovered === sp.id ? 24 : 8}
            rounded={active ? 'rounded-xl2' : hovered === sp.id ? 'rounded-xl' : 'rounded-lg'}
            badge={unread ? formatUnread(sp.unread) : null}
            mention={(sp.mention || 0) > 0}
          >
            <span
              className={cn(
                'flex h-10 w-10 items-center justify-center text-sm font-bold text-white transition-[border-radius] duration-150',
                active ? 'rounded-xl2' : 'rounded-[18px]',
              )}
              style={{ background: sp.color }}
            >
              {sp.initials}
            </span>
          </RailItem>
        );
      })}

      <RailItem
        hovered={hovered === 'add'}
        onHover={setHovered}
        id="add"
        label="Создать Пространство"
        onClick={onCreateSpace}
        pillHeight={8}
        accent
      >
        <Plus size={20} />
      </RailItem>

      <div className="mt-auto flex flex-col items-center gap-2">
        <RailItem
          hovered={hovered === 'pro'}
          onHover={setHovered}
          id="pro"
          label="Knitly Pro"
          onClick={onSelectHome}
          pillHeight={8}
          pro
        >
          <Crown size={19} />
        </RailItem>

        <RailItem
          hovered={hovered === 'settings'}
          onHover={setHovered}
          id="settings"
          label="Настройки"
          onClick={onOpenSettings}
          pillHeight={8}
        >
          <Settings size={19} />
        </RailItem>
      </div>
    </nav>
  );
}

/** Элемент рейла: пилюля + бейдж непрочитанного + тултип. */
function RailItem({ id, label, active, hovered, onHover, onClick, children, pillHeight, rounded, badge, mention, accent, pro }) {
  return (
    <div className="relative flex w-full justify-center">
      {/* Пилюля активности слева */}
      <span
        className={cn(
          'absolute left-0 w-1 bg-white transition-all duration-200 ease-snappy',
          rounded || 'rounded-r-full',
        )}
        style={{ height: `${pillHeight}px`, opacity: pillHeight > 8 ? 1 : 0 }}
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={onClick}
        onMouseEnter={() => onHover(id)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onHover(id)}
        onBlur={() => onHover(null)}
        aria-label={label}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'relative flex h-12 w-12 items-center justify-center transition-colors duration-150',
          accent ? 'text-success hover:bg-success hover:text-white' : pro ? 'text-warning' : 'text-secondary',
          !accent && !active && 'hover:text-main',
        )}
      >
        {children}

        {badge && (
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 min-w-[18px] rounded-full border-[3px] border-rail px-1 text-center text-[10px] font-bold leading-[14px]',
              mention ? 'bg-danger text-white' : 'bg-muted text-rail',
            )}
          >
            {badge}
          </span>
        )}
      </button>

      {/* Тултип выезжает слева при наведении */}
      <span
        className={cn(
          'pointer-events-none absolute left-full top-1/2 z-40 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-md bg-elevated px-2.5 py-1.5 text-xs font-semibold text-main shadow-lift transition-all duration-150',
          hovered ? 'visible opacity-100' : 'invisible opacity-0',
        )}
        role="tooltip"
      >
        {label}
      </span>
    </div>
  );
}