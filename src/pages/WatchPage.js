import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import YouTubePlayer from '../components/YouTubePlayer';
import { decode } from '../components/VideoCard';
import { describeTrigger, useSession } from '../context/SessionContext';
import { getVideo } from '../services/youtubeApi';
import { trackVideoCounted } from '../services/analytics';

export default function WatchPage() {
  const { videoId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const {
    quizPending, settings, videosLeft, minutesLeft, registerVideoWatched, addWatchTime,
  } = useSession();
  const [video, setVideo] = useState(null);
  const [ended, setEnded] = useState(false);
  const positionRef = useRef(0);

  // ?t=123 → coming back after a quiz interrupted this video: continue, don't count it again.
  const resumeAt = Number(params.get('t')) || 0;
  const byTime = settings.trigger === 'time';

  useEffect(() => {
    getVideo(videoId).then(setVideo).catch(() => setVideo(null));
  }, [videoId]);

  // The gate: no watching while a quiz is owed.
  // (Checked on entry only, so in "videos" mode the video that triggers the quiz can finish.)
  const [blockedOnEntry] = useState(quizPending);

  useEffect(() => {
    if (blockedOnEntry) return;
    if (ended) {
      // Video over: quiz if one is due, otherwise back to the main screen.
      navigate(quizPending ? '/quiz' : '/', { state: { returnTo: '/' } });
    } else if (quizPending && byTime) {
      // Watch-time limit reached mid-video: quiz now, then resume where the user was.
      navigate('/quiz', { state: { returnTo: `/watch/${videoId}?t=${Math.floor(positionRef.current)}` } });
    }
  }, [ended, quizPending, byTime, blockedOnEntry, videoId, navigate]);

  if (blockedOnEntry) {
    return <Navigate to="/quiz" replace state={{ returnTo: `/watch/${videoId}${resumeAt ? `?t=${resumeAt}` : ''}` }} />;
  }

  return (
    <main className="page page--watch">
      <YouTubePlayer
        videoId={videoId}
        start={resumeAt}
        onCounted={() => {
          if (resumeAt) return;
          registerVideoWatched();
          trackVideoCounted(videoId);
        }}
        onWatchSecond={(position) => {
          positionRef.current = position;
          addWatchTime(1);
        }}
        onEnded={() => setEnded(true)}
      />

      <section className="watch-info">
        <h1>{video ? decode(video.title) : ' '}</h1>
        {video && <p className="muted">{decode(video.channel)}</p>}

        <div className={quizPending ? 'notice notice--alert' : 'notice'}>
          {quizPending ? (
            <>
              Quiz time! Finish this video, then{' '}
              <button className="link-btn" onClick={() => navigate('/quiz', { state: { returnTo: '/' } })}>
                take the quiz
              </button>{' '}
              to keep watching.
            </>
          ) : byTime ? (
            <>About {minutesLeft} min of watching left before your next quiz ({describeTrigger(settings)}).</>
          ) : (
            <>
              {videosLeft} video{videosLeft === 1 ? '' : 's'} left before your next quiz.
            </>
          )}
        </div>
      </section>
    </main>
  );
}
