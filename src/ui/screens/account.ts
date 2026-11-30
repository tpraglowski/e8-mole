// =============================================================
// Konto rodzica: logowanie (Google lub e-mail i hasło), zakładanie konta,
// reset hasła, wylogowanie i usunięcie konta wraz z danymi w chmurze.
// Bez konta aplikacja działa w trybie gościa (tylko ta przeglądarka).
// Ekran ma dwa tryby: 'login' (mam konto) i 'register' (nowe konto).
// =============================================================

import {
  cloudConfigured, currentUser, deleteAccount, onAuthChange, registerEmail, resetPassword,
  signInEmail, signInGoogle, signOutUser,
} from '../../cloud/cloud';
import { hasState, listProfiles } from '../../state/store';
import { h } from '../../util';
import { confirmDialog, go, register, screenTitle, toast } from '../app';
import { googleIcon, icon } from '../icons';

export interface AccountParams { mode?: 'login' | 'register' }

let listening = false;
let lastParams: AccountParams = {};

register('account', (root, params?: AccountParams) => {
  lastParams = params ?? lastParams;
  const mode = lastParams.mode ?? 'login';
  if (!listening) {
    listening = true;
    // Po zalogowaniu (i pobraniu profili z chmury) przejdź dalej.
    onAuthChange((signedIn) => {
      if (document.body.dataset.screen !== 'account') return;
      if (signedIn && !hasState()) go(listProfiles().length ? 'profiles' : 'newProfile');
      else go('account');
    });
  }
  const back = hasState() ? 'home' : listProfiles().length ? 'profiles' : 'welcome';
  const u = currentUser();
  root.append(screenTitle(u ? 'Konto i chmura' : mode === 'register' ? 'Utwórz konto' : 'Zaloguj się', back));

  if (!cloudConfigured()) {
    root.append(h('section', { class: 'card' },
      h('p', null, 'Synchronizacja z chmurą nie jest jeszcze włączona. Aplikacja działa w trybie gościa – postęp zapisuje się w tej przeglądarce.'),
      h('p', { class: 'muted small' }, 'Kopię zapasową możesz zrobić w Ustawieniach (Eksportuj postęp).')));
    return;
  }

  const err = h('p', { class: 'error', role: 'alert' });
  const guard = (fn: () => Promise<unknown>, okMsg?: string) => async () => {
    err.textContent = '';
    try { await fn(); if (okMsg) toast(okMsg); } catch (e) { err.textContent = (e as Error).message; }
  };

  // ---------- zalogowany ----------
  if (u) {
    root.append(h('section', { class: 'card' },
      h('p', { html: `${icon('cloud')} <span>Zalogowano. Postęp profili synchronizuje się z chmurą po każdym zapisie.</span>`, class: 'badge-line' }),
      h('p', { class: 'muted small' }, 'W chmurze trzymamy tylko pseudonimy, wygląd awatarów i postęp. Bez prawdziwych imion, zdjęć, reklam i analityki.'),
      err,
      h('div', { class: 'row gap wrap' },
        !hasState() ? h('button', { type: 'button', class: 'btn primary', onclick: () => go(listProfiles().length ? 'profiles' : 'newProfile') }, 'Dalej') : null,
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
  const pass = h('input', { class: 'answer-input', type: 'password', autocomplete: mode === 'register' ? 'new-password' : 'current-password',
    placeholder: 'Hasło (min. 6 znaków)', 'aria-label': 'Hasło' });
  const field = (label: string, input: HTMLElement) => h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), input);

  // ---------- nowe konto ----------
  if (mode === 'register') {
    const pass2 = h('input', { class: 'answer-input', type: 'password', autocomplete: 'new-password', placeholder: 'Powtórz hasło', 'aria-label': 'Powtórz hasło' });
    root.append(h('section', { class: 'card' },
      h('p', null, 'Konto zakłada rodzic. Dzięki niemu postęp dzieci jest dostępny na kilku urządzeniach (do 4 profili).'),
      h('button', { type: 'button', class: 'btn primary wide', onclick: guard(() => signInGoogle()) }, h('span', { html: googleIcon() }), 'Utwórz konto przez Google'),
      h('p', { class: 'muted small center' }, 'albo e-mail i hasło'),
      field('E-mail', email), field('Hasło', pass), field('Powtórz hasło', pass2), err,
      h('button', { type: 'button', class: 'btn primary wide', onclick: guard(async () => {
        if (pass.value.length < 6) throw new Error('Hasło musi mieć co najmniej 6 znaków.');
        if (pass.value !== pass2.value) throw new Error('Hasła nie są takie same.');
        await registerEmail(email.value.trim(), pass.value);
      }, 'Konto utworzone.') }, 'Załóż konto'),
      h('p', { class: 'center' }, 'Masz już konto? ',
        h('button', { type: 'button', class: 'btn link', onclick: () => go('account', { mode: 'login' }) }, 'Zaloguj się')),
      h('p', { class: 'muted small' }, 'Zapisujemy tylko pseudonimy, wygląd awatarów i postęp – bez prawdziwych imion, zdjęć, reklam i analityki.')));
    email.focus();
    return;
  }

  // ---------- logowanie ----------
  root.append(h('section', { class: 'card' },
    h('button', { type: 'button', class: 'btn primary wide', onclick: guard(() => signInGoogle()) }, h('span', { html: googleIcon() }), 'Zaloguj przez Google'),
    h('p', { class: 'muted small center' }, 'albo e-mail i hasło'),
    field('E-mail', email), field('Hasło', pass), err,
    h('div', { class: 'row gap wrap' },
      h('button', { type: 'button', class: 'btn primary', onclick: guard(() => signInEmail(email.value.trim(), pass.value)) }, 'Zaloguj'),
      h('button', { type: 'button', class: 'btn link', onclick: guard(async () => {
        if (!email.value.trim()) throw new Error('Wpisz adres e-mail.');
        await resetPassword(email.value.trim());
      }, 'Wysłano e-mail do zmiany hasła.') }, 'Nie pamiętam hasła')),
    h('p', { class: 'center' }, 'Nie masz konta? ',
      h('button', { type: 'button', class: 'btn link', onclick: () => go('account', { mode: 'register' }) }, 'Utwórz konto')),
    h('p', { class: 'muted small' }, 'Bez logowania gra działa w trybie gościa – postęp zostaje w tej przeglądarce.')));
});
