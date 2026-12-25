import React, { useEffect } from 'react';

export default function SettingsView({ onThemeChange }) {
  const themes = [
    { value: 'graphite', label: 'Графит' },
    { value: 'oled', label: 'OLED' },
    { value: 'neon', label: 'Неон' },
  ];

  return (
    <div className="w-full max-w-56 bg-surface rounded-xl p-4">
      <h2 className="text-main font-semibold mb-3">Темы</h2>
      {themes.map(theme => (
        <button
          key={theme.value}
          onClick={() => onThemeChange(theme.value)}
          className="w-full text-left p-3 rounded-lg hover:bg-hoverbg group"
        >
          <span>{theme.label}</span>
        </button>
      ))}
    </div>
  );
}