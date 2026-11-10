import { Link } from 'react-router-dom';

// Decode HTML entities the Data API returns in titles (&#39; &amp; ...).
function decode(str = '') {
  const el = document.createElement('textarea');
  el.innerHTML = str;
  return el.value;
}

export default function VideoCard({ video }) {
  return (
    <Link to={`/watch/${video.id}`} className="video-card">
      <img src={video.thumbnail} alt="" loading="lazy" />
      <div className="video-card__meta">
        <h3>{decode(video.title)}</h3>
        <p>{decode(video.channel)}</p>
      </div>
    </Link>
  );
}

export { decode };
