// =============================================================
// Mini-gra "Łap odpowiedź".
// Odpowiedzi spadają z góry. Złap poprawną: dotknij jej albo
// podstaw koszyk (przeciągnij palcem / myszką albo strzałki ← →).
// Dobra odpowiedź +1 pkt, zła −1 pkt. Czas: 60 sekund.
// =============================================================

import { h, reducedMotion } from '../util';
import { sfx } from '../fx/sound';
import type { GameAnswer, GameFn } from './template';

const GAME_TIME = 60;

export const catchGame: GameFn = (box, qs, done) => {
  const field = h('div', { class: 'catch-field', tabindex: '0', 'aria-label': 'Pole gry. Strzałki przesuwają koszyk.' });
  const basket = h('div', { class: 'basket', 'aria-hidden': 'true' });
  const promptEl = h('p', { class: 'catch-prompt', 'aria-live': 'polite' });
  const hud = h('div', { class: 'game-hud' });
  field.append(basket);
  box.append(hud, promptEl, field);

  let score = 0;
  let timeLeft = GAME_TIME;
  let qi = 0;
  let basketX = 0.5;               // 0..1
  const answers: GameAnswer[] = [];
  let answeredThis = false;
  let items: { el: HTMLElement; y: number; x: number; idx: number; speed: number }[] = [];
  let running = true;
  const speedBase = reducedMotion() ? 0.06 : 0.09; // ułamek wysokości na sekundę

  const renderHud = () => { hud.textContent = `Punkty: ${score} · Czas: ${Math.ceil(timeLeft)} s`; };

  const spawnRound = () => {
    items.forEach((it) => it.el.remove());
    items = [];
    const q = qs[qi % qs.length];
    answeredThis = false;
    promptEl.textContent = q.prompt;
    promptEl.lang = q.lang;
    // Każda odpowiedź w swojej "kolumnie", startuje z różnej wysokości.
    const cols = q.options.map((_, i) => i).sort(() => Math.random() - 0.5);
    q.options.forEach((opt, i) => {
      const x = (cols[i] + 0.5) / q.options.length;
      const el = h('button', { type: 'button', class: 'falling', lang: q.lang, onclick: () => catchItem(i) }, opt);
      field.append(el);
      items.push({ el, x, y: -0.15 - i * 0.22, idx: i, speed: speedBase * (0.8 + Math.random() * 0.4) });
    });
  };

  const catchItem = (idx: number) => {
    if (!running) return;
    const q = qs[qi % qs.length];
    const it = items.find((x) => x.idx === idx);
    if (!it) return;
    const ok = idx === q.answer;
    if (!answeredThis) { answers.push({ id: q.id, correct: ok }); answeredThis = true; }
    if (ok) {
      score++;
      sfx('correct');
      it.el.classList.add('caught');
      qi++;
      setTimeout(() => running && spawnRound(), 250);
    } else {
      score--;
      sfx('wrong');
      it.el.classList.add('missed');
      items = items.filter((x) => x !== it);
      setTimeout(() => it.el.remove(), 300);
    }
    renderHud();
  };

  // Sterowanie koszykiem
  const onMove = (e: PointerEvent) => {
    const r = field.getBoundingClientRect();
    basketX = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { basketX = Math.max(0, basketX - 0.08); e.preventDefault(); }
    if (e.key === 'ArrowRight') { basketX = Math.min(1, basketX + 0.08); e.preventDefault(); }
  };
  field.addEventListener('pointermove', onMove);
  document.addEventListener('keydown', onKey);

  let last = performance.now();
  const endAt = last + GAME_TIME * 1000; // czas liczony zegarem, niezależnie od płynności animacji
  let raf = 0;
  const frame = (t: number) => {
    if (!running) return;
    const dt = Math.min(0.25, (t - last) / 1000); // limit na wypadek przerwy (np. karta w tle)
    last = t;
    timeLeft = (endAt - t) / 1000;
    if (timeLeft <= 0) { finish(); return; }
    const W = field.clientWidth, H = field.clientHeight;
    basket.style.transform = `translateX(${basketX * W - basket.offsetWidth / 2}px)`;
    for (const it of [...items]) {
      it.y += it.speed * dt;
      const px = Math.max(4, Math.min(W - it.el.offsetWidth - 4, it.x * W - it.el.offsetWidth / 2));
      it.el.style.transform = `translate(${px}px, ${it.y * H}px)`;
      // Koszyk łapie, gdy odpowiedź dotrze na dół nad koszykiem.
      if (it.y * H + it.el.offsetHeight >= H - basket.offsetHeight && it.y * H < H) {
        if (Math.abs(it.x - basketX) * W < basket.offsetWidth / 2 + 10) { catchItem(it.idx); continue; }
      }
      if (it.y > 1.05) it.y = -0.2; // spadło – wraca na górę
    }
    renderHud();
    raf = requestAnimationFrame(frame);
  };

  const finish = () => {
    running = false;
    cancelAnimationFrame(raf);
    done({ score: Math.max(0, score), answers });
  };

  renderHud();
  spawnRound();
  field.focus();
  raf = requestAnimationFrame(frame);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey);
  };
};
