/**
 * Реальная запись медиа через браузерные API — без библиотек.
 *
 * useVoiceRecorder  — микрофон → MediaRecorder → Blob → objectURL.
 * useCircleRecorder — веб-камера → кружочек-видео с таймером.
 * pickFiles         — обёртка над <input type=file> для выбора файлов.
 *
 * Всё на прозрачных колбэках: компонент сам решает, что делать с blob.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

/** Выбор произвольных файлов через скрытый input. */
export function pickFiles({ accept = '*', multiple = false } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.style.display = 'none';
    document.body.appendChild(input);
    input.addEventListener('change', () => {
      const files = Array.from(input.files || []);
      document.body.removeChild(input);
      resolve(files);
    });
    input.click();
  });
}

/** Форматирует байты в человекочитаемый размер. */
export function formatBytes(bytes) {
  if (!bytes) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${u[i]}`;
}

/**
 * Хук записи голосового сообщения.
 * start() запрашивает микрофон и пишет; stop() возвращает { url, blob, seconds }.
 */
export function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const startTsRef = useRef(0);

  const cleanup = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.start();
      recorderRef.current = rec;
      startTsRef.current = Date.now();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setSeconds(Math.floor((Date.now() - startTsRef.current) / 1000));
      }, 250);
      return { ok: true };
    } catch (e) {
      setError(e?.message || 'Микрофон недоступен');
      return { ok: false, error: e };
    }
  }, []);

  const stop = useCallback((cancel = false) => {
    clearInterval(timerRef.current);
    const rec = recorderRef.current;
    const secs = Math.max(1, Math.round((Date.now() - startTsRef.current) / 1000));
    setRecording(false);
    setSeconds(0);

    return new Promise((resolve) => {
      if (!rec || rec.state === 'inactive' || cancel) {
        cleanup();
        recorderRef.current = null;
        resolve(null);
        return;
      }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        cleanup();
        recorderRef.current = null;
        resolve({ blob, url: URL.createObjectURL(blob), seconds: secs, mime: rec.mimeType });
      };
      rec.stop();
    });
  }, [cleanup]);

  return { recording, seconds, error, start, stop };
}

/**
 * Хук записи видео-кружочка с веб-камеры.
 * start() запрашивает камеру; stop() возвращает { url, blob, seconds }.
 */
export function useCircleRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const startTsRef = useRef(0);

  const cleanup = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 480 }, audio: true });
      streamRef.current = stream;
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.start();
      recorderRef.current = rec;
      startTsRef.current = Date.now();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setSeconds(Math.floor((Date.now() - startTsRef.current) / 1000));
      }, 250);
      return { ok: true, stream };
    } catch (e) {
      setError(e?.message || 'Камера недоступна');
      return { ok: false, error: e };
    }
  }, []);

  const stop = useCallback((cancel = false) => {
    clearInterval(timerRef.current);
    const rec = recorderRef.current;
    const secs = Math.max(1, Math.round((Date.now() - startTsRef.current) / 1000));
    setRecording(false);
    setSeconds(0);

    return new Promise((resolve) => {
      if (!rec || rec.state === 'inactive' || cancel) {
        cleanup();
        recorderRef.current = null;
        resolve(null);
        return;
      }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'video/webm' });
        cleanup();
        recorderRef.current = null;
        resolve({ blob, url: URL.createObjectURL(blob), seconds: secs });
      };
      rec.stop();
    });
  }, [cleanup]);

  return { recording, seconds, error, start, stop };
}