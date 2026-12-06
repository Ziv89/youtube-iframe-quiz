import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SessionProvider } from '../context/SessionContext';
import QuizPage from './QuizPage';

function setup({ timeLimitMinutes = 5, quizPending = true, key = {} } = {}) {
  localStorage.setItem('quiztube.session.v1', JSON.stringify({
    videosSinceQuiz: 3, quizPending, lastActive: Date.now(),
  }));
  localStorage.setItem('quiztube.questionnaire.v1', JSON.stringify({
    title: 'Check-in',
    timeLimitMinutes,
    questions: [
      { id: 'a', type: 'short_text', title: 'What did you learn?', required: true, ...key,
        image: { src: 'data:image/jpeg;base64,AAAA', alt: 'Diagram of a leaf' } },
      { id: 'b', type: 'rating', title: 'How focused were you?', ratingScale: 5, required: false },
    ],
  }));
  render(
    <SessionProvider>
      <MemoryRouter><QuizPage /></MemoryRouter>
    </SessionProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

test('shows the Build questions and unlocks once required ones are answered', () => {
  setup();
  expect(screen.getByText('What did you learn?')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Diagram of a leaf' })).toBeInTheDocument();
  expect(screen.getByRole('timer')).toHaveTextContent('5:00');

  const submit = screen.getByRole('button', { name: '1 required left' });
  expect(submit).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'Photosynthesis' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

  expect(screen.getByText('Unlocked!')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('quiztube.session.v1')).quizPending).toBe(false);
});

test('running out of time keeps the quiz due', () => {
  jest.useFakeTimers();
  setup({ timeLimitMinutes: 1 });
  act(() => {
    jest.advanceTimersByTime(61000);
  });

  expect(screen.getByText("Time's up")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('quiztube.session.v1')).quizPending).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByRole('timer')).toHaveTextContent('1:00');
});

test('the quiz can be started before it is due', () => {
  setup({ quizPending: false });
  expect(screen.getByText('No quiz right now')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Start quiz now' }));
  expect(screen.getByText('What did you learn?')).toBeInTheDocument();
});

test('a wrong answer keeps the quiz open until it is corrected', () => {
  setup({ key: { acceptedAnswers: ['Red Fox'] } });
  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'wolf' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(screen.getByText('Not correct. Try again.')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('quiztube.session.v1')).quizPending).toBe(true);

  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: ' red  fox ' } });
  expect(screen.queryByText('Not correct. Try again.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(screen.getByText('Unlocked!')).toBeInTheDocument();
});

test('a wrong answer when time runs out does not unlock', () => {
  jest.useFakeTimers();
  setup({ timeLimitMinutes: 1, key: { acceptedAnswers: ['fox'] } });
  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'wolf' } });
  act(() => {
    jest.advanceTimersByTime(61000);
  });
  expect(screen.getByText("Time's up")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('quiztube.session.v1')).quizPending).toBe(true);
});
