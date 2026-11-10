import { initializeApp } from 'firebase/app';
import { CONFIG } from './config';

// Firebase is optional: without the REACT_APP_FIREBASE_* values in `.env` the app
// still runs, just without analytics.

export const firebaseEnabled = Boolean(CONFIG.FIREBASE.apiKey && CONFIG.FIREBASE.projectId);

export const app = firebaseEnabled ? initializeApp(CONFIG.FIREBASE) : null;
