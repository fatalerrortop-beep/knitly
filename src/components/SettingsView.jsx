/**
 * SettingsView — настройки внешнего вида и приватности.
 *
 * Тема, акцент и размер шрифта применяются мгновенно через CSS-переменные
 * (см. lib/theme.js): переключение не пересобирает CSS и не грузит страницу.
 */
import { useState } from 'react';
import {
  Settings, Palette, Bell, Shield, Lock, MonitorSmartphone, Download, Crown, Check, Type as TypeIcon,
} from 'lucide-react';
import { cn } from '../lib/utils.js';
import { Toggle } from './ui/Primitives.jsx';
import { THEMES, ACCENT_PRESETS, FONT_SCALES } from '../lib/theme.js';

const SECTIONS = [
  { id: 'appearance', label: 'Внешний вид', icon: Palette },
  { id: 'notifications', label: 'Уведомления', icon: Bell },
  { id: 'privacy', label: 'Приватность', icon: Shield },
  { id: 'devices', label: 'Устройства', icon: MonitorSmartphone },
  { id: 'data', label: 'Данные', icon: Download },
];

export default function SettingsView({ theme, onThemeChange, onNotify }) {
  const [section, setSection] = useState('appearance');
  const [pin, setPin] = useState(true);
  const [sounds, setSounds] = useState(true);
  const [previews, setPreviews] = useState(true);
  const [readReceipts, setReadReceipts] = useState(false);

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-stage">
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-sidebar/80 px-4 backdrop-blur-sm">
        <h1 className="flex items-center gap-2 text-sm font-bold text-main">
          <Settings size={15} className="text-accent" />
          Настройки
        </h1>
      </header>

      <div className="mx-auto flex w-full max-w-stage gap-4 px-4 py-4">
        <nav className="hidden w-44 shrink-0 sm:block" aria-label="Разделы настроек">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                  active ? 'bg-elevated font-semibold text-main' : 'text-secondary hover:bg-hover hover:text-main',
                )}
              >
                <Icon size={15} className={active ? 'text-accent' : 'text-muted'} />
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1">
          {section === 'appearance' && (
            <div className="space-y-3">
              <div className="surface p-4">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Тема интерфейса</h3>

                <div className="grid gap-2 sm:grid-cols-2">
                  {THEMES.map((t) => {
                    const active = theme.themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onThemeChange?.({ themeId: t.id });
                          onNotify?.({ type: 'success', text: 'Тема: ' + t.name });
                        }}
                        className={cn(
                          'relative rounded-lg border p-3 text-left transition-colors',
                          active ? 'border-accent bg-accent-soft' : 'border-line hover:bg-hover',
                          t.tier === 'pro' && 'opacity-70',
                        )}
                      >
                        {active && (
                          <span className="absolute right-2.5 top-2.5 text-accent">
                            <Check size={15} />
                          </span>
                        )}

                        <div className="flex gap-1">
                          {t.swatches.map((c) => (
                            <span key={c} className="h-6 w-6 rounded border border-line" style={{ background: c }} />
                          ))}
                        </div>

                        <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-main">
                          {t.name}
                          {t.tier === 'pro' && <Crown size={11} className="text-warning" />}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="surface p-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                  <Palette size={12} />
                  Акцентный цвет
                </h3>

                <div className="flex flex-wrap gap-2">
                  {ACCENT_PRESETS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onThemeChange?.({ accent: a.value })}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform hover:scale-110',
                        theme.accent === a.value ? 'border-main' : 'border-transparent',
                      )}
                      style={{ background: a.value }}
                      aria-label={a.name}
                      title={a.name}
                    >
                      {theme.accent === a.value && <Check size={15} className="text-white drop-shadow" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="surface p-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                  <TypeIcon size={12} />
                  Размер шрифта интерфейса
                </h3>

                <div className="flex flex-wrap gap-1.5">
                  {FONT_SCALES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onThemeChange?.({ fontScale: f.px })}
                      className={cn('chip', theme.fontScale === f.px && 'chip-active')}
                    >
                      {f.name} — {f.px}px
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'notifications' && (
            <div className="surface space-y-1 p-4">
              <Toggle checked={sounds} onChange={setSounds} label="Звуки уведомлений" hint="Свои звуки доступны в Knitly Pro" />
              <div className="divider my-1" />
              <Toggle checked={previews} onChange={setPreviews} label="Показывать текст в уведомлении" hint="Отключи для приватности на заблокированном экране" />
              <div className="divider my-1" />
              <Toggle checked={pin} onChange={setPin} label="ПИН-код при запуске" hint="Локальная блокировка приложения" />
            </div>
          )}

          {section === 'privacy' && (
            <div className="space-y-3">
              <div className="surface p-4">
                <Toggle
                  checked={readReceipts}
                  onChange={setReadReceipts}
                  label="Отчёты о прочтении"
                  hint="Если выключить, собеседник не увидит, что сообщение прочитано"
                />
              </div>

              <div className="surface p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                  <Lock size={12} />
                  Сквозное шифрование
                </h3>
                <p className="text-xs leading-relaxed text-secondary">
                  Сообщения шифруются на устройстве ключами из локального сейфа.
                  Ключ Создателя и мастер-ключ не покидают этот компьютер.
                </p>
              </div>
            </div>
          )}

          {section === 'devices' && (
            <div className="surface p-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Подключённые устройства</h3>
              <p className="text-xs text-muted">
                Список устройств ведёт ядро синхронизации. В демо-режиме показаны заглушки.
              </p>
            </div>
          )}

          {section === 'data' && (
            <div className="surface p-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Сейф и экспорт</h3>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-subtle btn-sm"
                  onClick={() => onNotify?.({ type: 'success', text: 'Экспорт .knitly запущен' })}
                >
                  <Download size={14} />
                  Экспортировать сейф
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNotify?.({ type: 'info', text: 'Импорт сейфа' })}>
                  Импортировать
                </button>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                Экспорт создаёт зашифрованный файл .knitly. Хранить его стоит вне этого компьютера.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}