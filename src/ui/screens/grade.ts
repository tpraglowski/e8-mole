// =============================================================
// Menu wyboru klasy (7/8) i semestru (1/2).
// Każda kombinacja ma własne sekcje i osobny postęp.
// Zmiana NIGDY nie kasuje postępu w innej kombinacji.
// =============================================================

import { sectionsFor } from '../../content';
import { save, state } from '../../state/store';
import type { Grade, Semester } from '../../types';
import { go, register, screenTitle } from '../app';
import { h } from '../../util';
import { isSectionDone } from '../../state/progress';

register('grade', (root, params?: { first?: boolean }) => {
  const s = state();
  const combos: [Grade, Semester, string][] = [
    [7, 1, 'Klasa 7 · semestr 1'], [7, 2, 'Klasa 7 · semestr 2'],
    [8, 1, 'Klasa 8 · semestr 1'], [8, 2, 'Klasa 8 · semestr 2 – przygotowanie do egzaminu'],
  ];
  const grid = h('div', { class: 'grade-grid', role: 'radiogroup', 'aria-label': 'Klasa i semestr' });
  for (const [g, sem, label] of combos) {
    const secs = sectionsFor(g, sem);
    const done = secs.filter((x) => isSectionDone(s, x)).length;
    const active = s.grade === g && s.semester === sem;
    grid.append(h('button', {
      type: 'button', class: 'grade-card' + (active ? ' selected' : '') + (g === 8 && sem === 2 ? ' exam' : ''),
      role: 'radio', 'aria-checked': String(active),
      onclick: () => {
        s.grade = g; s.semester = sem;
        save(); // wybór zapisuje się sam
        go('home');
      },
    },
    h('span', { class: 'grade-big' }, `${g}`),
    h('span', { class: 'grade-label' }, label),
    h('span', { class: 'muted small' }, secs.length ? `Sekcje: ${done} / ${secs.length}` : 'Sekcje wkrótce')));
  }
  root.append(
    screenTitle(params?.first ? 'Witaj w E8 Mole!' : 'Klasa i semestr', params?.first ? null : 'home'),
    h('section', { class: 'card' },
      h('p', null, 'Wybierz klasę i semestr. Treść dopasuje się do tego, co jest teraz w szkole.'),
      grid,
      h('p', { class: 'muted small' }, 'Możesz to zmienić w każdej chwili z menu. Postęp w każdej kombinacji jest zapisany osobno.')));
});
