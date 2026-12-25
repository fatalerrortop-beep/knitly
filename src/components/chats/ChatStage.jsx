import React from 'react';

export default function ChatStage({ chats }) {
  return (
    <div className="w-full max-w-56 bg-surface rounded-xl p-4">
      <h2 className="text-main font-semibold mb-3">Чаты</h2>
      {chats.map(chat => (
        <button
          key={chat.id}
          onClick={() => console.log('Open chat:', chat.name)}
          className="w-full text-left p-3 rounded-lg hover:bg-hoverbg group"
        >
          <div className="flex items-center gap-3">
            <img src={chat.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
            <div className="flex-1 min-w-0">
              <p className="text-main font-medium truncate">{chat.name}</p>
              <p className="text-muted text-sm truncate">{chat.lastMessage?.text || chat.typing ? 'печатает...' : ''}</p>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}