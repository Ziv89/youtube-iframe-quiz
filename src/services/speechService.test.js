import { detectLang, questionSpeechText } from './speechService';

test('reads the title, description and options', () => {
  const q = { type: 'single_choice', title: 'Pick one', description: 'Think first', options: ['Red', 'Blue'] };
  expect(questionSpeechText(q, 0)).toBe('Pick one. Think first. Red, Blue');
});

test('falls back to the question number and skips options for text answers', () => {
  expect(questionSpeechText({ type: 'short_text', title: '', options: [] }, 2)).toBe('Question 3');
});

test('picks a Hebrew voice for Hebrew text', () => {
  expect(detectLang('מה למדת?')).toBe('he-IL');
  expect(detectLang('What did you learn?')).toBe('en-US');
});
