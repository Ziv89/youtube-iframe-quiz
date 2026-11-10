import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CONFIG } from '../config';

// Holds the "gate" state: how much was watched since the last quiz
// and whether a quiz is due.
// Persisted to localStorage so closing the app doesn't skip a pending quiz.

const STORAGE_KEY = 'quiztube.session.v1';

export const VIDEO_COUNT_OPTIONS = [1, 2, 3, 4, 5, 10];
export const WATCH_MINUTE_OPTIONS = [1, 2, 3, 5, 10, 15, 20, 30, 60];

const defaultSettings = {
  // 'videos' = quiz every `videosPerQuiz` videos, 'time' = quiz every `minutesPerQuiz` minutes watched.
  trigger: 'videos',
  videosPerQuiz: CONFIG.VIDEOS_PER_QUIZ,
  minutesPerQuiz: CONFIG.WATCH_MINUTES_PER_QUIZ,
};

const initialState = {
  videosSinceQuiz: 0,
  watchSecondsSinceQuiz: 0,
  quizPending: false,
  quizzesPassed: 0,
  quizzesFailed: 0,
  totalVideos: 0,
  totalWatchSeconds: 0,
  lastActive: Date.now(),
  settings: defaultSettings,
};

function cleanSettings(saved = {}) {
  return {
    trigger: saved.trigger === 'time' ? 'time' : 'videos',
    videosPerQuiz: VIDEO_COUNT_OPTIONS.includes(saved.videosPerQuiz) ? saved.videosPerQuiz : defaultSettings.videosPerQuiz,
    minutesPerQuiz: WATCH_MINUTE_OPTIONS.includes(saved.minutesPerQuiz) ? saved.minutesPerQuiz : defaultSettings.minutesPerQuiz,
  };
}

/** Has the user watched enough (by their chosen rule) to owe a quiz? */
function isDue(s) {
  return s.settings.trigger === 'time'
    ? s.watchSecondsSinceQuiz >= s.settings.minutesPerQuiz * 60
    : s.videosSinceQuiz >= s.settings.videosPerQuiz;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return initialState;
    const state = {};
    for (const key of Object.keys(initialState)) state[key] = saved[key] ?? initialState[key];
    state.settings = cleanSettings(saved.settings);
    const awayMinutes = (Date.now() - (state.lastActive || 0)) / 60000;
    if (awayMinutes > CONFIG.SESSION_RESET_MINUTES && !state.quizPending) {
      // New session: the counters restart, but a pending quiz is still owed.
      return { ...state, videosSinceQuiz: 0, watchSecondsSinceQuiz: 0 };
    }
    return state;
  } catch {
    return initialState;
  }
}

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [state, setState] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable – app still works in memory */
    }
  }, [state]);

  /** Call every time a video starts playing (replays of the same video count too). */
  const registerVideoWatched = useCallback(() => {
    setState((s) => {
      if (s.quizPending) return s;
      const next = {
        ...s,
        videosSinceQuiz: s.videosSinceQuiz + 1,
        totalVideos: s.totalVideos + 1,
        lastActive: Date.now(),
      };
      return { ...next, quizPending: isDue(next) };
    });
  }, []);

  /** Call once per second of actual playback. */
  const addWatchTime = useCallback((seconds) => {
    setState((s) => {
      if (s.quizPending) return s;
      const next = {
        ...s,
        watchSecondsSinceQuiz: s.watchSecondsSinceQuiz + seconds,
        totalWatchSeconds: s.totalWatchSeconds + seconds,
        lastActive: Date.now(),
      };
      return { ...next, quizPending: isDue(next) };
    });
  }, []);

  /** Call when a quiz is finished. */
  const completeQuiz = useCallback((passed) => {
    setState((s) => {
      if (!passed) {
        // Failed (time ran out): a due quiz stays due, try again.
        return { ...s, quizzesFailed: s.quizzesFailed + 1, lastActive: Date.now() };
      }
      return {
        ...s,
        quizPending: false,
        videosSinceQuiz: 0,
        watchSecondsSinceQuiz: 0,
        quizzesPassed: s.quizzesPassed + 1,
        lastActive: Date.now(),
      };
    });
  }, []);

  /** Change when quizzes appear (Settings screen). */
  const updateSettings = useCallback((changes) => {
    setState((s) => {
      const next = { ...s, settings: cleanSettings({ ...s.settings, ...changes }) };
      return { ...next, quizPending: s.quizPending || isDue(next) };
    });
  }, []);

  const touch = useCallback(() => setState((s) => ({ ...s, lastActive: Date.now() })), []);

  /** Dev helper – wipe progress (keeps settings). */
  const resetSession = useCallback(
    () => setState((s) => ({ ...initialState, settings: s.settings, lastActive: Date.now() })),
    []
  );

  const { settings } = state;
  const value = {
    ...state,
    videosLeft: Math.max(0, settings.videosPerQuiz - state.videosSinceQuiz),
    minutesLeft: Math.max(0, Math.ceil(settings.minutesPerQuiz - state.watchSecondsSinceQuiz / 60)),
    registerVideoWatched,
    addWatchTime,
    completeQuiz,
    updateSettings,
    touch,
    resetSession,
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/** Short human text for the current rule, e.g. "3 videos" or "5 minutes of watching". */
export function describeTrigger(settings) {
  return settings.trigger === 'time'
    ? `${settings.minutesPerQuiz} minute${settings.minutesPerQuiz === 1 ? '' : 's'} of watching`
    : `${settings.videosPerQuiz} video${settings.videosPerQuiz === 1 ? '' : 's'}`;
}
