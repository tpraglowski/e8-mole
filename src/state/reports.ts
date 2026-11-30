// =============================================================
// Raport tygodniowy i opanowanie tematów – liczone z zapisanej
// historii, bez serwera.
// =============================================================

import { questionById, subjectOfTopic } from '../content';
import { mastery } from '../engine/leitner';
import type { Subject } from '../types';
import { today, weekStart } from '../util';
import type { SaveState } from './state';

export interface TopicMastery { topic: string; subject: Subject | undefined; value: number; seen: number }

/** Opanowanie każdego tematu (0..1) na podstawie historii pytań. */
export function topicMastery(s: SaveState): TopicMastery[] {
  const acc = new Map<string, { sum: number; n: number; seen: number }>();
  for (const [id, hh] of Object.entries(s.history)) {
    const ref = questionById(id);
    if (!ref) continue;
    const t = ref.q.topic;
    const a = acc.get(t) ?? { sum: 0, n: 0, seen: 0 };
    a.sum += mastery(hh); a.n++; a.seen += hh.seen;
    acc.set(t, a);
  }
  return [...acc.entries()].map(([topic, a]) => ({ topic, subject: subjectOfTopic(topic), value: a.sum / a.n, seen: a.seen }));
}

export interface WeeklyReport {
  from: string; to: string;
  lessons: number; xp: number;
  accBySubject: Record<string, number | null>;
  bestStreak: number;
  bestTopic: string | null;
  repeatTopics: string[];
}

/** Raport za tydzień zaczynający się w poniedziałek `from`. */
export function weeklyReport(s: SaveState, from: string): WeeklyReport {
  const end = new Date(from + 'T12:00:00');
  end.setDate(end.getDate() + 6);
  const to = today(end);
  const inWeek = (d: string) => d >= from && d <= to;
  const logs = s.lessonsLog.filter((l) => inWeek(l.date));
  const accBySubject: Record<string, number | null> = {};
  for (const subj of ['polish', 'math', 'english']) {
    const L = logs.filter((l) => l.subject === subj);
    const t = L.reduce((n, l) => n + l.total, 0);
    accBySubject[subj] = t ? L.reduce((n, l) => n + l.correct, 0) / t : null;
  }
  const xp = Object.entries(s.xpLog).filter(([d]) => inWeek(d)).reduce((n, [, v]) => n + v, 0);
  const tm = topicMastery(s).filter((t) => t.seen > 0).sort((a, b) => b.value - a.value);
  return {
    from, to, lessons: logs.length, xp, accBySubject,
    bestStreak: s.streak.best,
    bestTopic: tm[0]?.topic ?? null,
    repeatTopics: tm.slice(-3).reverse().filter((t) => t.value < 0.6).map((t) => t.topic),
  };
}

/** Poniedziałek poprzedniego tygodnia. */
export function lastWeekStart(): string {
  const d = new Date(weekStart() + 'T12:00:00');
  d.setDate(d.getDate() - 7);
  return today(d);
}
