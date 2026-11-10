import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { SessionProvider } from './context/SessionContext';
import SessionBar from './components/SessionBar';
import HomePage from './pages/HomePage';
import WatchPage from './pages/WatchPage';
import QuizPage from './pages/QuizPage';
import StatsPage from './pages/StatsPage';
import QuestionnairePage from './pages/QuestionnairePage';
import './App.css';

function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <div className="app">
          <SessionBar />
          <Routes>
            <Route path="/" element={<HomePage />} />
            {/* key forces a fresh player + gate check for every new video */}
            <Route path="/watch/:videoId" element={<WatchRoute />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/builder" element={<QuestionnairePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </SessionProvider>
  );
}

function WatchRoute() {
  const { videoId } = useParams();
  return <WatchPage key={videoId} />;
}

export default App;
