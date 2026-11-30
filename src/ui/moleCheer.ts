// =============================================================
// Krecik kibicuje: animacje po seriach idealnych odpowiedzi
// (5, 10, 15 z rzędu) i na ekranie podsumowania lekcji.
// Animacja trwa < 3 s, znika po dotknięciu, a przy
// prefers-reduced-motion pokazujemy nieruchomego krecika.
// =============================================================

import { confetti } from '../fx/confetti';
import { sfx } from '../fx/sound';
import { reducedMotion } from '../util';
import { moleSVG } from './mole';

/** Korona do krecika przy największej serii. */
const CROWN = `<svg class="mole-crown" viewBox="0 0 40 24" width="44" height="26" aria-hidden="true">
  <path d="M3 22 L6 6 L14 14 L20 2 L26 14 L34 6 L37 22 Z" fill="#e9c46a" stroke="#c9a240" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="20" cy="15" r="2.5" fill="#f3a5b5"/></svg>`;

/** Krecik wyskakujący z norki (do użycia w różnych miejscach). */
export function jumpingMole(size = 96, crown = false): string {
  return `<div class="mole-jump">
    <div class="mole-jump-body">${crown ? CROWN : ''}${moleSVG(size)}</div>
    <div class="mole-jump-hole" aria-hidden="true"></div>
  </div>`;
}

const CHEERS: Record<number, { title: string; text: string }> = {
  5: { title: '5 z rzędu!', text: 'Krecik wyskoczył z norki z wrażenia!' },
  10: { title: '10 z rzędu!', text: 'Niesamowita seria – tak trzymaj!' },
  15: { title: '15 z rzędu!', text: 'Mistrzowska passa! Krecik zakłada koronę.' },
};

/** Czy to próg serii, przy którym świętujemy. */
export function isStreakMilestone(n: number): boolean {
  return n === 5 || n === 10 || n === 15 || (n > 15 && n % 5 === 0);
}

/** Pokazuje krecika świętującego serię n idealnych odpowiedzi. */
export function cheerStreak(n: number): Promise<void> {
  const level = n >= 15 ? 15 : n >= 10 ? 10 : 5;
  const c = n > 15 ? { title: `${n} z rzędu!`, text: 'Ta seria przejdzie do historii norki!' } : CHEERS[level];
  const reduced = reducedMotion();
  const el = document.createElement('div');
  el.className = `mole-cheer level-${level}` + (reduced ? '' : ' animate');
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `${jumpingMole(level === 15 ? 104 : 92, level === 15)}
    <div class="mole-cheer-text"><p class="mole-cheer-title">${c.title}</p><p class="small">${c.text}</p></div>
    ${level >= 10 ? '<span class="sparkle s1" aria-hidden="true">✦</span><span class="sparkle s2" aria-hidden="true">✦</span><span class="sparkle s3" aria-hidden="true">✦</span>' : ''}`;
  document.body.append(el);
  sfx(level === 15 ? 'celebrate' : 'lesson');
  if (level === 15 && !reduced) confetti({ colors: ['#e9c46a', '#b9a6c9', '#8ccfa5', '#f3a5b5'], duration: 2200, count: 90 });

  return new Promise((resolve) => {
    const close = () => {
      el.classList.add('leaving');
      setTimeout(() => { el.remove(); resolve(); }, reduced ? 0 : 250);
      el.removeEventListener('pointerdown', close);
    };
    el.addEventListener('pointerdown', close);
    setTimeout(close, level === 15 ? 2800 : 2300);
  });
}
