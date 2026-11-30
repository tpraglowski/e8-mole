// =============================================================
// E8 Mole – punkt startowy aplikacji.
// Kolejność: style → ekrany → wczytanie treści → profil → mapa.
// =============================================================

import './styles.css';
import { loadAllSections } from './content';
import { initCloud, onAuthChange } from './cloud/cloud';
import { initAudioOnFirstTap } from './fx/sound';
import { initPWA } from './pwa';
import { activeProfileId, installAutosave, listProfiles, save, state } from './state/store';
import { applySettings, go, mountShell } from './ui/app';
import { hideLoadingNow, showLoadingNow, withLoading } from './ui/loading';

// Rejestracja ekranów (każdy plik woła register(...)).
import './ui/screens/profiles';
import './ui/screens/grade';
import './ui/screens/home';
import './ui/screens/lesson';
import './ui/screens/summary';
import './ui/screens/refresher';
import './ui/screens/minigame';
import './ui/screens/exam';
import './ui/screens/progressScreens';
import './ui/screens/settings';
import './ui/screens/duel';
import './ui/screens/account';
import { enterProfile } from './ui/screens/profiles';

async function boot() {
  showLoadingNow();
  mountShell(document.getElementById('app')!);
  applySettings();
  installAutosave();
  initAudioOnFirstTap();
  initPWA();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);

  await withLoading(loadAllSections());
  // Zapamiętane logowanie kończy się chwilę po starcie – wtedy z ekranu powitalnego
  // przechodzimy od razu do profili (pobranych już z chmury).
  onAuthChange((signedIn) => {
    if (signedIn && document.body.dataset.screen === 'welcome') go('profiles');
  });
  initCloud().catch(() => { /* offline lub brak konfiguracji – działamy lokalnie */ });
  hideLoadingNow();

  // Jeden profil i był ostatnio aktywny → od razu na mapę; inaczej wybór profilu.
  const last = activeProfileId();
  const list = listProfiles();
  if (last && list.length === 1 && list[0].id === last) enterProfile(last);
  else go('profiles');

  // Tylko w wersji roboczej (npm run dev): podgląd stanu w konsoli przeglądarki, np. e8.state().xp
  if (import.meta.env.DEV) (window as any).e8 = { state, save, go };
}

boot();
