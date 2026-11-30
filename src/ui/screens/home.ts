// =============================================================
// Ekran główny: odliczanie do egzaminu, karty (wznowienie lekcji,
// powtórka, wyzwanie dnia, raport tygodnia) i mapa sekcji.
// Mapa: pionowa ścieżka węzłów; przedmioty rotują (pol → mat → ang).
// Stany: zablokowana, dostępna, w toku, ukończona.
// =============================================================

import { sectionById, sectionsFor, topicName } from '../../content';
import {
  isSemesterDone, lessonState, lessonsLeft, minigameAfter, sectionState,
} from '../../state/progress';
import { lastWeekStart, weeklyReport } from '../../state/reports';
import { comboOf, type SaveState } from '../../state/state';
import { save, state } from '../../state/store';
import type { Section } from '../../types';
import { daysBetween, h, isoWeek, plural, SUBJECT_NAMES, today } from '../../util';
import { go, register } from '../app';
import { icon } from '../icons';
import { dailyQuestionId, dueCount, recapIds, startLesson } from './lesson';
import { hideIosHint, installPromptAvailable, iosInstallHint, promptInstall } from '../../pwa';

register('home', (root) => {
  const s = state();
  if (!s.grade || !s.semester) { go('grade', { first: true }); return; }
  const sections = sectionsFor(s.grade, s.semester);
  const examStage = s.grade === 8 && s.semester === 2;

  root.append(h('div', { class: 'home' },
    h('div', { class: 'home-head' },
      h('h1', null, `Cześć, ${s.nickname}!`),
      h('button', { type: 'button', class: 'chip-btn', onclick: () => go('grade') },
        h('span', { html: icon('calendar', 16) }), `Klasa ${s.grade} · semestr ${s.semester}`)),
    h('div', { class: 'home-cards' },
      countdownCard(s, sections),
      resumeCard(s),
      weeklyCard(s),
      dailyCard(s),
      recapCard(s),
      examStage ? examCard() : null,
      installCard()),
    sections.length ? mapView(s, sections) : emptyCombo(examStage)));

  // Semestr ukończony, a animacji jeszcze nie było (np. po imporcie)
  if (isSemesterDone(s, sections) && !comboOf(s).celebratedSemester) go('semesterDone');
});

// ---------- karty na górze ----------

function countdownCard(s: SaveState, sections: Section[]): HTMLElement {
  const date = s.settings.examDate;
  if (!date) {
    return h('button', { type: 'button', class: 'home-card soft', onclick: () => go('settings') },
      h('span', { html: icon('clock') }), h('span', null, 'Ustaw datę egzaminu w ustawieniach, a pokażę odliczanie i tempo nauki.'));
  }
  const days = daysBetween(today(), date);
  if (days < 0) return h('div', { class: 'home-card soft' }, h('span', { html: icon('check') }), 'Egzamin już za Tobą!');
  const left = lessonsLeft(s, sections);
  const weeks = Math.max(1, Math.ceil(days / 7));
  const pace = Math.ceil(left / weeks);
  return h('div', { class: 'home-card countdown' },
    h('div', { class: 'cd-num' }, String(days)),
    h('div', null,
      h('p', { class: 'cd-label' }, `${plural(days, 'dzień', 'dni', 'dni')} do egzaminu`),
      h('p', { class: 'muted small' }, left
        ? `Sugerowane tempo: ${pace} ${plural(pace, 'lekcja', 'lekcje', 'lekcji')} tygodniowo (zostało ${left}).`
        : 'Wszystkie lekcje tego semestru zrobione – czas na powtórki i egzamin próbny.')));
}

function resumeCard(s: SaveState): HTMLElement | null {
  const a = s.activeLesson;
  if (!a) return null;
  const sec = a.sectionId ? sectionById(a.sectionId) : undefined;
  const title = sec?.lessons.find((l) => l.id === a.lessonId)?.title
    ?? ({ recap: 'Powtórka', mistakes: 'Tryb błędów', daily: 'Wyzwanie dnia' } as Record<string, string>)[a.kind] ?? 'Lekcja';
  return h('button', { type: 'button', class: 'home-card primary', onclick: () => go('lesson', { kind: a.kind, sectionId: a.sectionId, lessonId: a.lessonId, resume: true }) },
    h('span', { html: icon('play') }), h('span', null, h('b', null, 'Dokończ lekcję: '), title));
}

function dailyCard(s: SaveState): HTMLElement | null {
  const doneToday = s.daily.date === today() && s.daily.done;
  if (doneToday) return h('div', { class: 'home-card soft' }, h('span', { html: icon('check') }), 'Wyzwanie dnia zaliczone. Wróć jutro!');
  if (!dailyQuestionId(s)) return null;
  return h('button', { type: 'button', class: 'home-card daily', onclick: () => go('lesson', { kind: 'daily' }) },
    h('span', { html: icon('sparkle') }), h('span', null, h('b', null, 'Wyzwanie dnia'), ' – jedno pytanie za podwójne XP. Podtrzymuje serię.'));
}

function recapCard(s: SaveState): HTMLElement | null {
  if (!recapIds(s).length) return null;
  const n = dueCount(s);
  const from = s.settings.crossReview
    ? (s.semester === 2 ? `oba semestry klasy ${s.grade}` : `semestr 1 klasy ${s.grade}`) + ` i klasy 4–${(s.grade ?? 8) - 1}`
    : `tylko bieżący semestr`;
  return h('button', { type: 'button', class: 'home-card', onclick: () => go('lesson', { kind: 'recap' }) },
    h('span', { html: icon('repeat') }),
    h('span', null, h('b', null, 'Powtórka: '),
      n ? `${n} ${plural(n, 'pytanie czeka', 'pytania czekają', 'pytań czeka')} + ` : '',
      `mieszanka – ${from}.`));
}

function examCard(): HTMLElement {
  return h('button', { type: 'button', class: 'home-card exam', onclick: () => go('exam') },
    h('span', { html: icon('clock') }), h('span', null, h('b', null, 'Egzamin próbny'), ' – pełny arkusz z limitem czasu, punktami i omówieniem.'));
}

function installCard(): HTMLElement | null {
  if (iosInstallHint()) {
    // iPhone/iPad: instalacja tylko ręcznie z menu Udostępnij w Safari.
    const card: HTMLElement = h('div', { class: 'home-card soft' },
      h('span', { html: icon('install') }),
      h('span', null, h('b', null, 'E8 Mole na ekranie głównym: '),
        'w Safari stuknij Udostępnij (kwadrat ze strzałką w górę), a potem „Do ekranu początkowego”.'),
      h('button', { type: 'button', class: 'icon-btn small', 'aria-label': 'Ukryj podpowiedź', html: icon('close', 16),
        onclick: () => { hideIosHint(); card.remove(); } }));
    return card;
  }
  if (!installPromptAvailable()) return null;
  return h('button', { type: 'button', class: 'home-card soft', onclick: () => promptInstall() },
    h('span', { html: icon('install') }), 'Zainstaluj E8 Mole na ekranie głównym – działa też bez internetu.');
}

/** Raport tygodniowy – raz w tygodniu, jeśli w poprzednim tygodniu była nauka. */
function weeklyCard(s: SaveState): HTMLElement | null {
  const week = isoWeek();
  if (s.weeklyReportSeen === week) return null;
  const r = weeklyReport(s, lastWeekStart());
  if (!r.lessons) return null;
  const close = () => { s.weeklyReportSeen = week; save(); card.remove(); };
  const card = weeklyReportView(r, close);
  return card;
}

export function weeklyReportView(r: ReturnType<typeof weeklyReport>, onClose?: () => void): HTMLElement {
  const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`);
  return h('section', { class: 'home-card report' },
    h('div', { class: 'report-head' },
      h('h2', null, 'Raport tygodnia'),
      onClose ? h('button', { type: 'button', class: 'icon-btn small', 'aria-label': 'Zamknij raport', html: icon('close', 18), onclick: onClose }) : null),
    h('p', { class: 'muted small' }, `${r.from} – ${r.to}`),
    h('div', { class: 'report-grid' },
      h('span', null, 'Lekcje'), h('b', null, String(r.lessons)),
      h('span', null, 'XP'), h('b', null, String(r.xp)),
      h('span', null, 'Polski'), h('b', null, pct(r.accBySubject.polish)),
      h('span', null, 'Matematyka'), h('b', null, pct(r.accBySubject.math)),
      h('span', null, 'Angielski'), h('b', null, pct(r.accBySubject.english)),
      h('span', null, 'Najdłuższa seria'), h('b', null, String(r.bestStreak)),
      h('span', null, 'Najlepszy temat'), h('b', null, r.bestTopic ? topicName(r.bestTopic) : '–')),
    r.repeatTopics.length ? h('p', { class: 'small' }, h('b', null, 'Do powtórki: '), r.repeatTopics.map(topicName).join(', ')) : null);
}

function emptyCombo(examStage: boolean): HTMLElement {
  return h('section', { class: 'card center' },
    h('h2', null, 'Sekcje w przygotowaniu'),
    h('p', { class: 'muted' }, 'Dla tej klasy i semestru nie ma jeszcze lekcji. Możesz wybrać inny semestr albo zrobić powtórkę.'),
    h('div', { class: 'row gap center wrap' },
      h('button', { type: 'button', class: 'btn soft', onclick: () => go('grade') }, 'Zmień semestr'),
      examStage ? h('button', { type: 'button', class: 'btn primary', onclick: () => go('exam') }, 'Egzamin próbny') : null));
}

// ---------- mapa ----------

function mapView(s: SaveState, sections: Section[]): HTMLElement {
  const path = h('ol', { class: 'map', 'aria-label': 'Mapa sekcji' });
  const combo = comboOf(s);
  let zig = 0;
  const offset = () => ['0', '-70px', '-110px', '-70px', '0', '70px', '110px', '70px'][zig++ % 8];

  sections.forEach((sec, si) => {
    const st = sectionState(s, sections, si);
    const stLabel = { locked: 'zablokowana', available: 'dostępna', progress: 'w toku', done: 'ukończona' }[st];
    const secEl = h('li', { class: `map-section subj-${sec.subject} state-${st}` },
      h('div', { class: 'section-banner' },
        h('div', { class: 'banner-text' },
          h('p', { class: 'eyebrow' }, `${SUBJECT_NAMES[sec.subject]} · sekcja ${si + 1}`),
          h('h2', null, sec.theme),
          h('p', { class: 'small' }, sec.title),
          sec.refresher && st !== 'locked' ? h('button', { type: 'button', class: 'chip-btn small refresher-btn', onclick: () => go('refresher', { sectionId: sec.id }),
            html: `${icon('book', 16)}<span>Ściąga</span>` }) : null),
        h('span', { class: 'banner-state', title: `Sekcja ${stLabel}`, 'aria-label': `Sekcja ${stLabel}`,
          html: icon(st === 'done' ? 'star' : st === 'locked' ? 'lock' : 'flag', 26) })));

    const nodes = h('ol', { class: 'nodes' });
    if (st === 'locked') {
      nodes.append(h('li', { class: 'locked-note muted small' }, 'Ukończ poprzednią sekcję, aby odblokować.'));
    } else {
      sec.lessons.forEach((l, li) => {
        const ls = lessonState(s, sections, si, li);
        const isExam = l.type === 'exam';
        const label = `${l.title} – ${{ locked: 'zablokowana', available: 'dostępna', progress: 'w toku', done: 'ukończona' }[ls]}`;
        nodes.append(h('li', { class: 'node-wrap', style: `transform: translateX(${offset()})` },
          h('button', {
            type: 'button', class: `node state-${ls}` + (isExam ? ' exam' : ''), disabled: ls === 'locked', 'aria-label': label, title: l.title,
            html: icon(ls === 'done' ? 'check' : ls === 'locked' ? 'lock' : isExam ? 'pencil' : 'star', 30),
            onclick: () => startLesson({ kind: isExam ? 'exam' : 'regular', sectionId: sec.id, lessonId: l.id }),
          }),
          h('span', { class: 'node-label' }, l.title)));

        // Mini-gra po środkowej lekcji (nie blokuje dalszej drogi)
        if (li === minigameAfter(sec)) {
          const mg = combo.minigames[sec.id];
          const open = ls === 'done';
          nodes.append(h('li', { class: 'node-wrap', style: `transform: translateX(${offset()})` },
            h('button', {
              type: 'button', class: `node game ${mg ? 'state-done' : open ? 'state-available' : 'state-locked'}`, disabled: !open,
              'aria-label': `Mini-gra: ${sec.minigame === 'boss' ? 'walka z bossem' : 'łap odpowiedź'}${mg === 'skipped' ? ' (pominięta)' : ''}`,
              html: icon(sec.minigame === 'boss' ? 'sword' : 'gamepad', 30),
              onclick: () => go('minigame', { sectionId: sec.id }),
            }),
            h('span', { class: 'node-label' }, sec.minigame === 'boss' ? 'Boss' : 'Mini-gra')));
        }
      });
      if (st === 'done') {
        nodes.append(h('li', { class: 'node-wrap' },
          h('button', { type: 'button', class: 'btn soft small', onclick: () => go('story', { sectionId: sec.id }) }, 'Scenka i karta')));
      }
    }
    secEl.append(nodes);
    path.append(secEl);
  });

  // Klasa 8, semestr 2: na końcu trasy pełny egzamin próbny
  if (s.grade === 8 && s.semester === 2) {
    path.append(h('li', { class: 'map-section final' },
      h('button', { type: 'button', class: 'btn primary', onclick: () => go('exam') }, 'Meta: egzamin próbny')));
  }
  return path;
}
