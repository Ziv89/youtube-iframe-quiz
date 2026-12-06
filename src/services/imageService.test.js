import { cleanQuestionImage } from './imageService';

test('keeps Firebase Storage and local images, drops anything else', () => {
  const url = 'https://firebasestorage.googleapis.com/v0/b/demo/o/x.jpg?alt=media';
  expect(cleanQuestionImage({ src: url, alt: 'Fox', storagePath: 'question-images/u/x.jpg' }))
    .toEqual({ src: url, alt: 'Fox', storagePath: 'question-images/u/x.jpg' });
  expect(cleanQuestionImage({ src: 'data:image/jpeg;base64,AA', storagePath: 'ignored' }))
    .toEqual({ src: 'data:image/jpeg;base64,AA', alt: '' });
  expect(cleanQuestionImage({ src: 'https://evil.example/x.jpg' })).toBeNull();
  expect(cleanQuestionImage({ src: 'javascript:alert(1)' })).toBeNull();
  expect(cleanQuestionImage(null)).toBeNull();
});
