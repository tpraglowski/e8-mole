// =============================================================
// Rodzic kontra dziecko: szybki quiz 10 pytań na jednym ekranie.
// Gracze odpowiadają na zmianę, każdy na swoim poziomie trudności.
// XP dostaje tylko profil dziecka (aktywny profil).
// =============================================================

import { allQuestionRefs, questionById } from '../../content';
import { sfx } from '../../fx/sound';
import { addXp, markActiveDay } from '../../state/progress';
import { save, state } from '../../state/store';
import type { Difficulty, Subject } from '../../types';
import { h, shuffle } from '../../util';
import { go, register, screenTitle } from '../app';
import { toGameQuestions } from '../../games/template';

const ROUNDS = 10; // razem (po 5 na gracza)

register('duel', (root) => {
  const s = state();
  let childLvl: Difficulty = 1, parentLvl: Difficulty = 3;
  let subject: Subject | 'all' = 'all';

  const lvlSel = (label: string, val: Difficulty, set: (d: Difficulty) => void) => {
    const sel = h('select', { class: 'select', onchange: () => set(Number(sel.value) as Difficulty) },
      h('option', { value: '1', selected: val === 1 }, 'Łatwy'), h('option', { value: '2', selected: val === 2 }, 'Średni'), h('option', { value: '3', selected: val === 3 }, 'Trudny'));
    return h('label', { class: 'toggle-row' }, h('span', null, label), sel);
  };
  const subjSel = h('select', { class: 'select', onchange: () => (subject = subjSel.value as any) },
    h('option', { value: 'all' }, 'Wszystkie przedmioty'), h('option', { value: 'polish' }, 'Polski'), h('option', { value: 'math' }, 'Matematyka'), h('option', { value: 'english' }, 'Angielski'));

  root.append(screenTitle('Rodzic kontra dziecko'), h('section', { class: 'card' },
    h('p', null, `Pojedynek na ${ROUNDS} pytań. Odpowiadacie na zmianę – każdy na swoim poziomie, żeby było uczciwie.`),
    lvlSel(`Poziom: ${s.nickname}`, childLvl, (d) => (childLvl = d)),
    lvlSel('Poziom: rodzic', parentLvl, (d) => (parentLvl = d)),
    h('label', { class: 'toggle-row' }, h('span', null, 'Przedmiot'), subjSel),
    h('button', { type: 'button', class: 'btn primary', onclick: () => start() }, 'Start')));

  const start = () => {
    // Pytania zamknięte z całej treści, osobno dla każdego poziomu.
    // Pytania z sekcji i z banków klas 4–6 (zamknięte, krótkie).
    const refs = allQuestionRefs().filter((r) => subject === 'all' || r.subject === subject);
    const pool = toGameQuestions(refs.map((r) => r.q), 'pl').map((g) => ({ ...g, lang: questionById(g.id)?.subject === 'english' ? 'en' as const : g.lang }));
    const diffOf = (id: string) => questionById(id)?.q.difficulty ?? 2;
    const pickFor = (lvl: Difficulty, n: number, used: Set<string>) => {
      const sorted = shuffle(pool.filter((q) => !used.has(q.id))).sort((a, b) => Math.abs(diffOf(a.id) - lvl) - Math.abs(diffOf(b.id) - lvl));
      const out = sorted.slice(0, n);
      out.forEach((q) => used.add(q.id));
      return out;
    };
    const used = new Set<string>();
    const childQs = pickFor(childLvl, ROUNDS / 2, used);
    const parentQs = pickFor(parentLvl, ROUNDS / 2, used);
    if (childQs.length < ROUNDS / 2 || parentQs.length < ROUNDS / 2) {
      root.replaceChildren(h('section', { class: 'card' }, h('p', null, 'Za mało pytań w tym przedmiocie.'), h('button', { class: 'btn', onclick: () => go('duel') }, 'Wróć')));
      return;
    }
    let round = 0;
    const score = [0, 0]; // [dziecko, rodzic]
    const names = [s.nickname, 'Rodzic'];
    const box = h('div', { class: 'duel' });
    root.replaceChildren(h('h1', { class: 'sr-only' }, 'Pojedynek'), box);

    const ask = () => {
      if (round >= ROUNDS) return end();
      const who = round % 2;
      const q = (who === 0 ? childQs : parentQs)[Math.floor(round / 2)];
      let locked = false;
      box.replaceChildren(
        h('div', { class: 'duel-score' },
          h('span', { class: who === 0 ? 'turn' : '' }, `${names[0]}: ${score[0]}`),
          h('span', { class: 'muted small' }, `Pytanie ${round + 1}/${ROUNDS}`),
          h('span', { class: who === 1 ? 'turn' : '' }, `${names[1]}: ${score[1]}`)),
        h('p', { class: 'eyebrow center' }, `Odpowiada: ${names[who]}`),
        h('p', { class: 'q-text', lang: q.lang }, q.prompt),
        h('div', { class: 'options' }, ...q.options.map((o, i) => h('button', { type: 'button', class: 'option', lang: q.lang, onclick: (e: Event) => {
          if (locked) return;
          locked = true;
          const ok = i === q.answer;
          if (ok) score[who]++;
          sfx(ok ? 'correct' : 'wrong');
          (e.currentTarget as HTMLElement).classList.add(ok ? 'correct' : 'wrong');
          box.querySelectorAll('.option')[q.answer]?.classList.add('correct');
          setTimeout(() => { round++; ask(); }, 1000);
        } }, o))));
    };

    const end = () => {
      const xp = score[0] * 5; // tylko dziecko dostaje XP
      addXp(s, xp);
      markActiveDay(s);
      save();
      const winner = score[0] === score[1] ? 'Remis!' : `Wygrywa: ${score[0] > score[1] ? names[0] : names[1]}!`;
      sfx('celebrate');
      box.replaceChildren(h('section', { class: 'card center' },
        h('h2', null, winner),
        h('p', { class: 'big' }, `${names[0]} ${score[0]} : ${score[1]} ${names[1]}`),
        h('p', null, `${s.nickname} zdobywa +${xp} XP.`),
        h('div', { class: 'row gap center' },
          h('button', { type: 'button', class: 'btn soft', onclick: () => go('home') }, 'Mapa'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => go('duel') }, 'Rewanż'))));
    };
    ask();
  };
});
