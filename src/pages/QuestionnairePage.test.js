import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import QuestionnairePage from './QuestionnairePage';

// jsdom has no canvas or network, so resizing + the Firebase upload are faked.
const mockDeleted = [];
const mockUrl = 'https://firebasestorage.googleapis.com/v0/b/demo/o/question-images%2Fu1%2Ffox.jpg?alt=media';
jest.mock('../services/imageService', () => ({
  ...jest.requireActual('../services/imageService'),
  imageFileToQuestionImage: async (file) => ({
    src: mockUrl,
    alt: file.name.replace(/\..*$/, ''),
    storagePath: 'question-images/u1/fox.jpg',
  }),
  deleteQuestionImage: async (image) => {
    mockDeleted.push(image.storagePath);
  },
}));

beforeEach(() => {
  localStorage.clear();
  mockDeleted.length = 0;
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

test('uploads an image to a question, shows it in preview and saves it', async () => {
  render(<QuestionnairePage />);
  fireEvent.click(screen.getByRole('button', { name: /add your first question/i }));
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'What animal is this?' } });

  const file = new File(['x'], 'red-fox.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Upload image'), { target: { files: [file] } });

  expect(await screen.findByRole('img', { name: 'red-fox' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Image description'), { target: { value: 'A red fox in snow' } });

  await waitFor(() => {
    const saved = JSON.parse(localStorage.getItem('quiztube.questionnaire.v1'));
    expect(saved.questions[0].image).toEqual({ src: mockUrl, alt: 'A red fox in snow', storagePath: 'question-images/u1/fox.jpg' });
  });

  fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
  expect(screen.getByRole('img', { name: 'A red fox in snow' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Back to editor' }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove image' }));
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(mockDeleted).toEqual(['question-images/u1/fox.jpg']);
});

test('a Storage image shared with a duplicate is only deleted when no question uses it', async () => {
  render(<QuestionnairePage />);
  fireEvent.click(screen.getByRole('button', { name: /add your first question/i }));
  fireEvent.change(screen.getByLabelText('Upload image'), {
    target: { files: [new File(['x'], 'fox.png', { type: 'image/png' })] },
  });
  await screen.findByRole('img', { name: 'fox' });
  fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

  fireEvent.click(within(screen.getAllByRole('article')[0]).getByRole('button', { name: 'Delete' }));
  expect(mockDeleted).toEqual([]);
  fireEvent.click(within(screen.getAllByRole('article')[0]).getByRole('button', { name: 'Delete' }));
  expect(mockDeleted).toEqual(['question-images/u1/fox.jpg']);
});

test('marks correct options and keeps the mark when options are removed', () => {
  const saved = () => JSON.parse(localStorage.getItem('quiztube.questionnaire.v1')).questions[0];
  render(<QuestionnairePage />);
  fireEvent.click(screen.getByRole('button', { name: /add your first question/i }));
  fireEvent.change(screen.getByLabelText(/Correct answers/), { target: { value: 'fox\nred fox' } });
  expect(saved().acceptedAnswers).toEqual(['fox', 'red fox']);

  fireEvent.change(screen.getByLabelText('Response type'), { target: { value: 'multiple_choice' } });
  fireEvent.click(screen.getByRole('button', { name: /add option/i }));
  fireEvent.click(screen.getByLabelText('Mark option 2 as correct'));
  fireEvent.click(screen.getByLabelText('Mark option 3 as correct'));
  fireEvent.click(screen.getByRole('button', { name: 'Remove option 1' }));
  expect(saved().correctOptions).toEqual([0, 1]);

  fireEvent.change(screen.getByLabelText('Response type'), { target: { value: 'single_choice' } });
  expect(saved().correctOptions).toEqual([0]);
  fireEvent.click(screen.getByRole('button', { name: 'Clear correct answer' }));
  expect(saved().correctOptions).toEqual([]);
});
