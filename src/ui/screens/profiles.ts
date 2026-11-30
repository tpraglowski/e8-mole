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
import { h } from '../../util';

/** Po wybraniu profilu: pierwsze uruchomienie → wybór klasy, inaczej mapa. */
export function enterProfile(id: string) {
  const s = loadProfile(id);
  if (!s) return;
  applySettings();
  go(s.grade && s.semester ? 'home' : 'grade', { first: true });
}

register('profiles', (root) => {
  const list = listProfiles();
  if (list.length === 0) { go('newProfile'); return; }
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
      h('button', { type: 'button', class: 'btn link', onclick: () => go('account') }, 'Konto rodzica i chmura')));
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
      listProfiles().length ? h('button', { type: 'button', class: 'btn soft', onclick: () => go('profiles') }, 'Anuluj') : null,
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
