// =============================================================
// Wybór profilu (przy starcie) i tworzenie nowego profilu.
// Na jednym urządzeniu może grać kilkoro dzieci (do 4 profili).
// Zapisujemy tylko pseudonim, opcje awatara i postęp.
// =============================================================

import { createProfile, deleteProfile, listProfiles, loadProfile, MAX_PROFILES } from '../../state/store';
import type { AvatarOptions } from '../../state/state';
import { applySettings, confirmDialog, go, register } from '../app';
import { avatarEditor, avatarSVG } from '../avatar';
import { icon } from '../icons';
import { cloudConfigured, currentUser } from '../../cloud/cloud';
import { h } from '../../util';

/** Po wybraniu profilu: pierwsze uruchomienie → wybór klasy, inaczej mapa. */
export function enterProfile(id: string) {
  const s = loadProfile(id);
  if (!s) return;
  applySettings();
  go(s.grade && s.semester ? 'home' : 'grade', { first: true });
}

// Ekran powitalny – pierwsze wejście na tym urządzeniu (brak profili).
register('welcome', (root) => {
  const signedIn = cloudConfigured() && currentUser();
  root.append(h('section', { class: 'card center welcome' },
    h('h1', null, 'Witaj w E8 Mole!'),
    h('p', null, 'Krótkie lekcje z polskiego, matematyki i angielskiego przed egzaminem ósmoklasisty.'),
    h('div', { class: 'welcome-actions' },
      cloudConfigured() ? h('button', { type: 'button', class: 'btn primary wide', onclick: () => go(signedIn ? 'newProfile' : 'account', { mode: 'login' }) },
        h('span', { html: icon('user', 20) }), 'Mam konto – zaloguj się') : null,
      cloudConfigured() && !signedIn ? h('button', { type: 'button', class: 'btn soft wide', onclick: () => go('account', { mode: 'register' }) },
        h('span', { html: icon('cloud', 20) }), 'Utwórz konto') : null,
      h('button', { type: 'button', class: 'btn link', onclick: () => go('newProfile') }, 'Graj bez konta')),
    h('p', { class: 'muted small' }, 'Konto zakłada rodzic – wtedy postęp jest zapisany w chmurze i działa na kilku urządzeniach. Bez konta postęp zostaje tylko w tej przeglądarce.')));
});

register('profiles', (root) => {
  const list = listProfiles();
  // Brak profili: zalogowany → od razu nowy profil; niezalogowany → ekran powitalny.
  if (list.length === 0) { go(cloudConfigured() && currentUser() ? 'newProfile' : 'welcome'); return; }
  const grid = h('div', { class: 'profile-grid' });
  for (const p of list) {
    grid.append(h('div', { class: 'profile-card' },
      h('button', { type: 'button', class: 'profile-pick', onclick: () => enterProfile(p.id) },
        h('span', { html: avatarSVG(p.avatar, 84) }), h('span', { class: 'profile-name' }, p.nickname)),
      h('button', { type: 'button', class: 'icon-btn small', 'aria-label': `Usuń profil ${p.nickname}`, title: 'Usuń profil',
        html: icon('x', 16), onclick: async () => {
          const ok = await confirmDialog('Usunąć profil?', `Profil „${p.nickname}” i cały jego postęp na tym urządzeniu zostaną usunięte. Tego nie da się cofnąć.`, 'Usuń', 'Anuluj', true);
          if (ok) { deleteProfile(p.id); go('profiles'); }
        } })));
  }
  if (list.length < MAX_PROFILES) {
    grid.append(h('button', { type: 'button', class: 'profile-card add', onclick: () => go('newProfile') },
      h('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), h('span', { class: 'profile-name' }, 'Nowy profil')));
  }
  root.append(
    h('section', { class: 'card center' },
      h('h1', null, 'Kto dziś się uczy?'),
      h('p', { class: 'muted' }, 'Wybierz swój profil.'),
      grid,
      h('p', { class: 'muted small' }, `Na jednym urządzeniu możesz mieć do ${MAX_PROFILES} profili. Postęp każdego jest osobny.`),
      cloudConfigured() && !currentUser() ? h('button', { type: 'button', class: 'btn link', onclick: () => go('account', { mode: 'login' }) }, 'Zaloguj się na konto rodzica') : null));
});

register('newProfile', (root) => {
  let avatar: AvatarOptions = { body: 'round', color: 'peach', hair: 'none', acc: 'none' };
  const nick = h('input', { class: 'answer-input', type: 'text', maxlength: '20', placeholder: 'np. Rakieta', 'aria-label': 'Pseudonim', autocomplete: 'off' });
  const err = h('p', { class: 'error', role: 'alert' });
  root.append(h('section', { class: 'card' },
    h('h1', null, 'Nowy profil'),
    h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Pseudonim (nie wpisuj prawdziwego imienia i nazwiska)'), nick),
    avatarEditor(avatar, null, (a) => (avatar = a)),
    err,
    h('div', { class: 'row gap' },
      h('button', { type: 'button', class: 'btn soft', onclick: () => go(listProfiles().length ? 'profiles' : 'welcome') }, listProfiles().length ? 'Anuluj' : 'Wróć'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => {
        const name = nick.value.trim();
        if (name.length < 2) { err.textContent = 'Pseudonim musi mieć co najmniej 2 znaki.'; return; }
        try {
          const s = createProfile(name, avatar);
          enterProfile(s.profileId);
        } catch (e) { err.textContent = (e as Error).message; }
      } }, 'Utwórz profil'))));
  nick.focus();
});
