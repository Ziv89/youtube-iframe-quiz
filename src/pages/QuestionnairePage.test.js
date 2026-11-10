import { fireEvent, render, screen, within } from '@testing-library/react';
import QuestionnairePage from './QuestionnairePage';

beforeEach(() => {
  localStorage.clear();
});

test('creates, edits, reorders, duplicates and saves questionnaire questions', () => {
  render(<QuestionnairePage />);

  fireEvent.click(screen.getByRole('button', { name: /add your first question/i }));
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'What should we improve?' } });
  fireEvent.change(screen.getByLabelText('Response type'), { target: { value: 'single_choice' } });

  const option = screen.getByRole('textbox', { name: 'Option 1' });
  fireEvent.change(option, { target: { value: 'The onboarding' } });
  fireEvent.click(screen.getByRole('button', { name: /add option/i }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Option 3' }), { target: { value: 'Something else' } });
  fireEvent.click(screen.getByLabelText('Required'));

  fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

  expect(screen.getByDisplayValue('What should we improve?')).toBeInTheDocument();
  expect(screen.getByDisplayValue('What should we improve? (copy)')).toBeInTheDocument();
  expect(screen.getAllByLabelText('Required').filter((input) => input.checked)).toHaveLength(2);

  fireEvent.click(screen.getByRole('button', { name: 'Move question 2 up' }));
  const saved = JSON.parse(localStorage.getItem('quiztube.questionnaire.v1'));
  expect(saved.questions).toHaveLength(2);
  expect(saved.questions[0].title).toBe('What should we improve? (copy)');
  expect(saved.questions[1].options).toEqual(['The onboarding', 'Option 2', 'Something else']);
  expect(saved.questions[1].required).toBe(true);
  expect(saved.questions[1].audio).toBeNull();
});

test('preview renders question types and returns to the editor', () => {
  render(<QuestionnairePage />);
  fireEvent.click(screen.getByRole('button', { name: /add your first question/i }));
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'How was it?' } });
  fireEvent.change(screen.getByLabelText('Response type'), { target: { value: 'rating' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

  expect(screen.getByRole('heading', { name: 'Untitled questionnaire' })).toBeInTheDocument();
  expect(screen.getByText('How was it?')).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Rate from 1 to 5' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back to editor' }));
  expect(screen.getByLabelText('Question')).toHaveValue('How was it?');
});

test('moves and deletes questions', () => {
  render(<QuestionnairePage />);
  fireEvent.click(screen.getByRole('button', { name: /add your first question/i }));
  fireEvent.click(screen.getByRole('button', { name: /\+ Add question/ }));
  fireEvent.change(screen.getAllByLabelText('Question')[1], { target: { value: 'Second question' } });
  fireEvent.click(screen.getByRole('button', { name: 'Move question 2 up' }));

  const questionInputs = screen.getAllByLabelText('Question');
  expect(questionInputs[0]).toHaveValue('Second question');

  const secondCard = screen.getAllByRole('article')[1];
  fireEvent.click(within(secondCard).getByRole('button', { name: 'Delete' }));
  expect(screen.getAllByRole('article')).toHaveLength(1);
});
