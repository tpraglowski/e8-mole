// =============================================================
// Instalacja na ekranie głównym i praca offline (service worker).
// Service worker generuje vite-plugin-pwa (zapisuje wszystkie pliki
// aplikacji i treści, więc po pierwszym wejściu działa bez internetu).
// =============================================================

import { registerSW } from 'virtual:pwa-register';

let deferred: any = null;

export function initPWA() {
  // Przeglądarki z obsługą instalacji (Chrome, Edge, Android) wysyłają to zdarzenie.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
  });
  window.addEventListener('appinstalled', () => { deferred = null; });
  if (import.meta.env.PROD) registerSW({ immediate: true });
}

export function installPromptAvailable(): boolean {
  return deferred !== null;
}

export async function promptInstall() {
  if (!deferred) return;
  deferred.prompt();
  await deferred.userChoice;
  deferred = null;
}
