/**
 * Лёгкий i18n: словарь RU/EN + хук useT(lang).
 *
 * Работает без библиотек: t('key') возвращает строку для активного языка,
 * плейсхолдеры {n} подставляются из params. Неизвестный ключ = сам ключ.
 */
const DICT = {
  ru: {
    // Навигация
    nav_chats: 'Чаты',
    nav_feed: 'Лента',
    nav_profile: 'Профиль',
    nav_friends: 'Друзья',
    nav_music: 'Музыка',
    nav_pro: 'Pro',
    nav_settings: 'Настройки',
    // Чат
    composer_placeholder: 'Напишите сообщение…  @calc 2+2  ·  #теги  ·  /команды',
    typing: 'печатает…',
    pinned: 'Закреплено',
    recording: 'Идёт запись голосового…',
    cancel: 'Отменить',
    send: 'Отправить',
    saved_notes: 'Избранное',
    // Вложения
    attach_photo: 'Фото или изображение',
    attach_circle: 'Видео-кружочек',
    attach_graffiti: 'Граффити',
    attach_todo: 'Чек-лист',
    attach_geo: 'Геопозиция',
    attach_sticker: 'Стикер',
    attach_file: 'Файл',
    // Лента
    feed_title: 'Лента',
    create_post: 'Создать пост',
    post_placeholder: 'Что происходит? Поддерживаются #хэштеги и @упоминания',
    publish: 'Опубликовать',
    your_story: 'Твоя история',
    // Музыка
    music_title: 'Музыка',
    playlist: 'Плейлист',
    equalizer: 'Эквалайзер',
    now_playing: 'Сейчас играет',
    add_track: 'Добавить трек',
    // Профиль / Friends
    friends_title: 'Друзья',
    active_now: 'Активны сейчас',
    profile_title: 'Профиль',
    // Общее
    search: 'Поиск',
    close: 'Закрыть',
    save: 'Сохранить',
    demo_mode: 'Демо-песочница',
    demo_hint: 'Загрузить демонстрационные данные и чаты',
    language: 'Язык',
  },
  en: {
    nav_chats: 'Chats',
    nav_feed: 'Feed',
    nav_profile: 'Profile',
    nav_friends: 'Friends',
    nav_music: 'Music',
    nav_pro: 'Pro',
    nav_settings: 'Settings',
    composer_placeholder: 'Write a message…  @calc 2+2  ·  #tags  ·  /commands',
    typing: 'typing…',
    pinned: 'Pinned',
    recording: 'Recording voice…',
    cancel: 'Cancel',
    send: 'Send',
    saved_notes: 'Saved',
    attach_photo: 'Photo or image',
    attach_circle: 'Video bubble',
    attach_graffiti: 'Graffiti',
    attach_todo: 'Checklist',
    attach_geo: 'Location',
    attach_sticker: 'Sticker',
    attach_file: 'File',
    feed_title: 'Feed',
    create_post: 'New post',
    post_placeholder: "What's happening? #tags and @mentions supported",
    publish: 'Publish',
    your_story: 'Your story',
    music_title: 'Music',
    playlist: 'Playlist',
    equalizer: 'Equalizer',
    now_playing: 'Now playing',
    add_track: 'Add track',
    friends_title: 'Friends',
    active_now: 'Active now',
    profile_title: 'Profile',
    search: 'Search',
    close: 'Close',
    save: 'Save',
    demo_mode: 'Demo sandbox',
    demo_hint: 'Load demo data and chats',
    language: 'Language',
  },
};

export function translate(lang, key, params) {
  const table = DICT[lang] || DICT.ru;
  let str = table[key] ?? DICT.ru[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return str;
}

/** Возвращает функцию t(key, params) для языка lang. */
export function makeT(lang) {
  return (key, params) => translate(lang, key, params);
}

export const LANG_OPTIONS = [
  { id: 'ru', label: 'Русский', short: 'RU' },
  { id: 'en', label: 'English', short: 'EN' },
];