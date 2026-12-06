import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { ensureSignedIn, storage, storageEnabled } from '../firebase';

// Uploaded question images are resized in the browser, then stored in
// Firebase Storage under question-images/{uid}/. The questionnaire only keeps
// the download URL. Without Firebase configured they fall back to a small
// data URL kept in localStorage (the ~5 MB browser limit applies).
//
// Saved shape: { src, alt, storagePath? }. storagePath is set for Storage uploads.

export const MAX_IMAGE_SIDE = 1024; // px, longest side after resizing
export const MAX_UPLOAD_MB = 15; // reject anything bigger before even decoding it
const JPEG_QUALITY = 0.82;
const STORAGE_FOLDER = 'question-images';
const STORAGE_URL_PREFIX = 'https://firebasestorage.googleapis.com/';

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This file is not an image the browser can open.'));
    img.src = src;
  });
}

/** Draws the file onto a canvas no larger than MAX_IMAGE_SIDE. */
async function resizeToCanvas(file) {
  const img = await loadImage(await readAsDataUrl(file));
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // transparent PNGs would otherwise turn black as JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasToJpegBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be converted.'))),
      'image/jpeg',
      JPEG_QUALITY
    );
  });
}

function friendlyUploadError(error) {
  const code = error?.code || '';
  if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
    return 'Image upload is not set up: enable Anonymous sign-in in Firebase Authentication.';
  }
  if (code === 'storage/unauthorized') return 'Firebase Storage refused the upload. Check the Storage security rules.';
  if (code === 'storage/quota-exceeded') return 'Firebase Storage is full.';
  if (code === 'auth/network-request-failed' || code === 'storage/retry-limit-exceeded' || !navigator.onLine) {
    return 'Could not upload the image – check your internet connection and try again.';
  }
  return 'The image could not be uploaded. Please try again.';
}

/** Resolves to `{ src, alt, storagePath? }` ready to store on a question. */
export async function imageFileToQuestionImage(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP, GIF…).');
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`That image is larger than ${MAX_UPLOAD_MB} MB.`);
  }

  const canvas = await resizeToCanvas(file);
  const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();

  if (!storageEnabled) {
    return { src: canvas.toDataURL('image/jpeg', JPEG_QUALITY), alt };
  }

  try {
    const blob = await canvasToJpegBlob(canvas);
    const uid = await ensureSignedIn();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const storagePath = `${STORAGE_FOLDER}/${uid}/${id}.jpg`;
    const objectRef = ref(storage, storagePath);
    await uploadBytes(objectRef, blob, { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' });
    return { src: await getDownloadURL(objectRef), alt, storagePath };
  } catch (error) {
    throw new Error(friendlyUploadError(error));
  }
}

/** Removes an uploaded image from Firebase Storage. Best effort – never throws. */
export async function deleteQuestionImage(image) {
  if (!image?.storagePath || !storageEnabled) return;
  try {
    await ensureSignedIn();
    await deleteObject(ref(storage, image.storagePath));
  } catch {
    /* already gone, offline or not ours – leaving an orphan file is harmless */
  }
}

/** Keeps only safe, well-formed image data from saved JSON. */
export function cleanQuestionImage(image) {
  if (!image || typeof image.src !== 'string') return null;
  const isLocal = image.src.startsWith('data:image/');
  const isStorage = image.src.startsWith(STORAGE_URL_PREFIX);
  if (!isLocal && !isStorage) return null;
  const cleaned = { src: image.src, alt: typeof image.alt === 'string' ? image.alt : '' };
  if (isStorage && typeof image.storagePath === 'string') cleaned.storagePath = image.storagePath;
  return cleaned;
}
