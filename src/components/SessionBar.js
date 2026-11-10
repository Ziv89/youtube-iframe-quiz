import { Link, NavLink } from 'react-router-dom';
import { useSession } from '../context/SessionContext';

// Top bar: app name, how much is left before the next quiz.
export default function SessionBar() {
  const { videosSinceQuiz, quizPending, videosLeft, minutesLeft, settings } = useSession();
  const byTime = settings.trigger === 'time';

  return (
    <header className="session-bar">
      <Link to="/" className="brand">
        Quiz<span>Tube</span>
      </Link>

      <nav className="session-bar__nav" aria-label="Main navigation">
        <NavLink to="/" end>Watch</NavLink>
        <NavLink to="/builder">Build</NavLink>
      </nav>

      <div className="session-bar__status">
        {!byTime && (
          <div className="dots" aria-label={`${videosSinceQuiz} of ${settings.videosPerQuiz} videos watched`}>
            {Array.from({ length: settings.videosPerQuiz }).map((_, i) => (
              <span key={i} className={i < videosSinceQuiz ? 'dot dot--on' : 'dot'} />
            ))}
          </div>
        )}
        {quizPending ? (
          <Link to="/quiz" className="pill pill--alert">Quiz due</Link>
        ) : (
          <span className="pill">{byTime ? `${minutesLeft} min left` : `${videosLeft} left`}</span>
        )}
        <Link to="/stats" className="icon-btn" aria-label="Settings and stats">≡</Link>
      </div>
    </header>
  );
}
