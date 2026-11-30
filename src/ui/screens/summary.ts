// =============================================================
// Po lekcji: animacja ukończenia sekcji → podsumowanie →
// scenka fabularna z kartą → (ewentualnie) świętowanie semestru.
// Każda animacja odtwarza się raz (flaga "celebrated" w zapisie),
// trwa < 4 s, da się ją pominąć dotknięciem, a przy
// prefers-reduced-motion pokazujemy statyczną kartę.
// =============================================================

import { sectionById, sectionsFor, topicName } from '../../content';
import { confetti } from '../../fx/confetti';
import { sfx } from '../../fx/sound';
import { badgeName, minigameAfter, isSectionDone, BADGES } from '../../state/progress';
import { comboOf } from '../../state/state';
import { save, state } from '../../state/store';
import type { Section } from '../../types';
import { h, reducedMotion, SUBJECT_NAMES } from '../../util';
import { go, register } from '../app';
import { cardArt } from '../cardArt';
import { icon } from '../icons';
import { jumpingMole } from '../moleCheer';
import { startLesson, type SummaryData } from './lesson';

const SUBJECT_COLORS: Record<string, string[]> = {
  polish: ['#f4a7a7', '#f7c6c6', '#e88c8c', '#fde2e2'],
  math: ['#9cc3f0', '#c4dcf7', '#7aaee8', '#e1edfb'],
  english: ['#9fd8b5', '#c6eacf', '#7cc89a', '#e2f5e8'],
  mixed: ['#f4a7a7', '#9cc3f0', '#9fd8b5', '#f3e3a1'],
};

/** Licznik XP animowany od 0 do wartości. */
function xpCounter(target: number): HTMLElement {
  const el = h('span', { class: 'xp-count' }, reducedMotion() ? `+${target}` : '+0');
  if (!reducedMotion()) {
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 1200);
      el.textContent = `+${Math.round(target * (1 - Math.pow(1 - k, 3)))}`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  return el;
}

// ---------- ukończenie sekcji (przed podsumowaniem) ----------

register('sectionDone', (root, d: SummaryData) => {
  const sec = sectionById(d.sectionId!)!;
  const s = state();
  const c = comboOf(s, `${sec.grade}-${sec.semester}`);
  if (!c.celebratedSections.includes(sec.id)) c.celebratedSections.push(sec.id);
  save(); // flaga: animacja już była
  const reduced = reducedMotion();
  const card = h('section', { class: `card center celebrate subj-${sec.subject}` + (reduced ? '' : ' animate') },
    h('div', { class: 'star-node done', html: icon('star', 56) }),
    h('h1', null, 'Sekcja ukończona!'),
    h('p', { class: 'big' }, sec.theme),
    h('p', { class: 'xp-line' }, xpCounter(d.xp), ' XP'),
    h('p', { class: 'muted small' }, reduced ? '' : 'Dotknij, aby pominąć'),
    h('button', { type: 'button', class: 'btn primary', onclick: () => go('summary', d) }, 'Dalej'));
  root.append(card);
  sfx('celebrate');
  if (!reduced) {
    confetti({ colors: SUBJECT_COLORS[sec.subject], duration: 3000 }).then(() => {
      // automatyczne przejście, jeśli gracz nic nie kliknął
      setTimeout(() => { if (document.body.contains(card)) go('summary', d); }, 400);
    });
  }
});

// ---------- podsumowanie ----------

register('summary', (root, d: SummaryData) => {
  const s = state();
  const pct = d.total ? Math.round((d.correct / d.total) * 100) : 0;
  const sec = d.sectionId ? sectionById(d.sectionId) : undefined;

  // Następny krok
  let nextLabel = 'Wróć do mapy';
  let nextAction = () => go('home');
  if (d.then) {
    nextLabel = 'Teraz lekcja';
    nextAction = () => go('lesson', d.then!);
  } else if (d.sectionJustDone && sec) {
    nextLabel = 'Zobacz scenkę i kartę';
    nextAction = () => go('story', { sectionId: sec.id, semesterJustDone: d.semesterJustDone });
  } else if (sec && d.lessonId) {
    const idx = sec.lessons.findIndex((l) => l.id === d.lessonId);
    const mgDone = comboOf(s, `${sec.grade}-${sec.semester}`).minigames[sec.id];
    if (idx === minigameAfter(sec) && !mgDone) {
      nextLabel = 'Mini-gra!';
      nextAction = () => go('minigame', { sectionId: sec.id });
    } else if (idx >= 0 && idx < sec.lessons.length - 1) {
      const nl = sec.lessons[idx + 1];
      nextLabel = 'Następna lekcja';
      nextAction = () => startLesson({ kind: nl.type === 'exam' ? 'exam' : 'regular', sectionId: sec.id, lessonId: nl.id });
    }
  }

  // Krecik wyskakuje z norki, a wyniki pojawiają się po kolei (jak w Duolingo).
  const reduced = reducedMotion();
  const m = motivation(pct, d.total);
  const card = h('section', { class: 'card center summary' + (reduced ? '' : ' animate') },
    h('div', { class: 'summary-mole' + (reduced ? '' : ' animate'), html: jumpingMole(110, pct === 100 && d.total >= 3) }),
    h('p', { class: 'eyebrow pop d1' }, d.title),
    h('h1', { class: 'pop d1' }, m.title),
    h('p', { class: 'motivation pop d2' }, m.text),
    h('div', { class: 'stat-tiles' },
      h('div', { class: 'tile-stat green pop d2' }, h('span', { class: 'tile-num' }, `${pct}%`), h('span', { class: 'muted small' }, `Wynik (${d.correct}/${d.total})`)),
      h('div', { class: 'tile-stat violet pop d3' }, h('span', { class: 'tile-num', html: `${icon('star', 22)} <span class="xp-slot"></span>` }), h('span', { class: 'muted small' }, 'Zdobyte XP')),
      h('div', { class: 'tile-stat gold pop d4' }, h('span', { class: 'tile-num', html: `${icon('flame', 22)} ${s.streak.count}` }), h('span', { class: 'muted small' }, 'Seria dni')),
      (d.bestStreak ?? 0) >= 3 ? h('div', { class: 'tile-stat pop d4' }, h('span', { class: 'tile-num' }, String(d.bestStreak)), h('span', { class: 'muted small' }, 'Najlepsza seria bez błędu')) : null),
    d.weakTopics.length
      ? h('div', { class: 'weak pop d5' }, h('p', { class: 'steps-title' }, 'Do powtórki'),
        h('ul', { class: 'chips' }, ...d.weakTopics.map((t) => h('li', { class: 'chip' }, topicName(t)))))
      : null,
    d.newBadges.length
      ? h('div', { class: 'new-badges pop d5' }, h('p', { class: 'steps-title' }, 'Nowe odznaki'),
        ...d.newBadges.map((b) => h('p', { class: 'badge-line', html: `${icon(BADGES.find((x) => x.id === b)?.icon ?? 'medal')}<span>${badgeName(b)}</span>` })))
      : null,
    h('div', { class: 'row gap center pop d5' },
      h('button', { type: 'button', class: 'btn soft', onclick: () => go('home') }, 'Mapa'),
      h('button', { type: 'button', class: 'btn primary', onclick: nextAction }, nextLabel)));
  root.append(card);
  // Licznik XP rośnie od zera, gdy kafelek się pojawi.
  setTimeout(() => card.querySelector('.xp-slot')?.replaceWith(xpCounter(d.xp)), reduced ? 0 : 750);
  (root.querySelector('.btn.primary') as HTMLElement)?.focus();
});

/** Tekst motywacyjny zależny od wyniku – losowany, żeby się nie nudził. */
function motivation(pct: number, total: number): { title: string; text: string } {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  if (total === 0) return { title: 'Lekcja ukończona!', text: 'Każdy krok się liczy.' };
  if (pct === 100) return pick([
    { title: 'Perfekcyjnie!', text: 'Ani jednego błędu – krecik aż podskoczył z radości!' },
    { title: 'Bezbłędnie!', text: 'Tak wygląda forma egzaminacyjna. Brawo!' },
    { title: 'Mistrzostwo!', text: 'Sto procent. Tego nikt Ci nie odbierze!' },
  ]);
  if (pct >= 80) return pick([
    { title: 'Świetna robota!', text: 'Jeszcze chwila, a będzie komplet punktów.' },
    { title: 'Super!', text: 'Widać, że to już siedzi w głowie.' },
    { title: 'Ekstra wynik!', text: 'Tak trzymaj – egzamin coraz bliżej, a Ty coraz mocniej!' },
  ]);
  if (pct >= 50) return pick([
    { title: 'Dobra robota!', text: 'Błędy to też nauka – wrócą w powtórce, a wtedy pójdzie lepiej.' },
    { title: 'Idzie coraz lepiej!', text: 'Każda lekcja dokłada cegiełkę. Następna będzie łatwiejsza.' },
  ]);
  return pick([
    { title: 'Nie poddawaj się!', text: 'Trudne tematy są trudne dla wszystkich. Powtórka pomoże je oswoić.' },
    { title: 'Dobrze, że ćwiczysz!', text: 'Najwięcej uczymy się właśnie na błędach. Spróbuj jeszcze raz!' },
  ]);
}

// ---------- scenka fabularna + karta ----------

register('story', (root, p: { sectionId: string; semesterJustDone?: boolean }) => {
  const sec = sectionById(p.sectionId)!;
  root.append(h('section', { class: `card story subj-${sec.subject}` },
    h('p', { class: 'eyebrow' }, sec.theme),
    h('h1', null, 'Opowieść toczy się dalej'),
    h('p', { class: 'story-text pre' }, sec.story),
    h('div', { class: 'card-unlock' },
      h('p', { class: 'steps-title' }, 'Nowa karta w kolekcji!'),
      collectibleCard(sec, true)),
    h('div', { class: 'row gap center' },
      h('button', { type: 'button', class: 'btn primary', onclick: () => {
        if (p.semesterJustDone) go('semesterDone');
        else go('home');
      } }, p.semesterJustDone ? 'Dalej' : 'Wróć do mapy'))));
});

/** Karta kolekcjonerska sekcji. */
export function collectibleCard(sec: Section, unlocked: boolean): HTMLElement {
  return h('div', { class: `collect-card subj-${sec.subject}` + (unlocked ? '' : ' locked') },
    h('div', { class: 'cc-art', html: cardArt(sec.card.art, unlocked) }),
    h('p', { class: 'cc-name' }, unlocked ? sec.card.name : '???'),
    h('p', { class: 'cc-fact small' }, unlocked ? sec.card.fact : `Ukończ sekcję „${sec.theme}”, aby odkryć kartę.`),
    h('span', { class: 'cc-subj' }, SUBJECT_NAMES[sec.subject]));
}

// ---------- ukończenie semestru ----------

register('semesterDone', (root) => {
  const s = state();
  const c = comboOf(s);
  c.celebratedSemester = true;
  save();
  const reduced = reducedMotion();
  const secs = sectionsFor(s.grade ?? 8, s.semester ?? 1);
  const totalC = s.lessonsLog.reduce((n, l) => n + l.correct, 0);
  const totalT = s.lessonsLog.reduce((n, l) => n + l.total, 0);
  const acc = totalT ? Math.round((totalC / totalT) * 100) : 0;

  // Najsłabsze tematy z historii
  const weakIds = Object.entries(s.history).filter(([, hh]) => hh.wrong > 0).sort((a, b) => b[1].wrong - a[1].wrong).map(([id]) => id);
  const nextSem: [number, number] | null = s.semester === 1 ? [s.grade!, 2] : s.grade === 7 ? [8, 1] : null;

  root.append(h('section', { class: 'card center celebrate big-celebrate' + (reduced ? '' : ' animate') },
    h('div', { class: 'trophy', html: icon('trophy', 96) }),
    h('h1', null, 'Semestr ukończony!'),
    h('p', { class: 'big' }, `Gratulacje, ${s.nickname}! Cała trasa za Tobą: klasa ${s.grade}, semestr ${s.semester}.`),
    h('div', { class: 'stat-tiles' },
      h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, String(s.xp)), h('span', { class: 'muted small' }, 'XP razem')),
      h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, `${acc}%`), h('span', { class: 'muted small' }, 'Skuteczność')),
      h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, String(s.streak.best)), h('span', { class: 'muted small' }, 'Najdłuższa seria'))),
    h('p', { class: 'muted small' }, `Ukończone sekcje: ${secs.filter((x) => isSectionDone(s, x)).length}`),
    h('div', { class: 'row gap center wrap' },
      weakIds.length ? h('button', { type: 'button', class: 'btn soft', onclick: () => go('lesson', { kind: 'mistakes' }) }, 'Powtórz najsłabsze tematy') : null,
      nextSem ? h('button', { type: 'button', class: 'btn primary', onclick: () => {
        s.grade = nextSem[0] as 7 | 8; s.semester = nextSem[1] as 1 | 2; save(); go('home');
      } }, 'Następny semestr') : h('button', { type: 'button', class: 'btn primary', onclick: () => go('exam') }, 'Egzamin próbny'),
      h('button', { type: 'button', class: 'btn link', onclick: () => go('home') }, 'Mapa'))));
  sfx('celebrate');
  if (!reduced) confetti({ colors: SUBJECT_COLORS.mixed, duration: 3800, fireworks: true, count: 220 });
});
