import React, { useEffect, useRef, useState } from 'react';

export default function WelcomeAudio() {
  const spokenRef = useRef(false);
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'done'

  const speakWelcome = () => {
    if (spokenRef.current || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const message = new SpeechSynthesisUtterance(
        'Welcome to Aurelia Grand Resort and Spa.'
      );
      message.lang = 'en-IN';
      message.rate = 0.92;   // calm, luxury pace
      message.pitch = 1.0;
      message.volume = 0.9;

      // Prefer a natural English voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en-IN|en-GB|en-US/i.test(v.lang) && /female|zira|heera|samantha|google/i.test(v.name)) ||
        voices.find((v) => /en-IN|en-GB|en-US/i.test(v.lang));
      if (preferred) message.voice = preferred;

      message.onstart = () => {
        spokenRef.current = true;
        setStatus('playing');
      };
      message.onend = () => setStatus('done');
      message.onerror = () => setStatus('idle');

      window.speechSynthesis.speak(message);
    } catch {
      setStatus('idle');
    }
  };

  useEffect(() => {
    // Only play once per browser session
    if (sessionStorage.getItem('ag_welcome_spoken') === '1') {
      spokenRef.current = true;
      setStatus('done');
      return;
    }

    const tryAutoPlay = () => {
      speakWelcome();
      if (spokenRef.current) {
        sessionStorage.setItem('ag_welcome_spoken', '1');
      }
    };

    // Attempt immediately on mount
    const timer = setTimeout(tryAutoPlay, 600);

    // Fallback: play on the user's first click/tap if browser blocked autoplay
    const handleFirstInteraction = () => {
      if (!spokenRef.current) {
        speakWelcome();
        sessionStorage.setItem('ag_welcome_spoken', '1');
      }
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };

    window.addEventListener('click', handleFirstInteraction);
    window.addEventListener('touchstart', handleFirstInteraction);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, []);

  const handleReplay = () => {
    spokenRef.current = false;
    speakWelcome();
  };

  return (
    <button
      type="button"
      className="no-print"
      onClick={handleReplay}
      title="Play Welcome Message"
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 500,
        background: '#132a24',
        color: '#c5a46d',
        border: '1px solid rgba(197, 164, 109, 0.5)',
        borderRadius: '999px',
        padding: '0.55rem 0.95rem',
        fontSize: '0.78rem',
        fontWeight: 600,
        cursor: 'pointer',
        boxShadow: '0 8px 20px rgba(0, 0, 0, 0.2)',
      }}
    >
      {status === 'playing' ? '🔊 Playing...' : '🔊 Welcome'}
    </button>
  );
}