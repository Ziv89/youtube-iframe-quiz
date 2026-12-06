import { act, renderHook } from '@testing-library/react';
import { SessionProvider, useSession } from './SessionContext';

beforeEach(() => {
  localStorage.clear();
});

const setup = () => renderHook(() => useSession(), { wrapper: SessionProvider });

test('by default a quiz is due after 3 videos, replays included', () => {
  const { result } = setup();
  act(() => result.current.registerVideoWatched());
  act(() => result.current.registerVideoWatched());
  expect(result.current.quizPending).toBe(false);
  act(() => result.current.registerVideoWatched());
  expect(result.current.quizPending).toBe(true);
});

test('watch-time rule: quiz is due after the chosen minutes of playback', () => {
  const { result } = setup();
  act(() => result.current.updateSettings({ trigger: 'time', minutesPerQuiz: 5 }));
  act(() => result.current.addWatchTime(299));
  expect(result.current.quizPending).toBe(false);
  expect(result.current.minutesLeft).toBe(1);
  act(() => result.current.addWatchTime(1));
  expect(result.current.quizPending).toBe(true);

  act(() => result.current.completeQuiz(true));
  expect(result.current.quizPending).toBe(false);
  expect(result.current.watchSecondsSinceQuiz).toBe(0);
});

test('videos do not trigger a quiz in watch-time mode', () => {
  const { result } = setup();
  act(() => result.current.updateSettings({ trigger: 'time' }));
  for (let i = 0; i < 5; i++) act(() => result.current.registerVideoWatched());
  expect(result.current.quizPending).toBe(false);
});
