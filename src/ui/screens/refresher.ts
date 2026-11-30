// =============================================================
// Ściąga – krótkie przypomnienie tematu działu (np. streszczenie
// lektury czytanej kilka lat temu albo najważniejsze wzory).
// Proponowana na start działu, dostępna też z mapy (przycisk „Ściąga”).
// =============================================================

import { sectionById } from '../../content';
import { h, SUBJECT_NAMES } from '../../util';
import { go, register } from '../app';
import { speakButton } from '../exercises';
import { startLesson, type LessonParams } from './lesson';

register('refresher', (root, p: { sectionId: string; then?: LessonParams }) => {
  const sec = sectionById(p.sectionId);
  if (!sec?.refresher) { go('home'); return; }
  const pages = sec.refresher.pages;
  let i = 0;
  const lektura = Object.values(sec.lektury ?? {})[0];
  const box = h('div', { class: 'refresher-page' });
  const dots = h('div', { class: 'refresher-dots', 'aria-hidden': 'true' });
  const prev = h('button', { type: 'button', class: 'btn soft', onclick: () => show(i - 1) }, 'Wstecz');
  const next = h('button', { type: 'button', class: 'btn primary', onclick: () => (i < pages.length - 1 ? show(i + 1) : finish()) });

  const finish = () => (p.then ? startLesson(p.then) : go('home'));

  const show = (n: number) => {
    i = Math.max(0, Math.min(pages.length - 1, n));
    const pg = pages[i];
    box.replaceChildren(
      h('div', { class: 'refresher-head' }, h('h2', null, pg.title), speakButton(`${pg.title}. ${pg.text}`, 'pl')),
      h('p', { class: 'pre refresher-text' }, pg.text));
    dots.replaceChildren(...pages.map((_, k) => h('span', { class: 'dot' + (k === i ? ' on' : '') })));
    prev.disabled = i === 0;
    next.textContent = i < pages.length - 1 ? 'Dalej' : p.then ? 'Zaczynam lekcję' : 'Wróć do mapy';
    next.focus();
  };

  root.append(h('section', { class: `card refresher subj-${sec.subject}` },
    h('p', { class: 'eyebrow' }, `Ściąga · ${SUBJECT_NAMES[sec.subject]} · ${sec.theme}`),
    h('h1', null, 'Przypomnijmy'),
    lektura ? h('aside', { class: 'lektura-box' }, h('span', null, h('span', { class: 'lektura-label' }, 'Lektura: '), lektura)) : null,
    box, dots,
    h('div', { class: 'row gap center' }, prev, next),
    p.then ? h('button', { type: 'button', class: 'btn link', onclick: finish }, 'Pomiń ściągę') : null));
  show(0);

  // Strzałki ← → na klawiaturze
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') show(i + 1);
    if (e.key === 'ArrowLeft') show(i - 1);
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
});
