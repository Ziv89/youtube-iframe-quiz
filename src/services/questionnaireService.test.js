import { createQuestion, isCorrect } from './questionnaireService';

const make = (type, extra) => ({ ...createQuestion(type), required: true, options: ['A', 'B', 'C'], ...extra });

test('grades each question type', () => {
  for (const type of ['single_choice', 'dropdown']) {
    expect(isCorrect(make(type, { correctOptions: [1] }), 'B')).toBe(true);
    expect(isCorrect(make(type, { correctOptions: [1] }), 'A')).toBe(false);
  }
  const boxes = make('multiple_choice', { correctOptions: [0, 2] });
  expect(isCorrect(boxes, ['C', 'A'])).toBe(true);
  expect(isCorrect(boxes, ['A'])).toBe(false);
  expect(isCorrect(boxes, ['A', 'B', 'C'])).toBe(false);
  expect(isCorrect(make('short_text', { acceptedAnswers: ['', 'Fox'] }), 'fox ')).toBe(true);
});

test('no key accepts anything; optional blanks pass', () => {
  expect(isCorrect(make('single_choice'), 'A')).toBe(true);
  expect(isCorrect(make('short_text', { acceptedAnswers: [' '] }), 'anything')).toBe(true);
  expect(isCorrect(make('short_text', { acceptedAnswers: ['x'], required: false }), undefined)).toBe(true);
  expect(isCorrect(make('short_text', { acceptedAnswers: ['x'] }), undefined)).toBe(false);
});
