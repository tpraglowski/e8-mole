// Testy powtórek (Leitner) i dopasowania trudności w lekcji.
import { describe, expect, it } from 'vitest';
import { addDays, INTERVALS, isDue, pickDue, schedule } from '../src/engine/leitner';
import { answerCurrent, nextQuestion, startRun } from '../src/engine/adaptive';
import type { Difficulty } from '../src/types';

const T = '2026-11-30';

describe('Leitner', () => {
  it('interwały 1, 3, 7, 14, 30 dni', () => {
    expect(INTERVALS).toEqual([1, 3, 7, 14, 30]);
  });
  it('dobra odpowiedź przesuwa o pudełko wyżej', () => {
    let h = schedule(undefined, true, T);
    expect(h.box).toBe(1);
    expect(h.due).toBe(addDays(T, 1));
    h = schedule(h, true, T);
    expect(h.box).toBe(2);
    expect(h.due).toBe(addDays(T, 3));
  });
  it('nie wychodzi ponad pudełko 5', () => {
    let h = schedule(undefined, true, T);
    for (let i = 0; i < 10; i++) h = schedule(h, true, T);
    expect(h.box).toBe(5);
    expect(h.due).toBe(addDays(T, 30));
  });
  it('zła odpowiedź wraca do pudełka 1', () => {
    let h = schedule(undefined, true, T);
    h = schedule(h, true, T);
    h = schedule(h, true, T);
    h = schedule(h, false, T);
    expect(h.box).toBe(1);
    expect(h.due).toBe(addDays(T, 1));
    expect(h.wrong).toBe(1);
    expect(h.correct).toBe(3);
  });
  it('addDays przechodzi przez miesiące i lata', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('pickDue: tylko zaległe, najstarsze najpierw, z filtrem', () => {
    const base = schedule(undefined, true, '2026-11-20');
    const hist = {
      a: { ...base, due: '2026-11-25' },
      b: { ...base, due: '2026-11-21' },
      c: { ...base, due: '2026-12-05' },
      d: { ...base, due: '2026-11-22' },
    };
    expect(pickDue(hist, T, () => true, 10)).toEqual(['b', 'd', 'a']);
    expect(pickDue(hist, T, (id) => id !== 'd', 10)).toEqual(['b', 'a']);
    expect(pickDue(hist, T, () => true, 2)).toEqual(['b', 'd']);
    expect(isDue(hist.c, T)).toBe(false);
  });
});

describe('Przebieg lekcji', () => {
  const diffs: Record<string, Difficulty> = { q1: 1, q2: 1, q3: 2, q4: 2, q5: 3, q6: 3 };
  it('zła odpowiedź wraca na koniec lekcji', () => {
    const run = startRun(['q1', 'q2'], 2, diffs);
    const first = run.current!;
    answerCurrent(run, false);
    nextQuestion(run, diffs);
    answerCurrent(run, true);
    nextQuestion(run, diffs);
    expect(run.current).toBe(first);
    expect(run.currentIsRetry).toBe(true);
    answerCurrent(run, true);
    nextQuestion(run, diffs);
    expect(run.current).toBeNull();
    expect(run.firstTry[first]).toBe(false); // liczy się pierwsze podejście
  });
  it('4 dobre z rzędu podnoszą trudność, 2 złe obniżają', () => {
    const run = startRun(['q1', 'q2', 'q3', 'q4', 'q5', 'q6'], 6, diffs);
    expect(run.level).toBe(1);
    for (let i = 0; i < 4; i++) { answerCurrent(run, true); nextQuestion(run, diffs); }
    expect(run.level).toBe(2);
    answerCurrent(run, false); nextQuestion(run, diffs);
    answerCurrent(run, false); nextQuestion(run, diffs);
    expect(run.level).toBe(1);
  });
  it('nigdy nie bierze pytań spoza lekcji i kończy się', () => {
    const ids = ['q1', 'q3', 'q5'];
    const run = startRun(ids, 3, diffs);
    let steps = 0;
    while (run.current && steps++ < 50) {
      expect(ids).toContain(run.current);
      answerCurrent(run, steps % 2 === 0);
      nextQuestion(run, diffs);
    }
    expect(run.current).toBeNull();
  });
});
