import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import bgMusic from '../media/MusicaFondoCuestionario.mp3';

const MusicContext = createContext(null);

const BG_VOLUME = 0.2;

export const MusicProvider = ({ children }) => {
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef  = useRef(false);
  const audioCtxRef = useRef(null);
  const bgAudioRef  = useRef(null);
  const startedRef  = useRef(false);

  // ── Inicia el MP3 de fondo (solo una vez, tras el primer gesto) ──────────
  const startBgMusic = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const audio = new Audio(bgMusic);
    audio.loop   = true;
    audio.volume = isMutedRef.current ? 0 : BG_VOLUME;
    bgAudioRef.current = audio;
    audio.play().catch(() => {});
  }, []);

  // ── Primer gesto del usuario → arranca la música ─────────────────────────
  useEffect(() => {
    const handle = () => startBgMusic();
    window.addEventListener('click',      handle, { once: true });
    window.addEventListener('touchstart', handle, { once: true });
    window.addEventListener('keydown',    handle, { once: true });
    return () => {
      window.removeEventListener('click',      handle);
      window.removeEventListener('touchstart', handle);
      window.removeEventListener('keydown',    handle);
    };
  }, [startBgMusic]);

  // ── AudioContext compartido para efectos de sonido ───────────────────────
  const getAudioCtx = useCallback(() => {
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;
      return ctx;
    } catch (err) {
      console.error('[Music] getAudioCtx error:', err);
      return null;
    }
  }, []);

  // ── Toggle mute global ───────────────────────────────────────────────────
  const toggleMute = useCallback(() => {
    const newMuted = !isMutedRef.current;
    isMutedRef.current = newMuted;
    setIsMuted(newMuted);

    if (bgAudioRef.current) {
      bgAudioRef.current.volume = newMuted ? 0 : BG_VOLUME;
    }
    if (newMuted && window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  return (
    <MusicContext.Provider value={{ isMuted, toggleMute, getAudioCtx }}>
      {children}
    </MusicContext.Provider>
  );
};

export const useMusic = () => {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic debe usarse dentro de MusicProvider');
  return ctx;
};
