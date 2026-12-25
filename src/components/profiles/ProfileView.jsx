import React from 'react';

export default function ProfileView({ user }) {
  return (
    <div className="w-full max-w-56 bg-surface rounded-xl p-4">
      <div className="flex items-center gap-3 mb-4">
        <img src={user.avatar} alt="" className="w-16 h-16 rounded-full object-cover" />
        <div>
          <h2 className="text-main font-semibold">{user.name}</h2>
          <p className="text-muted">{user.status}</p>
        </div>
      </div>
    </div>
  );
}