// =============================================================
// Postęp gracza: XP, seria dni, odznaki, liga, odblokowywanie.
// Funkcje działają na obiekcie stanu (bez DOM), więc łatwo je testować.
// =============================================================

import type { Section, Subject } from '../types';
import { schedule } from '../engine/leitner';
import { comboOf, type SaveState } from './state';
import { daysBetween, hashStr, isoWeek, seeded, today } from '../util';

// ---------- XP i seria ----------

export const XP = {
  correct: 10,        // dobra odpowiedź za pierwszym razem
  withHint: 5,        // dobra, ale z podpowiedzią
  retry: 3,           // dobra przy ponownej próbie
  lessonDone: 10,     // bonus za skończoną lekcję
  perfect: 5,         // bonus za ≥ 90%
  bossWin: 30,        // wygrana z bossem
};

export function addXp(s: SaveState, amount: number) {
  if (amount <= 0) return;
  const d = today();
  s.xp += amount;
  s.xpLog[d] = (s.xpLog[d] ?? 0) + amount;
  ensureLeagueWeek(s);
  s.league.weeklyXp += amount;
}

/** Zapis odpowiedzi do historii (Leitner) i statystyk dnia. */
export function recordAnswer(s: SaveState, questionId: string, correct: boolean) {
  const d = today();
  s.history[questionId] = schedule(s.history[questionId], correct, d);
  const acc = (s.accLog[d] ??= { c: 0, t: 0 });
  acc.t++;
  if (correct) acc.c++;
}

/** Aktywność dnia podtrzymuje serię (lekcja lub wyzwanie dnia). */
export function markActiveDay(s: SaveState) {
  const d = today();
  const last = s.streak.lastDay;
  if (last === d) return;
  if (last && daysBetween(last, d) === 1) s.streak.count++;
  else s.streak.count = 1;
  s.streak.lastDay = d;
  s.streak.best = Math.max(s.streak.best, s.streak.count);
}

/** Seria wyświetlana dziś (0, jeśli przerwana). */
export function currentStreak(s: SaveState): number {
  const last = s.streak.lastDay;
  if (!last) return 0;
  return daysBetween(last, today()) <= 1 ? s.streak.count : 0;
}

// ---------- sekcje i lekcje ----------

export type NodeState = 'locked' | 'available' | 'progress' | 'done';

export function isLessonDone(s: SaveState, lessonId: string, combo?: string): boolean {
  return comboOf(s, combo).completedLessons.includes(lessonId);
}

export function isSectionDone(s: SaveState, sec: Section): boolean {
  const c = comboOf(s, `${sec.grade}-${sec.semester}`);
  return sec.lessons.every((l) => c.completedLessons.includes(l.id));
}

/** Stan sekcji na mapie. Kolejność ścisła: następna otwiera się po poprzedniej. */
export function sectionState(s: SaveState, sections: Section[], index: number): NodeState {
  const sec = sections[index];
  if (isSectionDone(s, sec)) return 'done';
  const prevDone = index === 0 || isSectionDone(s, sections[index - 1]);
  if (!prevDone) return 'locked';
  const c = comboOf(s, `${sec.grade}-${sec.semester}`);
  return sec.lessons.some((l) => c.completedLessons.includes(l.id)) ? 'progress' : 'available';
}

/** Stan lekcji w sekcji (lekcje też w ustalonej kolejności). */
export function lessonState(s: SaveState, sections: Section[], secIndex: number, lessonIndex: number): NodeState {
  const secState = sectionState(s, sections, secIndex);
  if (secState === 'locked') return 'locked';
  const sec = sections[secIndex];
  const l = sec.lessons[lessonIndex];
  if (isLessonDone(s, l.id, `${sec.grade}-${sec.semester}`)) return 'done';
  const prevDone = lessonIndex === 0 || isLessonDone(s, sec.lessons[lessonIndex - 1].id, `${sec.grade}-${sec.semester}`);
  if (!prevDone) return 'locked';
  const active = s.activeLesson;
  return active && active.lessonId === l.id ? 'progress' : 'available';
}

/** Po której lekcji stoi mini-gra (po środkowej). */
export function minigameAfter(sec: Section): number {
  return Math.ceil(sec.lessons.length / 2) - 1;
}

export function isSemesterDone(s: SaveState, sections: Section[]): boolean {
  return sections.length > 0 && sections.every((sec) => isSectionDone(s, sec));
}

/** Ile lekcji zostało w bieżącej klasie i semestrze. */
export function lessonsLeft(s: SaveState, sections: Section[]): number {
  return sections.reduce((n, sec) => n + sec.lessons.filter((l) => !isLessonDone(s, l.id, `${sec.grade}-${sec.semester}`)).length, 0);
}

export function markSubjectTried(s: SaveState, subj: Subject) {
  if (!s.subjectsTried.includes(subj)) s.subjectsTried.push(subj);
}

// ---------- odznaki ----------

export interface BadgeDef { id: string; name: string; desc: string; icon: string }

export const BADGES: BadgeDef[] = [
  { id: 'streak3', name: 'Rozgrzewka', desc: 'Ucz się 3 dni z rzędu', icon: 'flame' },
  { id: 'streak7', name: 'Tydzień nauki', desc: 'Ucz się 7 dni z rzędu', icon: 'flame' },
  { id: 'streak30', name: 'Miesiąc mocy', desc: 'Ucz się 30 dni z rzędu', icon: 'flame' },
  { id: 'acc90', name: 'Celne oko', desc: 'Zdobądź co najmniej 90% w lekcji', icon: 'target' },
  { id: 'section1', name: 'Pierwszy przystanek', desc: 'Ukończ pierwszą sekcję', icon: 'flag' },
  { id: 'section3', name: 'Podróżnik', desc: 'Ukończ 3 sekcje', icon: 'map' },
  { id: 'section6', name: 'Odkrywca', desc: 'Ukończ 6 sekcji', icon: 'compass' },
  { id: 'semester', name: 'Semestr zaliczony', desc: 'Ukończ wszystkie sekcje semestru', icon: 'trophy' },
  { id: 'allSubjects', name: 'Wszechstronny', desc: 'Zrób lekcję z każdego przedmiotu', icon: 'book' },
];

export function badgeName(id: string): string {
  return BADGES.find((b) => b.id === id)?.name ?? id;
}

/** Sprawdza warunki i przyznaje nowe odznaki. Zwraca listę nowych. */
export function checkBadges(s: SaveState, ctx: { lessonAccuracy?: number; allSections?: Section[]; semesterDone?: boolean }): string[] {
  const got: string[] = [];
  const give = (id: string) => {
    if (!s.badges[id]) { s.badges[id] = today(); got.push(id); }
  };
  const st = s.streak.count;
  if (st >= 3) give('streak3');
  if (st >= 7) give('streak7');
  if (st >= 30) give('streak30');
  if ((ctx.lessonAccuracy ?? 0) >= 0.9) give('acc90');
  if (ctx.allSections) {
    const done = ctx.allSections.filter((sec) => isSectionDone(s, sec)).length;
    if (done >= 1) give('section1');
    if (done >= 3) give('section3');
    if (done >= 6) give('section6');
  }
  if (ctx.semesterDone) give('semester');
  if (['polish', 'math', 'english'].every((x) => s.subjectsTried.includes(x as Subject))) give('allSubjects');
  return got;
}

// ---------- liga tygodniowa (rywale symulowani lokalnie) ----------

export const TIERS = ['Brąz', 'Srebro', 'Złoto', 'Platyna'];
const RIVAL_NAMES = ['Bystry Jeż', 'Cicha Sowa', 'Szybka Wiewiórka', 'Mądry Borsuk', 'Wesoła Wydra',
  'Dzielny Lis', 'Senny Bóbr', 'Sprytna Kuna', 'Rudy Rysiek', 'Zwinna Jaszczurka', 'Pracowity Mrówek'];

export interface Rival { name: string; xp: number; me?: boolean }

/** Rywale w danym tygodniu – deterministycznie z ziarna (tydzień + profil + liga). */
export function rivalsFor(s: SaveState, week: string, progress: number): Rival[] {
  const rnd = seeded(hashStr(week + s.profileId + s.league.tier));
  const names = [...RIVAL_NAMES].sort(() => rnd() - 0.5).slice(0, 9);
  const base = [60, 110, 170, 240][s.league.tier] ?? 100;
  return names.map((name) => ({ name, xp: Math.round(base * (0.3 + rnd() * 1.6) * progress) }));
}

/** Część tygodnia, która minęła (0..1). */
export function weekProgress(d = new Date()): number {
  const day = (d.getDay() || 7) - 1; // pon = 0
  return Math.min(1, (day + d.getHours() / 24 + 0.15) / 7);
}

/** Tabela ligi z graczem. */
export function leagueTable(s: SaveState): Rival[] {
  ensureLeagueWeek(s);
  const table = rivalsFor(s, s.league.week, weekProgress());
  table.push({ name: s.nickname, xp: s.league.weeklyXp, me: true });
  return table.sort((a, b) => b.xp - a.xp);
}

/** Nowy tydzień: rozlicz poprzedni (awans top 3, spadek ostatnie 3). */
export function ensureLeagueWeek(s: SaveState) {
  const w = isoWeek();
  if (s.league.week === w) return;
  if (s.league.week) {
    const table = rivalsFor(s, s.league.week, 1);
    table.push({ name: s.nickname, xp: s.league.weeklyXp, me: true });
    table.sort((a, b) => b.xp - a.xp);
    const rank = table.findIndex((r) => r.me) + 1;
    let change: -1 | 0 | 1 = 0;
    if (rank <= 3 && s.league.tier < 3) change = 1;
    else if (rank >= table.length - 2 && s.league.tier > 0) change = -1;
    s.league.tier += change;
    s.league.lastResult = { week: s.league.week, rank, change };
  }
  s.league.week = w;
  s.league.weeklyXp = 0;
}
