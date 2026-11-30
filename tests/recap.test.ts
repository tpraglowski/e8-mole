// Testy składu powtórki: zaległe najpierw, reszta wymieszana ze wszystkich źródeł.
import { describe, expect, it } from 'vitest';
import { buildRecap, type RecapCandidate } from '../src/engine/recap';
import { seeded } from '../src/util';

// Uczeń w klasie 7, semestr 2: źródła to klasy 4, 5, 6 oraz semestry 7-1 i 7-2.
const SOURCES = ['4', '5', '6', '7-1', '7-2'];
const candidates: RecapCandidate[] = SOURCES.flatMap((src) =>
  Array.from({ length: 10 }, (_, i) => ({ id: `${src}-q${i}`, source: src })));

describe('powtórka', () => {
  it('zaległe pytania idą pierwsze', () => {
    const out = buildRecap(['due1', 'due2'], candidates, 8, seeded(1));
    expect(out.slice(0, 2)).toEqual(['due1', 'due2']);
    expect(out).toHaveLength(8);
  });

  it('bez zaległych miesza wszystkie źródła (semestr 1, semestr 2 i klasy 4–6)', () => {
    const out = buildRecap([], candidates, 8, seeded(7));
    const used = new Set(out.map((id) => id.split('-q')[0]));
    for (const src of SOURCES) expect(used, `brak źródła ${src}`).toContain(src);
  });

  it('nie powtarza pytań i nie przekracza limitu', () => {
    const out = buildRecap(['4-q0'], candidates, 8, seeded(3));
    expect(new Set(out).size).toBe(out.length);
    expect(out.length).toBeLessThanOrEqual(8);
  });

  it('gdy pytań jest mało, bierze tyle, ile jest', () => {
    expect(buildRecap([], candidates.slice(0, 3), 8)).toHaveLength(3);
  });
});
