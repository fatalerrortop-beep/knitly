/**
 * App — оболочка приложения: тема, авторизация, навигация и все модалки.
 *
 * Здесь нет обращений к crypto/P2P-ядру. Слой UI общается с миром через
 * колбэки-пропсы, поэтому подключение LocalVault/P2PMesh не потребует
 * переписывать компоненты — только заменить источник данных в этом файле.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import AuthScreen from './components/AuthScreen.jsx';
import PinLockModal from './components/PinLockModal.jsx';
import ServerRail from './components/ServerRail.jsx';
import UnifiedSidebar from './components/UnifiedSidebar.jsx';
import ChatStage from './components/chats/ChatStage.jsx';
import RightPanel from './components/right-panel/RightPanel.jsx';
import FeedView from './components/feeds/FeedView.jsx';
import ProfileView from './components/profiles/ProfileView.jsx';
import FriendsView from './components/social/FriendsView.jsx';
import MusicView from './components/music/MusicView.jsx';
import ProView from './components/pro/ProView.jsx';
import SettingsView from './components/settings/SettingsView.jsx';
import { Modal, ToastStack, EmptyState } from './components/ui/Primitives.jsx';
import SearchModal from './components/SearchModal.jsx';
import { Users, PanelRightOpen } from 'lucide-react';
import { applyTheme, readStoredTheme, setThemeState } from './lib/theme.js';
import { uid } from './lib/utils.js';
import { botReply } from './lib/bot.js';
import {
  CHATS, SPACES, USERS, CURRENT_USER,
} from './mock/mockData.js';

export default function App() {
  /* ----------------------------- Тема ----------------------------- */
  const [themeState, setThemeStateLocal] = useState(() => {
    const stored = readStoredTheme();
    applyTheme(stored);
    return stored;
  });

  /* ------------------------- Авторизация -------------------------- */
  const [authed, setAuthed] = useState(false);
  const [pinLocked, setPinLocked] = useState(false);
  const [lang, setLang] = useState('ru');

  /* --------------------------- Навигация -------------------------- */
  const [activeSpaceId, setActiveSpaceId] = useState(null);
  const [activeChannelId, setActiveChannelId] = useState('ch_general');
  const [view, setView] = useState('chats');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);

  /* --------------------------- Данные UI -------------------------- */
  const [chats, setChats] = useState(() => JSON.parse(JSON.stringify(CHATS)));
  const [activeChatId, setActiveChatId] = useState('c_mira');
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null);

  /* ------------------------- Прочее состояние --------------------- */
  const activeSpace = useMemo(
    () => SPACES.find((s) => s.id === activeSpaceId) || null,
    [activeSpaceId],
  );
  const activeChat = chats[activeChatId];

  /* --------------------------- Тосты ------------------------------ */
  const notify = useCallback(({ type = 'info', text }) => {
    const id = uid('t');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* --------------------- Тема: публичные методы ------------------- */
  const changeTheme = useCallback((patch) => {
    setThemeStateLocal((prev) => {
      const next = { ...prev, ...patch };
      setThemeState(next);
      return next;
    });
  }, []);

  /* --------------------- Отправка сообщения ----------------------- */
  const sendMessage = useCallback(
    (payload) => {
      setChats((prev) => {
        const chat = prev[activeChatId];
        if (!chat) return prev;

        const msg = {
          id: uid('m'),
          senderUid: 'u_self',
          senderName: CURRENT_USER.displayName,
          ts: Date.now(),
          reactions: {},
          ...payload,
        };

        const updated = {
          ...chat,
          messages: [...chat.messages, msg],
          lastMessageTs: msg.ts,
          unread: 0,
          typing: false,
        };

        return { ...prev, [activeChatId]: updated };
      });

      // Мок-ответ бота: те же команды, что поддерживает легаси-прототип.
      if (payload.kind === 'text') runBot(activeChatId, payload.body, setChats, notify);
    },
    [activeChatId, notify],
  );

  /* --------------------- Действия с сообщением -------------------- */
  const toggleReaction = useCallback((msgId, emoji) => {
    setChats((prev) => {
      const chat = prev[activeChatId];
      if (!chat) return prev;
      return {
        ...prev,
        [activeChatId]: {
          ...chat,
          messages: chat.messages.map((m) => {
            if (m.id !== msgId) return m;
            const reactions = { ...(m.reactions || {}) };
            reactions[emoji] = (reactions[emoji] || 0) + 1;
            return { ...m, reactions };
          }),
        },
      };
    });
  }, [activeChatId]);

  const toggleTodoItem = useCallback(
    (msgId, idx) => {
      setChats((prev) => {
        const chat = prev[activeChatId];
        if (!chat) return prev;
        return {
          ...prev,
          [activeChatId]: {
            ...chat,
            messages: chat.messages.map((m) => {
              if (m.id !== msgId || !m.todo) return m;
              const items = m.todo.items.map((it, i) => (i === idx ? { ...it, done: !it.done } : it));
              return { ...m, todo: { ...m.todo, items } };
            }),
          },
        };
      });
    },
    [activeChatId],
  );

  const votePoll = useCallback(
    (msgId, optionId) => {
      setChats((prev) => {
        const chat = prev[activeChatId];
        if (!chat) return prev;
        return {
          ...prev,
          [activeChatId]: {
            ...chat,
            messages: chat.messages.map((m) => {
              if (m.id !== msgId || !m.poll || m.poll.votedOptionId) return m;
              const options = m.poll.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o));
              return { ...m, poll: { ...m.poll, options, votedOptionId: optionId } };
            }),
          },
        };
      });
      notify({ type: 'success', text: 'Голос учтён' });
    },
    [activeChatId, notify],
  );

  const handleBubbleAction = useCallback(
    (action, msgId) => {
      if (action === 'close-menu') return;
      if (action === 'copy') {
        notify({ type: 'success', text: 'Текст скопирован' });
        return;
      }
      if (action === 'pin') {
        setChats((prev) => ({
          ...prev,
          [activeChatId]: { ...prev[activeChatId], pinnedText: 'Закреплённое сообщение' },
        }));
        notify({ type: 'success', text: 'Сообщение закреплено' });
        return;
      }
      if (action === 'delete') {
        setChats((prev) => ({
          ...prev,
          [activeChatId]: {
            ...prev[activeChatId],
            messages: prev[activeChatId].messages.filter((m) => m.id !== msgId),
          },
        }));
        notify({ type: 'info', text: 'Сообщение удалено' });
        return;
      }
      notify({ type: 'info', text: `Действие: ${action}` });
    },
    [activeChatId, notify],
  );

  /* --------------------------- Авторизация ------------------------ */
  const onAuth = useCallback(
    (payload) => {
      if (payload.mode === 'demo' || payload.mode === 'login' || payload.mode === 'register' || payload.mode === 'restore') {
        setAuthed(true);
        // Демо-режим сразу включает ПИН-экран, как в легаси-прототипе.
        setPinLocked(payload.mode === 'demo');
        notify({ type: 'success', text: `Добро пожаловать, ${payload.displayName || 'гость'}` });
      }
    },
    [notify],
  );

  /* ------------------- Клавиатура: Ctrl+K поиск ------------------- */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModal({ type: 'search' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------------------------- Экраны ---------------------------- */
  if (!authed) {
    return (
      <>
        <AuthScreen onAuth={onAuth} onNotify={notify} lang={lang} onLangChange={setLang} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (pinLocked) {
    return (
      <PinLockModal
        onUnlock={() => {
          setPinLocked(false);
          notify({ type: 'success', text: 'Разблокировано' });
        }}
        onExit={() => setAuthed(false)}
      />
    );
  }

  const showChat = view === 'chats' && activeChat;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-stage">
      <ServerRail
        spaces={SPACES}
        activeSpaceId={activeSpaceId}
        onSelectSpace={(id) => {
          setActiveSpaceId(id);
          setView('chats');
        }}
        onSelectHome={() => {
          setActiveSpaceId(null);
          setView('chats');
        }}
        onOpenSettings={() => setView('settings')}
        onCreateSpace={() => setModal({ type: 'create-space' })}
      />

      <UnifiedSidebar
        view={view}
        onNavigate={setView}
        chats={chats}
        activeChatId={activeChatId}
        onOpenChat={(id) => {
          setActiveChatId(id);
          setView('chats');
          setSidebarOpen(false);
        }}
        space={activeSpace}
        activeChannelId={activeChannelId}
        onOpenChannel={setActiveChannelId}
        onCreateSpace={() => setModal({ type: 'create-space' })}
        onCreateGroup={() => setModal({ type: 'create-group' })}
        onSearch={() => setModal({ type: 'search' })}
        onSoundboard={(fx) => notify({ type: 'info', text: `Soundboard: ${fx?.name || 'FX'}` })}
        onWhiteboard={() => setModal({ type: 'whiteboard' })}
        onScreenShare={() => notify({ type: 'info', text: 'Демонстрация экрана' })}
        onOpenSettings={() => setView('settings')}
        onOpenInvite={() => setModal({ type: 'invite' })}
      />

      <main className="relative flex min-w-0 flex-1">
        {/* Возврат правой панели: без него сворачивание было необратимым */}
        {rightPanelCollapsed && (
          <button
            type="button"
            onClick={() => setRightPanelCollapsed(false)}
            className="icon-btn icon-btn-sm absolute right-3 top-2 z-20 hidden wide:flex"
            aria-label="Показать правую панель"
            title="Показать правую панель"
          >
            <PanelRightOpen size={15} />
          </button>
        )}

        {showChat && (
          <ChatStage
            chat={activeChat}
            messages={activeChat.messages}
            onSendMessage={sendMessage}
            onAction={handleBubbleAction}
            onToggleReaction={toggleReaction}
            onToggleTodoItem={toggleTodoItem}
            onVotePoll={votePoll}
            onOpenLightbox={(src) => setModal({ type: 'lightbox', src })}
            onOpenMap={(geo) => notify({ type: 'info', text: `Карта: ${geo?.label || ''}` })}
            onOpenProfile={(uid_) => setModal({ type: 'profile', uid: uid_ })}
            onUnpin={() =>
              setChats((prev) => {
                const { pinnedText, ...rest } = prev[activeChatId];
                return { ...prev, [activeChatId]: rest };
              })
            }
            onCall={() => setModal({ type: 'call' })}
            onToggleSidebar={() => setSidebarOpen((v) => !v)}
          />
        )}

        {!showChat && view === 'feed' && <FeedView onNotify={notify} />}
        {!showChat && view === 'profile' && <ProfileView theme={themeState} onThemeChange={changeTheme} onNotify={notify} />}
        {!showChat && view === 'people' && <FriendsView onNotify={notify} />}
        {!showChat && view === 'music' && <MusicView onNotify={notify} />}
        {!showChat && view === 'pro' && <ProView onNotify={notify} />}
        {!showChat && view === 'settings' && (
          <SettingsView theme={themeState} onThemeChange={changeTheme} onNotify={notify} />
        )}

        {!showChat && !['feed', 'profile', 'people', 'music', 'pro', 'settings'].includes(view) && (
          <EmptyState icon={Users} title="Выбери раздел" hint="Используй левую панель для перехода к ленте, чатам, музыке и настройкам." />
        )}
      </main>

      {!rightPanelCollapsed && (
        <RightPanel
          view={view}
          chat={showChat ? activeChat : null}
          messages={showChat ? activeChat.messages : []}
          onOpenLightbox={(src) => setModal({ type: 'lightbox', src })}
          onOpenProfile={(uid_) => setModal({ type: 'profile', uid: uid_ })}
          onNotify={notify}
          onToggleCollapsed={() => setRightPanelCollapsed(true)}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      <Modals
        modal={modal}
        onClose={() => setModal(null)}
        onNotify={notify}
        chats={chats}
        onOpenChat={(id) => {
          setActiveChatId(id);
          setView('chats');
          setModal(null);
        }}
        onOpenProfile={(uid_) => setModal({ type: 'profile', uid: uid_ })}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Мок-боты: те же команды, что поддерживал легаси-прототип            */
/* ------------------------------------------------------------------ */
function runBot(chatId, rawText, setChats, notify) {
  const text = String(rawText).trim();

  // Вся разборка команд живёт в lib/bot.js — здесь только рендер ответа.
  // @calc внутри идёт через безопасный Pratt-парсер (lib/expr.js), без Function()/eval.
  const reply = botReply(text);

  if (!reply) return;

  notify({ type: 'info', text: 'Бот ответил' });

  setTimeout(() => {
    setChats((prev) => {
      const chat = prev[chatId];
      if (!chat) return prev;
      return {
        ...prev,
        [chatId]: {
          ...chat,
          lastMessageTs: Date.now(),
          messages: [
            ...chat.messages,
            { id: uid('m'), senderUid: 'bot_calc', senderName: '@calc', kind: 'text', body: reply, ts: Date.now(), reactions: {} },
          ],
        },
      };
    });
  }, 400);
}

/* ------------------------------------------------------------------ */
/* Модальные окна приложения                                           */
/* ------------------------------------------------------------------ */
function Modals({ modal, onClose, onNotify, chats, onOpenChat, onOpenProfile }) {
  if (!modal) return null;

  if (modal.type === 'lightbox') {
    return (
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center bg-black/90 p-4 animate-fade-in"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <img src={modal.src} alt="Просмотр" className="max-h-full max-w-full rounded-lg object-contain shadow-pop" />
        <button type="button" className="btn btn-subtle btn-sm absolute right-4 top-4" onClick={onClose}>
          Закрыть
        </button>
      </div>
    );
  }

  if (modal.type === 'search') {
    return (
      <SearchModal
        chats={chats}
        onClose={onClose}
        onOpenChat={(chatId) => {
          onNotify?.({ type: 'info', text: 'Переход к чату' });
          onOpenChat(chatId);
        }}
      />
    );
  }

  if (modal.type === 'invite') {
    return (
      <Modal open onClose={onClose} title="Пригласить в P2P-сеть" subtitle="Ссылка или QR-код для прямого соединения">
        <p className="text-xs leading-relaxed text-secondary">
          Отправь ссылку — соединение установится напрямую между устройствами, без серверов.
        </p>
        <div className="mt-3 flex gap-2">
          <input className="field flex-1" readOnly value="https://knitly.local/join/u_self" />
          <button
            type="button"
            className="btn btn-solid btn-sm"
            onClick={() => onNotify({ type: 'success', text: 'Ссылка скопирована' })}
          >
            Копировать
          </button>
        </div>
      </Modal>
    );
  }

  if (modal.type === 'create-space' || modal.type === 'create-group') {
    return (
      <Modal open onClose={onClose} title={modal.type === 'create-space' ? 'Создать Пространство' : 'Новый групповой чат'}>
        <label className="label">Название</label>
        <input className="field" placeholder="Например, Команда P2P" />
        <label className="label mt-3">Тип каналов</label>
        <div className="flex gap-1.5">
          {['Стандартный', 'Игровой', 'Учебный'].map((t) => (
            <button key={t} type="button" className="chip chip-active">
              {t}
            </button>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Отмена
          </button>
          <button
            type="button"
            className="btn btn-solid btn-sm"
            onClick={() => {
              onNotify({ type: 'success', text: 'Создано' });
              onClose();
            }}
          >
            Создать
          </button>
        </div>
      </Modal>
    );
  }

  if (modal.type === 'whiteboard') {
    return (
      <Modal open onClose={onClose} size="modalwide" title="Shared Whiteboard" subtitle="Совместный холст в реальном времени">
        <div className="h-64 rounded-lg border border-line bg-rail" aria-label="Холст" />
      </Modal>
    );
  }

  if (modal.type === 'call') {
    return (
      <Modal open onClose={onClose} size="sm" title="Звонок" subtitle="P2P-соединение">
        <p className="text-sm text-secondary">Устанавливаем прямое соединение…</p>
      </Modal>
    );
  }

  if (modal.type === 'profile') {
    return (
      <Modal open onClose={onClose} size="sm" title="Профиль участника">
        <p className="text-sm text-secondary">Карточка участника с общими чатами и действиями.</p>
      </Modal>
    );
  }

  return null;
}