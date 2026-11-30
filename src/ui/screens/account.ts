// =============================================================
// Konto rodzica: logowanie (Google lub e-mail i hasło), reset hasła,
// wylogowanie i usunięcie konta wraz z danymi w chmurze.
// Bez konta aplikacja działa w trybie gościa (tylko ta przeglądarka).
// =============================================================

import {
  cloudConfigured, currentUser, deleteAccount, onAuthChange, registerEmail, resetPassword,
  signInEmail, signInGoogle, signOutUser,
} from '../../cloud/cloud';
import { hasState } from '../../state/store';
import { h } from '../../util';
import { confirmDialog, go, register, screenTitle, toast } from '../app';
import { icon } from '../icons';

let listening = false;

register('account', (root) => {
  if (!listening) {
    listening = true;
    onAuthChange(() => { if (document.body.dataset.screen === 'account') go('account'); });
  }
  const back = hasState() ? 'home' : 'profiles';
  root.append(screenTitle('Konto i chmura', back));

  if (!cloudConfigured()) {
    root.append(h('section', { class: 'card' },
      h('p', null, 'Synchronizacja z chmurą nie jest jeszcze włączona. Aplikacja działa w trybie gościa – postęp zapisuje się w tej przeglądarce.'),
      h('p', { class: 'muted small' }, 'Kopię zapasową możesz zrobić w Ustawieniach (Eksportuj postęp).')));
    return;
  }

  const u = currentUser();
  const err = h('p', { class: 'error', role: 'alert' });
  const guard = (fn: () => Promise<unknown>, okMsg?: string) => async () => {
    err.textContent = '';
    try { await fn(); if (okMsg) toast(okMsg); } catch (e) { err.textContent = (e as Error).message; }
  };

  if (u) {
    root.append(h('section', { class: 'card' },
      h('p', { html: `${icon('cloud')} <span>Zalogowano. Postęp profili synchronizuje się z chmurą po każdym zapisie.</span>`, class: 'badge-line' }),
      h('p', { class: 'muted small' }, 'W chmurze trzymamy tylko pseudonimy, wygląd awatarów i postęp. Bez prawdziwych imion, zdjęć, reklam i analityki.'),
      err,
      h('div', { class: 'row gap wrap' },
        h('button', { type: 'button', class: 'btn soft', onclick: guard(() => signOutUser(), 'Wylogowano.') }, 'Wyloguj'),
        h('button', { type: 'button', class: 'btn danger', onclick: guard(async () => {
          const ok = await confirmDialog('Usunąć konto?',
            'Konto i WSZYSTKIE dane w chmurze (wszystkie profile) zostaną trwale usunięte. Postęp na tym urządzeniu zostanie. Tego nie da się cofnąć.',
            'Usuń konto', 'Anuluj', true);
          if (ok) { await deleteAccount(); toast('Konto usunięte.'); }
        }) }, 'Usuń konto'))));
    return;
  }

  const email = h('input', { class: 'answer-input', type: 'email', autocomplete: 'email', placeholder: 'E-mail rodzica', 'aria-label': 'E-mail' });
  const pass = h('input', { class: 'answer-input', type: 'password', autocomplete: 'current-password', placeholder: 'Hasło (min. 6 znaków)', 'aria-label': 'Hasło' });
  root.append(h('section', { class: 'card' },
    h('p', null, 'Konto rodzica pozwala mieć postęp na kilku urządzeniach. Jedno konto = do 4 profili dzieci.'),
    h('button', { type: 'button', class: 'btn primary wide', onclick: guard(() => signInGoogle()) }, 'Zaloguj przez Google'),
    h('p', { class: 'muted small center' }, 'albo e-mail i hasło'),
    email, pass, err,
    h('div', { class: 'row gap wrap' },
      h('button', { type: 'button', class: 'btn primary', onclick: guard(() => signInEmail(email.value.trim(), pass.value)) }, 'Zaloguj'),
      h('button', { type: 'button', class: 'btn soft', onclick: guard(() => registerEmail(email.value.trim(), pass.value), 'Konto utworzone.') }, 'Załóż konto'),
      h('button', { type: 'button', class: 'btn link', onclick: guard(async () => {
        if (!email.value.trim()) throw new Error('Wpisz adres e-mail.');
        await resetPassword(email.value.trim());
      }, 'Wysłano e-mail do zmiany hasła.') }, 'Nie pamiętam hasła')),
    h('p', { class: 'muted small' }, 'Bez logowania gra działa w trybie gościa – postęp zostaje w tej przeglądarce.')));
});
