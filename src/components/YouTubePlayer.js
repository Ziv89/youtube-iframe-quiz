import { useEffect, useRef } from 'react';

// Wraps YouTube's official IFrame Player API (no extra npm package needed).
// Calls `onCounted()` as soon as the video starts playing, so quitting early
// still counts. After the video ends, playing it again counts again.
// Calls `onWatchSecond(position)` once per second of actual playback.
// `start` (seconds) resumes a video part-way, e.g. after a quiz interrupted it.
//
// Policy reminder: don't draw anything ON TOP of the player and don't hide its
// controls/branding. The quiz is shown as its own screen between videos.

let apiPromise = null;
function loadIframeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  });
  return apiPromise;
}

export default function YouTubePlayer({ videoId, start = 0, onCounted, onWatchSecond, onEnded }) {
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const countedRef = useRef(false);
  const timerRef = useRef(null);

  // Keep latest callbacks without re-creating the player.
  const cbRef = useRef({ onCounted, onWatchSecond, onEnded });
  cbRef.current = { onCounted, onWatchSecond, onEnded };
  const startRef = useRef(start);

  useEffect(() => {
    let cancelled = false;
    countedRef.current = false;

    const markCounted = () => {
      if (countedRef.current) return;
      countedRef.current = true;
      cbRef.current.onCounted?.();
    };

    const tick = () => {
      const p = playerRef.current;
      if (p && typeof p.getCurrentTime === 'function') cbRef.current.onWatchSecond?.(p.getCurrentTime());
    };

    loadIframeApi().then((YT) => {
      if (cancelled || !containerRef.current) return;
      // The API replaces this element with an <iframe>.
      const mount = document.createElement('div');
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(mount);

      playerRef.current = new YT.Player(mount, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          playsinline: 1,
          rel: 0,
          start: Math.floor(startRef.current) || undefined,
          // Identify the app to YouTube (required by their embed policy).
          origin: window.location.origin,
          widget_referrer: window.location.origin,
        },
        events: {
          onStateChange: (e) => {
            clearInterval(timerRef.current);
            if (e.data === YT.PlayerState.PLAYING) {
              markCounted();
              timerRef.current = setInterval(tick, 1000);
            }
            if (e.data === YT.PlayerState.ENDED) {
              countedRef.current = false; // a replay is a new view
              cbRef.current.onEnded?.();
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      clearInterval(timerRef.current);
      try {
        playerRef.current?.destroy?.();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
    };
  }, [videoId]);

  return (
    <div className="player-frame">
      <div ref={containerRef} className="player-mount" />
    </div>
  );
}
