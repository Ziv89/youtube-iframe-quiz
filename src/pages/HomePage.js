import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import { getTrending, searchVideos } from '../services/youtubeApi';

// Browse screen: trending by default, search results when ?q= is set.
export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const [input, setInput] = useState(query);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    (query ? searchVideos(query) : getTrending())
      .then((v) => alive && setVideos(v))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [query]);

  const onSubmit = (e) => {
    e.preventDefault();
    const q = input.trim();
    setParams(q ? { q } : {});
  };

  return (
    <main className="page">
      <form className="search" onSubmit={onSubmit}>
        <input
          type="search"
          placeholder="Search YouTube"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      <h2 className="section-title">{query ? `Results for “${query}”` : 'Trending'}</h2>

      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && videos.length === 0 && <p className="muted">No videos found.</p>}

      <div className="video-grid">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
      </div>
    </main>
  );
}
