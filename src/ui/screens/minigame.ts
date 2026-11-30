// =============================================================
// Ekran mini-gry: zasady → gra → wynik.
// Gra jest raz na sekcję (po środkowej lekcji), typ zależy od sekcji.
// Przycisk "Pomiń": brak bonusu XP, ale nic nie blokuje.
// =============================================================

import { sectionById } from '../../content';
import { bossGame } from '../../games/boss';
import { catchGame } from '../../games/catch';
import { gameQuestions, type GameResult } from '../../games/template';
import { sfx } from '../../fx/sound';
import { addXp, markActiveDay, recordAnswer, XP } from '../../state/progress';
import { comboOf } from '../../state/state';
import { save, state } from '../../state/store';
import { h } from '../../util';
import { go, register } from '../app';
import { icon } from '../icons';

register('minigame', (root, p: { sectionId: string }) => {
  const sec = sectionById(p.sectionId)!;
  const s = state();
  const combo = comboOf(s, `${sec.grade}-${sec.semester}`);
  const isBoss = sec.minigame === 'boss';
  const title = isBoss ? `Walka z bossem: ${sec.boss ?? 'Strażnik'}` : 'Łap odpowiedź!';
  const rules = isBoss
    ? 'Każda dobra odpowiedź zadaje bossowi cios. Zła – boss oddaje. Pokonaj go, zanim skończą się Twoje 3 serca walki!'
    : 'Odpowiedzi spadają z góry. Dotknij poprawnej albo podstaw pod nią koszyk (przeciągnij lub użyj strzałek). Dobra +1, zła −1. Masz 60 sekund.';
  let stop: (() => void) | null = null;

  const skip = () => {
    if (!combo.minigames[sec.id]) combo.minigames[sec.id] = 'skipped';
    save();
    go('home');
  };

  const nextAfter = () => {
    const idx = Math.ceil(sec.lessons.length / 2);
    const nl = sec.lessons[idx];
    return nl ? () => go('lesson', { kind: nl.type === 'exam' ? 'exam' : 'regular', sectionId: sec.id, lessonId: nl.id }) : () => go('home');
  };

  const intro = () => {
    root.replaceChildren(h('section', { class: `card center subj-${sec.subject}` },
      h('div', { class: 'game-icon', html: icon(isBoss ? 'sword' : 'gamepad', 56) }),
      h('p', { class: 'eyebrow' }, `Mini-gra · ${sec.theme}`),
      h('h1', null, title),
      h('p', null, rules),
      s.minigameHigh[sec.id] ? h('p', { class: 'muted small' }, `Twój rekord: ${s.minigameHigh[sec.id]}`) : null,
      h('div', { class: 'row gap center' },
        h('button', { type: 'button', class: 'btn soft', onclick: skip }, 'Pomiń (bez bonusu XP)'),
        h('button', { type: 'button', class: 'btn primary', onclick: play }, 'Graj!'))));
    (root.querySelector('.btn.primary') as HTMLElement).focus();
  };

  const play = () => {
    const qs = gameQuestions(sec);
    const boxEl = h('div', { class: `game-box subj-${sec.subject}` });
    root.replaceChildren(h('div', { class: 'game-screen' },
      h('div', { class: 'game-top' },
        h('h1', { class: 'game-title' }, title),
        h('button', { type: 'button', class: 'btn soft small', onclick: () => { stop?.(); skip(); } }, 'Pomiń')),
      boxEl));
    stop = (isBoss ? bossGame : catchGame)(boxEl, qs, finish);
  };

  const finish = (r: GameResult) => {
    stop?.();
    stop = null;
    // Odpowiedzi z gry trafiają do historii (Leitner) – jak w lekcji.
    for (const a of r.answers) recordAnswer(s, a.id, a.correct);
    const bonus = isBoss ? (r.won ? XP.bossWin : 0) : Math.min(40, Math.max(0, r.score) * 2);
    addXp(s, bonus);
    const record = r.score > (s.minigameHigh[sec.id] ?? 0);
    if (record) s.minigameHigh[sec.id] = r.score;
    combo.minigames[sec.id] = 'done';
    markActiveDay(s);
    save();
    sfx(r.won || (!isBoss && r.score > 0) ? 'lesson' : 'wrong');
    root.replaceChildren(h('section', { class: `card center subj-${sec.subject}` },
      h('h1', null, isBoss ? (r.won ? 'Boss pokonany!' : 'Boss tym razem wygrał') : 'Koniec czasu!'),
      h('p', { class: 'big' }, isBoss ? `Zadane ciosy: ${r.score}` : `Punkty: ${r.score}`),
      record ? h('p', { class: 'badge-line', html: `${icon('trophy')}<span>Nowy rekord!</span>` }) : null,
      h('p', null, bonus ? `Bonus: +${bonus} XP` : 'Tym razem bez bonusu – spróbuj jeszcze raz!'),
      h('div', { class: 'row gap center' },
        h('button', { type: 'button', class: 'btn soft', onclick: intro }, 'Zagraj jeszcze raz'),
        h('button', { type: 'button', class: 'btn primary', onclick: nextAfter() }, 'Dalej'))));
  };

  intro();
  return () => stop?.();
});
