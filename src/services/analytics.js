import { getAnalytics, isSupported, logEvent } from 'firebase/analytics';
import { app } from '../firebase';

// Google Analytics for Firebase: open Firebase console → Analytics → Events.
// Everything here fails silently – analytics must never break the app.

let analyticsPromise = null;

function getAnalyticsSafe() {
  if (!analyticsPromise) {
    analyticsPromise =
      app && process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
        ? isSupported().then((ok) => (ok ? getAnalytics(app) : null)).catch(() => null)
        : Promise.resolve(null);
  }
  return analyticsPromise;
}

export async function track(eventName, params = {}) {
  try {
    const analytics = await getAnalyticsSafe();
    if (analytics) logEvent(analytics, eventName, params);
  } catch {
    /* ignore */
  }
}

// Named helpers so event names stay consistent.
export const trackQuizResult = (passed, answered, total, timedOut) =>
  track(passed ? 'quiz_passed' : 'quiz_failed', { answered, total, timed_out: timedOut ? 1 : 0 });

export const trackVideoCounted = (videoId) => track('video_counted', { video_id: videoId });
