import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { CONFIG } from './config';

// Firebase is optional: without the REACT_APP_FIREBASE_* values in `.env` the app
// still runs, just without analytics, and question images stay on the device.

export const firebaseEnabled = Boolean(CONFIG.FIREBASE.apiKey && CONFIG.FIREBASE.projectId);

export const app = firebaseEnabled ? initializeApp(CONFIG.FIREBASE) : null;

export const storageEnabled = Boolean(app && CONFIG.FIREBASE.storageBucket);
export const storage = storageEnabled ? getStorage(app) : null;
// Not getAuth(): that also loads popup/redirect code, which misbehaves in app WebViews.
export const auth = storageEnabled
  ? initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  : null;

let signInPromise = null;

/**
 * Signs this device in anonymously (once) so Storage rules can tell users apart.
 * Requires Authentication > Sign-in method > Anonymous to be enabled in the console.
 * Resolves to the user's uid.
 */
export function ensureSignedIn() {
  if (!auth) return Promise.reject(new Error('Firebase is not configured.'));
  if (!signInPromise) {
    // Wait for the saved account first, so a restart keeps the same uid.
    signInPromise = auth.authStateReady()
      .then(() => signInAnonymously(auth))
      .then((cred) => cred.user.uid)
      .catch((error) => {
        signInPromise = null; // allow a retry later
        throw error;
      });
  }
  return signInPromise;
}
