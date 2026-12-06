# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Environment variables

The app reads its YouTube Data API key from `REACT_APP_YOUTUBE_API_KEY`. Copy
`.env.example` to `.env` in the project directory and set this variable. Create
a key in Google Cloud Console, enable YouTube Data API v3, and restart the
development server after changing `.env`.

The template also includes Firebase web app settings. Set these values from
Firebase Console > Project settings; they are exposed through `CONFIG.FIREBASE`
in `src/config.js`. Firebase is not otherwise integrated in the app yet.

## Questionnaire builder

Open **Build** in the top navigation to create and preview a questionnaire.
Questionnaire edits are saved in this browser's local storage. Each question
can have an uploaded image (e.g. "What animal is this?"), shown above the
answer in the preview and the quiz. Images are resized to at most 1024px JPEG
in the browser and uploaded to Firebase Storage (`question-images/{uid}/`);
the questionnaire stores only the download URL. Removing or replacing an image,
or deleting its question, deletes the file from Storage.

One-time Firebase setup for image uploads:
1. Firebase Console > Authentication > Sign-in method: enable **Anonymous**.
2. Firebase Console > Storage: create the default bucket if needed.
3. Deploy `storage.rules` (repo root): `firebase deploy --only storage`, or
   paste it into Storage > Rules.

Without the Firebase settings in `.env`, images fall back to data URLs kept in
local storage (shared ~5 MB browser limit). The question
model includes an optional `audio` field reserved for future uploaded
recordings (`mode: "upload"`) or text-to-speech configuration (`mode: "tts"`);
audio authoring and playback are not part of this phase.

Create React App embeds `REACT_APP_*` values in the client bundle. Treat them as
public configuration: never put service-account credentials or other private
secrets in these variables, and restrict the YouTube API key in Google Cloud
Console.

## Android app

- `npm run android` builds the web app, syncs it and opens Android Studio. Press Run there.
- `npm run android:sync` does the same without opening Android Studio. Run it after
  every change in `src/` or `.env`; Android Studio alone does not rebuild the web code.
- Gradle must run on Java 21 (Settings > Build Tools > Gradle > Gradle JDK).
  Java 25 does not work with this project's Gradle 8.14.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
