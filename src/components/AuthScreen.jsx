/**
 * Экран входа / регистрации / восстановления.
 *
 * Работает на мок-данных: колбэк onAuth({ mode, ... }) отдаёт данные наверх,
 * реальное ядро (LocalVault.registerOrLogin) подключит следующий разработчик.
 * Никаких alert(): ошибки показываются инлайн под полем + тостом.
 */
import { useState } from 'react';
import { ShieldCheck, KeyRound, Upload, LogIn, UserPlus, Sparkles, FileKey2, Eye, EyeOff } from 'lucide-react';
import { cn } from '../lib/utils.js';

const TABS = [
  { id: 'login', label: 'Вход', icon: <LogIn size={14} /> },
  { id: 'register', label: 'Регистрация', icon: <UserPlus size={14} /> },
  { id: 'restore', label: 'Восстановление', icon: <FileKey2 size={14} /> },
];

export default function AuthScreen({ onAuth, onNotify, lang, onLangChange }) {
  const [tab, setTab] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [seed, setSeed] = useState('');
  const [fileName, setFileName] = useState('');
  const [terms, setTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e = {};
    const cleanHandle = handle.trim().toLowerCase();

    if (tab === 'restore') {
      if (!seed.trim() && !fileName) e.seed = 'Укажи файл .knitly или фразу восстановления';
      if (!password) e.password = 'Введи мастер-пароль';
    } else {
      if (cleanHandle.length < 2) e.handle = 'Имя пользователя — минимум 2 символа';
      else if (!/^[a-z0-9_-]+$/.test(cleanHandle)) e.handle = 'Только латиница, цифры, _ и -';

      if (password.length < 6) e.password = 'Пароль — минимум 6 символов';

      if (tab === 'register') {
        if (!displayName.trim()) e.displayName = 'Введи отображаемое имя';
        if (!terms) e.terms = 'Нужно принять условия использования';
        if (tab === 'register' && confirm !== password) e.confirm = 'Пароли не совпадают';
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    setBusy(true);
    // Мок-задержка: имитирует вывод ключей WebCrypto, чтобы UI показал состояние загрузки.
    await new Promise((r) => setTimeout(r, 450));

    onAuth({
      mode: tab,
      handle: handle.trim().toLowerCase(),
      displayName: displayName.trim() || handle.trim(),
      password,
      seed: seed.trim(),
      fileName,
    });
    setBusy(false);
  };

  const pickFile = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setErrors((p) => ({ ...p, seed: '' }));
    onNotify?.({ type: 'info', text: `Выбран файл сейфа: ${file.name}` });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-rail px-4 py-6">
      {/* Переключатель языка в том же месте, что и в легаси-прототипе */}
      <div className="mx-auto flex w-full max-w-sm items-center justify-between">
        <button
          type="button"
          onClick={() => onLangChange?.(lang === 'ru' ? 'en' : 'ru')}
          className="btn btn-ghost btn-xs"
          aria-label="Сменить язык"
        >
          {lang === 'ru' ? 'EN' : 'RU'}
        </button>
        <span className="flex items-center gap-1.5 text-2xs text-muted">
          <ShieldCheck size={12} />
          Данные хранятся только на устройстве
        </span>
      </div>

      <div className="mx-auto w-full max-w-sm flex-1 pt-10">
        <header className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl2 bg-accent text-xl font-extrabold text-accent-fg shadow-soft">
            K
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-main">Knitly</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted text-balance">
            Прямое P2P-пространство. Переписка, звонки и лента без серверов — сейф лежит на твоём устройстве.
          </p>
        </header>

        <nav className="mt-6 grid grid-cols-3 gap-1 rounded-lg border border-line bg-sidebar p-1" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setErrors({});
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors',
                tab === t.id ? 'bg-elevated text-main' : 'text-muted hover:text-secondary',
              )}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </nav>

        <form onSubmit={submit} className="mt-5 space-y-3.5" noValidate>
          {tab === 'register' && (
            <Field
              label="Отображаемое имя"
              error={errors.displayName}
              value={displayName}
              onChange={setDisplayName}
              placeholder="Как тебя называть"
              maxLength={32}
            />
          )}

          {tab !== 'restore' && (
            <Field
              label="Имя пользователя"
              error={errors.handle}
              value={handle}
              onChange={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
              placeholder="zakon"
              prefix="@"
              maxLength={24}
              hint="Латиница, цифры, _ и -"
            />
          )}

          {tab === 'restore' && (
            <div>
              <label className="label">Файл сейфа (.knitly) или фраза восстановления</label>
              <div className="flex gap-2">
                <label className="btn btn-subtle btn-sm flex-1 cursor-pointer">
                  <Upload size={14} />
                  <span className="truncate">{fileName || 'Выбрать .knitly'}</span>
                  <input type="file" accept=".knitly,application/octet-stream" className="hidden" onChange={pickFile} />
                </label>
              </div>
              <input
                className="field mt-2"
                placeholder="…или 12 слов через пробел"
                value={seed}
                onChange={(e) => {
                  setSeed(e.target.value);
                  setErrors((p) => ({ ...p, seed: '' }));
                }}
              />
              {errors.seed && <p className="mt-1 text-2xs text-danger">{errors.seed}</p>}
            </div>
          )}

          <div>
            <label className="label">{tab === 'restore' ? 'Мастер-пароль' : 'Пароль'}</label>
            <div className="relative">
              <input
                className="field pr-10"
                type={showPass ? 'text' : 'password'}
                value={password}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="Минимум 6 символов"
              />
              <button
                type="button"
                className="icon-btn icon-btn-sm absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-2xs text-danger">{errors.password}</p>}
          </div>

          {tab === 'register' && (
            <Field
              label="Повтори пароль"
              error={errors.confirm}
              value={confirm}
              onChange={setConfirm}
              type="password"
              placeholder="Ещё раз"
            />
          )}

          {tab === 'register' && (
            <label className="flex cursor-pointer items-start gap-2.5 pt-1">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => {
                  setTerms(e.target.checked);
                  setErrors((p) => ({ ...p, terms: '' }));
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
              />
              <span className="text-xs leading-relaxed text-secondary">
                Я принимаю Условия использования и Правила безопасности сообщества
              </span>
            </label>
          )}
          {errors.terms && <p className="text-2xs text-danger">{errors.terms}</p>}

          <button type="submit" className="btn btn-solid w-full mt-1" disabled={busy}>
            {busy ? 'Проверяю сейф…' : tab === 'login' ? 'Войти в Knitly' : tab === 'register' ? 'Создать аккаунт' : 'Восстановить доступ'}
          </button>
        </form>

        <div className="mt-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-line" />
          <span className="text-2xs uppercase tracking-wide text-muted">или</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <button
          type="button"
          onClick={() => onAuth({ mode: 'demo' })}
          className="btn btn-subtle w-full mt-4"
        >
          <Sparkles size={15} />
          Войти в демо-песочницу
        </button>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-2xs text-muted">
          <KeyRound size={11} />
          Есть ключ Создателя? активируй его в разделе Knitly Pro
        </p>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, error, hint, type = 'text', prefix, placeholder, maxLength }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">{prefix}</span>}
        <input
          className={cn('field', prefix && 'pl-7', error && 'border-danger')}
          type={type}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
          }}
        />
      </div>
      {error ? (
        <p className="mt-1 text-2xs text-danger">{error}</p>
      ) : (
        hint && <p className="mt-1 text-2xs text-muted">{hint}</p>
      )}
    </div>
  );
}