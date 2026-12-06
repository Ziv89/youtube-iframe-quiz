import { useEffect, useId, useState } from 'react';
import { speak, stopSpeaking } from '../services/speechService';

// Which button is reading right now, so starting one resets the others.
let current = null;
const listeners = new Set();
const setCurrent = (id) => {
  current = id;
  listeners.forEach((fn) => fn(id));
};

/** Optional "listen" button: reads `text` aloud on tap, tap again to stop. */
export default function SpeakButton({ text, label = 'Read question aloud' }) {
  const id = useId();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const onChange = (active) => setSpeaking(active === id);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
      if (current === id) {
        setCurrent(null);
        stopSpeaking();
      }
    };
  }, [id]);

  const toggle = async () => {
    if (speaking) {
      setCurrent(null);
      stopSpeaking();
      return;
    }
    setCurrent(id);
    try {
      await speak(text);
    } catch {
      // Interrupted or no voice available.
    } finally {
      if (current === id) setCurrent(null);
    }
  };

  return (
    <button
      type="button"
      className={speaking ? 'speak-btn speak-btn--on' : 'speak-btn'}
      onClick={toggle}
      aria-label={speaking ? 'Stop reading' : label}
      aria-pressed={speaking}
      title={speaking ? 'Stop reading' : label}
    >
      {speaking ? '■' : '🔊'}
    </button>
  );
}
