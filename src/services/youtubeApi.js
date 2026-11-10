import { CONFIG } from '../config';

// Thin wrapper around the YouTube Data API v3 (browse/search only).
// Quota tip: search.list costs 100 units, videos.list costs 1 unit.
// The default daily quota is small, so results are cached in memory below.

const BASE = 'https://www.googleapis.com/youtube/v3';
const cache = new Map();

async function get(path, params) {
  if (!CONFIG.YOUTUBE_API_KEY) {
    throw new Error('Missing YouTube API key. Add REACT_APP_YOUTUBE_API_KEY to your .env file and restart.');
  }
  const qs = new URLSearchParams({ ...params, key: CONFIG.YOUTUBE_API_KEY });
  const url = `${BASE}/${path}?${qs}`;
  if (cache.has(url)) return cache.get(url);

  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `YouTube API error ${res.status}`);
  }
  cache.set(url, data);
  return data;
}

// Normalise API items into a small shape the UI uses.
function toVideo(item) {
  const id = typeof item.id === 'string' ? item.id : item.id?.videoId;
  const s = item.snippet || {};
  return {
    id,
    title: s.title,
    channel: s.channelTitle,
    thumbnail: s.thumbnails?.medium?.url || s.thumbnails?.default?.url,
    publishedAt: s.publishedAt,
  };
}

/** Popular videos in the configured region – cheap (1 unit). */
export async function getTrending(maxResults = 20) {
  const data = await get('videos', {
    part: 'snippet',
    chart: 'mostPopular',
    regionCode: CONFIG.REGION_CODE,
    maxResults,
  });
  return data.items.map(toVideo);
}

/** Search videos by text – expensive (100 units), so it's cached. */
export async function searchVideos(query, maxResults = 20) {
  const data = await get('search', {
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true', // only videos that can play in our player
    safeSearch: 'moderate',
    q: query,
    maxResults,
  });
  return data.items.map(toVideo).filter((v) => v.id);
}

/** Details for a single video (title/channel for the watch page). */
export async function getVideo(id) {
  const data = await get('videos', { part: 'snippet', id });
  return data.items?.[0] ? toVideo(data.items[0]) : null;
}
