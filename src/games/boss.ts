// =============================================================
// Mini-gra "Walka z bossem".
// Boss ma pasek życia. Dobra odpowiedź = cios w bossa,
// zła = boss oddaje. Wygrana daje bonus XP.
// =============================================================

import { h } from '../util';
import { sfx } from '../fx/sound';
import type { GameAnswer, GameFn } from './template';

/** Własny rysunek bossa – miękki stworek z rogami i koroną. */
function bossSVG(): string {
  return `<svg viewBox="0 0 120 120" width="140" height="140" aria-hidden="true">
    <path d="M30 40 l-10 -22 l22 12 z M90 40 l10 -22 l-22 12 z" fill="var(--boss-horn)"/>
    <path d="M20 70 C 20 30, 100 30, 100 70 C 100 100, 82 110, 60 110 C 38 110, 20 100, 20 70 Z" fill="var(--boss-body)"/>
    <path d="M44 26 l6 -12 l10 10 l10 -10 l6 12 z" fill="#e9c46a"/>
    <path d="M38 60 l14 6 M82 60 l-14 6" stroke="#4a4458" stroke-width="4" stroke-linecap="round"/>
    <circle cx="46" cy="72" r="5" fill="#4a4458"/><circle cx="74" cy="72" r="5" fill="#4a4458"/>
    <path d="M48 92 q12 -8 24 0" stroke="#4a4458" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}

export const bossGame: GameFn = (box, qs, done) => {
  const bossMax = Math.min(6, Math.max(3, Math.ceil(qs.length / 2)));
  const playerMax = 3;
  let bossHp = bossMax;
  let playerHp = playerMax;
  let qi = 0;
  let locked = false;
  const answers: GameAnswer[] = [];

  const bossBar = h('div', { class: 'hp-bar boss', role: 'progressbar', 'aria-label': 'Życie bossa' }, h('div', { class: 'hp-fill' }));
  const playerBar = h('div', { class: 'hp-bar player', role: 'progressbar', 'aria-label': 'Twoje życie' }, h('div', { class: 'hp-fill' }));
  const boss = h('div', { class: 'boss-figure', html: bossSVG() });
  const promptEl = h('p', { class: 'boss-prompt', 'aria-live': 'polite' });
  const opts = h('div', { class: 'options boss-options' });
  box.append(
    h('div', { class: 'boss-arena' },
      h('div', { class: 'hp-row' }, h('span', { class: 'small' }, 'Boss'), bossBar),
      boss,
      h('div', { class: 'hp-row' }, h('span', { class: 'small' }, 'Ty'), playerBar)),
    promptEl, opts);

  const renderBars = () => {
    (bossBar.firstElementChild as HTMLElement).style.width = `${(bossHp / bossMax) * 100}%`;
    (playerBar.firstElementChild as HTMLElement).style.width = `${(playerHp / playerMax) * 100}%`;
    bossBar.setAttribute('aria-valuenow', String(bossHp));
    playerBar.setAttribute('aria-valuenow', String(playerHp));
  };

  const ask = () => {
    if (bossHp <= 0 || playerHp <= 0 || qi >= qs.length) {
      done({ score: bossMax - bossHp, won: bossHp <= 0, answers });
      return;
    }
    const q = qs[qi];
    locked = false;
    promptEl.textContent = q.prompt;
    promptEl.lang = q.lang;
    opts.replaceChildren(...q.options.map((o, i) => h('button', {
      type: 'button', class: 'option', lang: q.lang, onclick: () => pick(i),
    }, h('span', { class: 'key-badge', 'aria-hidden': 'true' }, String(i + 1)), o)));
  };

  const pick = (i: number) => {
    const q = qs[qi];
    if (locked || !q || i >= q.options.length) return;
    locked = true;
    const ok = i === q.answer;
    answers.push({ id: q.id, correct: ok });
    const btns = opts.querySelectorAll('button');
    btns[q.answer]?.classList.add('correct');
    if (!ok) btns[i]?.classList.add('wrong');
    if (ok) { bossHp--; boss.classList.add('hit'); sfx('correct'); }
    else { playerHp--; box.classList.add('shake'); sfx('wrong'); }
    renderBars();
    setTimeout(() => {
      boss.classList.remove('hit'); box.classList.remove('shake');
      qi++;
      ask();
    }, ok ? 700 : 1300);
  };

  const onKey = (e: KeyboardEvent) => {
    const n = Number(e.key);
    if (n >= 1 && n <= 4) pick(n - 1);
  };
  document.addEventListener('keydown', onKey);
  renderBars();
  ask();
  return () => document.removeEventListener('keydown', onKey);
};
