import { Link } from 'react-router-dom';
import { useSession, VIDEO_COUNT_OPTIONS, WATCH_MINUTE_OPTIONS } from '../context/SessionContext';

// Settings (when quizzes appear) + progress overview.
export default function StatsPage() {
  const s = useSession();
  const { settings, updateSettings } = s;
  const byTime = settings.trigger === 'time';

  const rows = [
    byTime
      ? ['Watched since last quiz', `${Math.floor(s.watchSecondsSinceQuiz / 60)} / ${settings.minutesPerQuiz} min`]
      : ['Videos since last quiz', `${s.videosSinceQuiz} / ${settings.videosPerQuiz}`],
    ['Total videos watched', s.totalVideos],
    ['Total watch time', `${Math.floor(s.totalWatchSeconds / 60)} min`],
    ['Quizzes completed', s.quizzesPassed],
    ['Quizzes timed out', s.quizzesFailed],
  ];

  return (
    <main className="page">
      <h2 className="section-title">When should a quiz appear?</h2>
      <div className="card settings">
        <label className="settings__row">
          <input
            type="radio"
            name="trigger"
            checked={!byTime}
            onChange={() => updateSettings({ trigger: 'videos' })}
          />
          <span>Every</span>
          <select
            className="type-select"
            aria-label="Videos per quiz"
            value={settings.videosPerQuiz}
            onChange={(e) => updateSettings({ trigger: 'videos', videosPerQuiz: Number(e.target.value) })}
          >
            {VIDEO_COUNT_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span>videos</span>
        </label>
        <label className="settings__row">
          <input
            type="radio"
            name="trigger"
            checked={byTime}
            onChange={() => updateSettings({ trigger: 'time' })}
          />
          <span>Every</span>
          <select
            className="type-select"
            aria-label="Minutes of watching per quiz"
            value={settings.minutesPerQuiz}
            onChange={(e) => updateSettings({ trigger: 'time', minutesPerQuiz: Number(e.target.value) })}
          >
            {WATCH_MINUTE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span>minutes of watching</span>
        </label>
        <p className="muted">
          Quiz questions and the time limit to answer are set on the Build page.
        </p>
        <Link to="/builder" className="btn">Edit questions</Link>
      </div>

      <h2 className="section-title">Your progress</h2>
      <div className="card">
        {rows.map(([k, v]) => (
          <div className="stat-row" key={k}>
            <span className="muted">{k}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>

      {process.env.NODE_ENV !== 'production' && (
        <div className="card dev">
          <p className="muted">Developer tools (hidden in production builds)</p>
          <button className="btn btn--ghost" onClick={() => s.registerVideoWatched()}>+1 watched video</button>
          <button className="btn btn--ghost" onClick={() => s.addWatchTime(60)}>+1 minute watched</button>
          <button className="btn btn--ghost" onClick={s.resetSession}>Reset session</button>
        </div>
      )}
    </main>
  );
}
