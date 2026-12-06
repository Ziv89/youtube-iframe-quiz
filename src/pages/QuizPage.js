import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { describeTrigger, useSession } from '../context/SessionContext';
import QuestionField from '../components/QuestionField';
import { createQuestionnaire, isAnswered, isCorrect, loadQuestionnaire } from '../services/questionnaireService';
import { trackQuizResult } from '../services/analytics';

function loadSafe() {
  try {
    return loadQuestionnaire();
  } catch {
    return createQuestionnaire();
  }
}

function formatTime(ms) {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// Flow: the user's own Build-page questions, all on one screen, with a countdown.
// Answering every required question, and getting every question that has a correct
// answer right, unlocks the next videos. Wrong answers can be fixed and resubmitted. If time runs out
// first, a due quiz stays due and can be retried. It can also be started early.
export default function QuizPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { quizPending, settings, completeQuiz } = useSession();

  const [{ title, description, questions, timeLimitMinutes }] = useState(loadSafe);
  const startDeadline = () => (timeLimitMinutes ? Date.now() + timeLimitMinutes * 60000 : null);

  const [answers, setAnswers] = useState({});
  const [wrongIds, setWrongIds] = useState([]); // marked on submit, cleared per question when changed
  const [deadline, setDeadline] = useState(startDeadline);
  const [now, setNow] = useState(Date.now);
  const [result, setResult] = useState(null); // null | 'passed' | 'failed'
  const [startedEarly, setStartedEarly] = useState(false);

  const active = quizPending || startedEarly;
  const running = active && !result && questions.length > 0;
  const remaining = deadline ? Math.max(0, deadline - now) : null;
  const missing = questions.filter((q) => q.required && !isAnswered(answers[q.id])).length;
  const returnTo = location.state?.returnTo || '/';

  const findWrong = () => questions.filter((q) => !isCorrect(q, answers[q.id])).map((q) => q.id);

  const submit = () => {
    if (missing > 0) return;
    const wrong = findWrong();
    setWrongIds(wrong);
    if (wrong.length === 0) finish(false);
  };

  const finish = (timedOut) => {
    const passed = missing === 0 && findWrong().length === 0;
    const answered = questions.filter((q) => isAnswered(answers[q.id])).length;
    completeQuiz(passed);
    trackQuizResult(passed, answered, questions.length, timedOut);
    setResult(passed ? 'passed' : 'failed');
  };

  const retry = () => {
    setStartedEarly(true);
    setAnswers({});
    setWrongIds([]);
    setResult(null);
    setDeadline(startDeadline());
    setNow(Date.now());
  };

  useEffect(() => {
    if (!running || !deadline) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running, deadline]);

  // Time's up: submit whatever was answered.
  useEffect(() => {
    if (running && remaining === 0) finish(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, remaining]);

  // Nothing owed and no result to show.
  if (!active && !result) {
    return (
      <main className="page quiz">
        <div className="card center">
          <h2>No quiz right now</h2>
          <p className="muted">A quiz appears after every {describeTrigger(settings)}.</p>
          <button className="btn" onClick={retry}>Start quiz now</button>
          <Link to="/" className="btn btn--ghost">Browse videos</Link>
        </div>
      </main>
    );
  }

  if (result) {
    const passed = result === 'passed';
    return (
      <main className="page quiz">
        <div className="card center">
          <h2>{passed ? 'Unlocked!' : "Time's up"}</h2>
          <p className="muted">
            {passed
              ? `Next quiz after ${describeTrigger(settings)}.`
              : 'Some questions were not answered correctly in time. Try again.'}
          </p>
          {passed ? (
            <button className="btn" onClick={() => navigate(returnTo)}>Keep watching</button>
          ) : (
            <button className="btn" onClick={retry}>Try again</button>
          )}
        </div>
      </main>
    );
  }

  if (questions.length === 0) {
    return (
      <main className="page quiz">
        <div className="card center">
          <h2>No questions yet</h2>
          <p className="muted">Add your own questions on the Build page and they will appear here.</p>
          <Link to="/builder" className="btn">Build questions</Link>
          <button
            className="btn btn--ghost"
            onClick={() => {
              completeQuiz(true);
              navigate(returnTo);
            }}
          >
            Skip for now
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="page quiz">
      <div className="quiz__head">
        <h2 className="quiz__question">{title || 'Quiz time'}</h2>
        {remaining !== null && (
          <span className={remaining < 60000 ? 'pill pill--alert timer' : 'pill timer'} role="timer" aria-label="Time left">
            {formatTime(remaining)}
          </span>
        )}
      </div>
      {deadline && (
        <div className="progress">
          <div style={{ width: `${(remaining / (timeLimitMinutes * 60000)) * 100}%` }} />
        </div>
      )}

      <form
        className="card quiz__form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {description && <p className="muted">{description}</p>}
        {questions.map((q, i) => (
          <QuestionField
            key={q.id}
            question={q}
            index={i}
            value={answers[q.id]}
            wrong={wrongIds.includes(q.id)}
            onChange={(v) => {
              setAnswers((a) => ({ ...a, [q.id]: v }));
              setWrongIds((ids) => ids.filter((id) => id !== q.id));
            }}
          />
        ))}
        {wrongIds.length > 0 && (
          <p className="error" role="alert">
            {wrongIds.length === 1 ? '1 answer is' : `${wrongIds.length} answers are`} not correct. Fix and submit again.
          </p>
        )}
        <button type="submit" className="btn" disabled={missing > 0}>
          {missing > 0 ? `${missing} required left` : 'Submit'}
        </button>
      </form>
    </main>
  );
}
