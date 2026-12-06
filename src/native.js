import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

// Android only: Back goes to the previous screen; on the first screen it leaves the app.
export function setupNative() {
  if (Capacitor.getPlatform() !== 'android') return;
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else App.minimizeApp();
  });
}
