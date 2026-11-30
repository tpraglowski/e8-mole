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

/** iPhone/iPad: Safari nie ma przycisku instalacji – pokazujemy instrukcję. */
export function iosInstallHint(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (navigator as any).standalone === true || matchMedia('(display-mode: standalone)').matches;
  return ios && !standalone && localStorage.getItem('e8mole:ios-hint-hidden') !== '1';
}

export function hideIosHint() {
  localStorage.setItem('e8mole:ios-hint-hidden', '1');
}
