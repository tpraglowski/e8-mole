// =============================================================
// Zapisany stan gry JEDNEGO profilu (dziecka).
// Ten sam obiekt trafia do localStorage i (po zalogowaniu) do Firestore.
// Każda zmiana budowy obiektu = nowa wersja + krok w migrate().
// =============================================================

import type { Grade, Semester, Subject } from '../types';
import type { QuestionHistory } from '../engine/leitner';
import type { RunState } from '../engine/adaptive';

export const STATE_VERSION = 3;

export interface AvatarOptions {
  body: string;    // kształt
  color: string;   // kolor
  hair: string;    // włosy / czapka
  acc: string;     // dodatek
}

export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  textSize: 'small' | 'normal' | 'large' | 'xl';
  easyFont: boolean;
  sound: boolean;
  music: boolean;
  crossReview: boolean;     // powtórki z wcześniejszych klas/semestrów
  examDate: string | null;  // brak domyślnej daty – ustawia rodzic
}

/** Postęp w jednej kombinacji klasa+semestr, np. "8-1". */
export interface ComboProgress {
  currentSection: string | null;
  currentLesson: string | null;
  completedLessons: string[];         // id lekcji
  minigames: Record<string, 'done' | 'skipped'>; // id sekcji → stan
  celebratedSections: string[];       // sekcje, dla których była już animacja
  celebratedSemester: boolean;
  refresherAsked: string[];           // sekcje, przy których zapytano już o powtórkę
}

/** Lekcja przerwana w połowie – wznawiana od tego samego pytania. */
export interface ActiveLesson {
  kind: 'regular' | 'exam' | 'recap' | 'mistakes' | 'daily';
  combo: string;
  sectionId: string | null;
  lessonId: string | null;
  run: RunState;
  xp: number;
  hintsUsed: string[];
  wrongTopics: Record<string, number>;
  startedAt: number;
  bestStreak?: number; // najdłuższa seria idealnych odpowiedzi w tej lekcji
  subject?: Subject;   // powtórka przed lekcją: z jakiego przedmiotu
}

export interface LessonLogEntry {
  date: string;
  kind: string;
  lessonId: string | null;
  subject: Subject | 'mixed';
  correct: number;   // dobre za pierwszym razem
  total: number;
  xp: number;
}

export interface LeagueState {
  week: string;      // np. "2026-W48"
  tier: number;      // 0 Brąz, 1 Srebro, 2 Złoto, 3 Platyna
  weeklyXp: number;
  lastResult: null | { week: string; rank: number; change: -1 | 0 | 1 };
}

export interface SaveState {
  version: number;
  profileId: string;
  nickname: string;
  avatar: AvatarOptions;
  grade: Grade | null;       // null = jeszcze nie wybrano (pierwsze uruchomienie)
  semester: Semester | null;
  combos: Record<string, ComboProgress>;
  xp: number;
  xpLog: Record<string, number>;                      // dzień → XP
  accLog: Record<string, { c: number; t: number }>;   // dzień → dobre/wszystkie
  streak: { count: number; best: number; lastDay: string | null };
  answerStreakBest: number;                           // najdłuższa seria idealnych odpowiedzi
  perfectStreak: number;                              // bieżąca seria idealnych odpowiedzi (bez błędu i podpowiedzi)
  history: Record<string, QuestionHistory>;           // id pytania → historia
  minigameHigh: Record<string, number>;               // id sekcji → rekord
  badges: Record<string, string>;                     // id odznaki → data zdobycia
  cards: string[];                                    // id sekcji z odblokowaną kartą
  league: LeagueState;
  lessonsLog: LessonLogEntry[];
  subjectsTried: Subject[];
  activeLesson: ActiveLesson | null;
  daily: { date: string | null; done: boolean };
  weeklyReportSeen: string | null;
  practiceBest: Record<string, number>;               // przedmiot → najlepszy % z egzaminu
  settings: Settings;
  updatedAt: number;
}

export function defaultSettings(): Settings {
  return {
    theme: 'auto', textSize: 'normal', easyFont: false,
    sound: true, music: false, crossReview: true, examDate: null,
  };
}

export function emptyCombo(): ComboProgress {
  return {
    currentSection: null, currentLesson: null, completedLessons: [],
    minigames: {}, celebratedSections: [], celebratedSemester: false, refresherAsked: [],
  };
}

export function defaultState(profileId: string, nickname: string, avatar?: AvatarOptions): SaveState {
  return {
    version: STATE_VERSION,
    profileId,
    nickname,
    avatar: avatar ?? { body: 'round', color: 'peach', hair: 'none', acc: 'none' },
    grade: null,
    semester: null,
    combos: {},
    xp: 0,
    xpLog: {},
    accLog: {},
    streak: { count: 0, best: 0, lastDay: null },
    answerStreakBest: 0,
    perfectStreak: 0,
    history: {},
    minigameHigh: {},
    badges: {},
    cards: [],
    league: { week: '', tier: 0, weeklyXp: 0, lastResult: null },
    lessonsLog: [],
    subjectsTried: [],
    activeLesson: null,
    daily: { date: null, done: false },
    weeklyReportSeen: null,
    practiceBest: {},
    settings: defaultSettings(),
    updatedAt: Date.now(),
  };
}

/** Klucz kombinacji klasa+semestr, np. "8-1". */
export function comboKey(grade: Grade, semester: Semester): string {
  return `${grade}-${semester}`;
}

/** Postęp bieżącej kombinacji (tworzy pusty, jeśli go nie ma). */
export function comboOf(s: SaveState, key?: string): ComboProgress {
  const k = key ?? (s.grade && s.semester ? comboKey(s.grade, s.semester) : '8-1');
  if (!s.combos[k]) s.combos[k] = emptyCombo();
  return s.combos[k];
}

/**
 * Migracja starszych zapisów do bieżącej wersji.
 * NIGDY nie kasujemy postępu – tylko dokładamy brakujące pola.
 */
export function migrate(raw: any): SaveState {
  if (!raw || typeof raw !== 'object') throw new Error('Nieprawidłowy zapis');
  let s = { ...raw };
  const v = typeof s.version === 'number' ? s.version : 1;

  if (v < 2) {
    // Wersja 1 trzymała ukończone lekcje w jednym polu "completed" (bez podziału na klasy).
    // Przenosimy je do kombinacji 8-1 (jedyna, która wtedy istniała).
    if (Array.isArray(s.completed)) {
      const c = emptyCombo();
      c.completedLessons = [...s.completed];
      s.combos = { ...(s.combos ?? {}), '8-1': { ...c, ...(s.combos?.['8-1'] ?? {}) } };
      delete s.completed;
    }
  }

  // Wersja 3: doszło pole perfectStreak (seria idealnych odpowiedzi) – uzupełnia je krok poniżej (0).

  // Uzupełnij brakujące pola wartościami domyślnymi (bez nadpisywania istniejących).
  const d = defaultState(s.profileId ?? 'p1', s.nickname ?? 'Gracz');
  s = { ...d, ...s, settings: { ...d.settings, ...(s.settings ?? {}) } };
  s.streak = { ...d.streak, ...(s.streak ?? {}) };
  s.league = { ...d.league, ...(s.league ?? {}) };
  s.daily = { ...d.daily, ...(s.daily ?? {}) };
  for (const k of Object.keys(s.combos)) s.combos[k] = { ...emptyCombo(), ...s.combos[k] };
  s.version = STATE_VERSION;
  return s as SaveState;
}

/** Miara postępu do porównania kopii lokalnej i chmurowej. */
export function progressScore(s: SaveState): number {
  const lessons = Object.values(s.combos).reduce((n, c) => n + c.completedLessons.length, 0);
  return s.xp + lessons * 50 + Object.keys(s.history).length;
}
