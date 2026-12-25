import React from 'react';

export default function MessageBubble({ message }) {
  return (
    <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-hoverbg group">
      <img src={message.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
      <div className="flex-1 min-w-0">
        {message.text && <p className="text-main">{message.text}</p>}
        {message.imageSrc && (
          <>
            <img src={message.imageSrc} alt="" className="max-h-64 rounded-lg object-cover" />
            {message.caption && <p className="text-muted mt-1">{message.caption}</p>}
          </>
        )}
        {message.voiceSrc && (
          <>
            <audio controls src={message.voiceSrc} className="w-full mt-2" />
            {message.transcript && <p className="text-muted">{message.transcript}</p>}
          </>
        )}
        {(message.graffiti || message.sticker) && (
          <>
            {message.graffiti && <div className="absolute -left-12 bg-surface p-1 rounded"><Canvas graffiti={message.graffiti} /></div>}
            {message.sticker && <img src={message.sticker.src} alt="" className="max-h-24" />}
          </>
        )}
      </div>
    </div>
  );
}