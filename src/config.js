// Central place for every tunable number in the app.

export const CONFIG = {
  // YouTube Data API v3 key. Put it in a `.env` file at the project root:
  //   REACT_APP_YOUTUBE_API_KEY=your_key_here
  YOUTUBE_API_KEY: process.env.REACT_APP_YOUTUBE_API_KEY || '',

  // Firebase web app configuration. These values are available to client code.
  FIREBASE: {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY || '',
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.REACT_APP_FIREBASE_APP_ID || '',
    measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID || '',
  },

  // Region used for the "trending" list on the home screen (ISO 3166-1 code).
  REGION_CODE: 'IL',

  // Defaults for when a quiz is required; each user can change them in Settings.
  // A video counts as soon as it starts playing – quitting early still counts,
  // and watching the same video again counts again.
  VIDEOS_PER_QUIZ: 3,
  // Used when the user picks "every N minutes of watching" instead.
  WATCH_MINUTES_PER_QUIZ: 5,

  // Default time limit for answering the quiz. Changeable on the Build page.
  DEFAULT_QUIZ_MINUTES: 5,

  // If the user is away longer than this, the video counter resets
  // (a quiz that is already due stays due).
  SESSION_RESET_MINUTES: 30,
};
