import { TextToSpeech } from '@capacitor-community/text-to-speech';

const CHOICE_TYPES = ['single_choice', 'multiple_choice', 'dropdown'];

/** Hebrew text gets a Hebrew voice; everything else is read in English. */
export function detectLang(text) {
  return /[֐-׿]/.test(text) ? 'he-IL' : 'en-US';
}

/** The words read for one question: title, description, then the answer options. */
export function questionSpeechText(question, index) {
  const parts = [question.title || `Question ${index + 1}`];
  if (question.description) parts.push(question.description);
  if (CHOICE_TYPES.includes(question.type) && question.options.length) {
    parts.push(question.options.join(', '));
  }
  return parts.join('. ');
}

/** Reads text aloud, stopping anything already being read. Resolves when it finishes or is stopped. */
export async function speak(text) {
  await stopSpeaking();
  await TextToSpeech.speak({ text, lang: detectLang(text), rate: 1.0 });
}

export async function stopSpeaking() {
  try {
    await TextToSpeech.stop();
  } catch {
    // Nothing was playing.
  }
}
