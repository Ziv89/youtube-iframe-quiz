import { CONFIG } from '../config';
import { cleanQuestionImage } from './imageService';

export const QUESTION_TYPES = {
  short_text: { label: 'Short answer', icon: 'Aa' },
  long_text: { label: 'Long answer', icon: '¶' },
  single_choice: { label: 'Multiple choice', icon: '◉' },
  multiple_choice: { label: 'Checkboxes', icon: '☑' },
  dropdown: { label: 'Dropdown', icon: '▾' },
  rating: { label: 'Rating scale', icon: '☆' },
};

// Minutes allowed to answer the quiz; 0 = no time limit.
export const TIME_LIMIT_OPTIONS = [0, 1, 2, 3, 5, 10, 15, 30];

const STORAGE_KEY = 'quiztube.questionnaire.v1';

/**
 * `image` is an optional picture the question is about: { src: dataUrl, alt }.
 *
 * Question audio is optional and intentionally has no editor yet.
 * Supported future values:
 * { mode: 'upload', url, mimeType, filename } or
 * { mode: 'tts', text, voice, locale }.
 */
export function createQuestion(type = 'short_text') {
  const isChoice = ['single_choice', 'multiple_choice', 'dropdown'].includes(type);
  return {
    id: `question-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: QUESTION_TYPES[type] ? type : 'short_text',
    title: 'Untitled question',
    description: '',
    required: false,
    options: isChoice ? ['Option 1', 'Option 2'] : [],
    ratingScale: 5,
    // Optional answer key: option indexes (choice types) or accepted texts (short answer).
    correctOptions: [],
    acceptedAnswers: [],
    image: null,
    audio: null,
  };
}

export function createQuestionnaire() {
  return {
    id: 'my-questionnaire',
    title: 'Untitled questionnaire',
    description: '',
    questions: [],
    timeLimitMinutes: CONFIG.DEFAULT_QUIZ_MINUTES,
    updatedAt: new Date().toISOString(),
  };
}

function cleanCorrectOptions(question) {
  if (!Array.isArray(question?.correctOptions) || !Array.isArray(question.options)) return [];
  const valid = question.correctOptions.filter((i) => Number.isInteger(i) && i >= 0 && i < question.options.length);
  return question.type === 'multiple_choice' ? valid : valid.slice(0, 1);
}

export function loadQuestionnaire() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return createQuestionnaire();

  const parsed = JSON.parse(saved);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.questions)) {
    throw new Error('Saved questionnaire data is invalid.');
  }
  return {
    ...createQuestionnaire(),
    ...parsed,
    title: typeof parsed.title === 'string' ? parsed.title : '',
    description: typeof parsed.description === 'string' ? parsed.description : '',
    timeLimitMinutes: TIME_LIMIT_OPTIONS.includes(parsed.timeLimitMinutes)
      ? parsed.timeLimitMinutes
      : CONFIG.DEFAULT_QUIZ_MINUTES,
    questions: parsed.questions.map((question) => ({
      ...createQuestion(question?.type),
      ...question,
      id: question?.id || createQuestion().id,
      type: QUESTION_TYPES[question?.type] ? question.type : 'short_text',
      title: typeof question?.title === 'string' ? question.title : '',
      description: typeof question?.description === 'string' ? question.description : '',
      required: Boolean(question?.required),
      options: Array.isArray(question?.options) ? question.options.filter((option) => typeof option === 'string') : [],
      ratingScale: [3, 5, 7, 10].includes(question?.ratingScale) ? question.ratingScale : 5,
      correctOptions: cleanCorrectOptions(question),
      acceptedAnswers: Array.isArray(question?.acceptedAnswers)
        ? question.acceptedAnswers.filter((text) => typeof text === 'string')
        : [],
      image: cleanQuestionImage(question?.image),
      audio: question?.audio || null,
    })),
  };
}

export function saveQuestionnaire(questionnaire) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    ...questionnaire,
    updatedAt: new Date().toISOString(),
  }));
}

/** True when `answer` is a real response: non-blank text, a picked option or a rating. */
export function isAnswered(answer) {
  if (Array.isArray(answer)) return answer.length > 0;
  if (typeof answer === 'string') return answer.trim() !== '';
  return answer !== undefined && answer !== null;
}

const normalizeText = (text) => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

/** True when the question has a correct answer defined on the Build page. */
export function hasAnswerKey(question) {
  if (question.type === 'short_text') return question.acceptedAnswers.some((text) => text.trim() !== '');
  return ['single_choice', 'multiple_choice', 'dropdown'].includes(question.type) && question.correctOptions.length > 0;
}

/** Checks an answer. No key, or an optional question left blank, always passes. */
export function isCorrect(question, answer) {
  if (!hasAnswerKey(question)) return true;
  if (!isAnswered(answer)) return !question.required;
  if (question.type === 'short_text') {
    return question.acceptedAnswers.some((text) => text.trim() !== '' && normalizeText(text) === normalizeText(answer));
  }
  const correct = new Set(question.correctOptions.map((i) => question.options[i]));
  const picked = new Set(Array.isArray(answer) ? answer : [answer]);
  return correct.size === picked.size && [...picked].every((option) => correct.has(option));
}
