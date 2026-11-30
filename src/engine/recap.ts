// =============================================================
// Skład lekcji "Powtórka" (przypomnienie na start sesji).
// 1. Najpierw pytania zaległe wg Leitnera (najstarsze najpierw).
// 2. Wolne miejsca wypełniamy mieszanką z różnych źródeł:
//    wcześniejsze klasy (4, 5, 6…) i wcześniejsze/bieżący semestr –
//    po kolei z każdego źródła, żeby powtórka była naprawdę wymieszana.
// Funkcja jest czysta (bez DOM i treści), więc łatwo ją testować.
// =============================================================

import { shuffle } from '../util';

export interface RecapCandidate {
  id: string;
  source: string; // np. "4", "5", "6", "7-1", "7-2"
}

export function buildRecap(due: string[], candidates: RecapCandidate[], max: number, rnd: () => number = Math.random): string[] {
  const out = due.slice(0, max);
  const taken = new Set(out);
  // Grupy pytań wg źródła, każda grupa potasowana.
  const groups = new Map<string, string[]>();
  for (const c of candidates) {
    if (taken.has(c.id)) continue;
    if (!groups.has(c.source)) groups.set(c.source, []);
    groups.get(c.source)!.push(c.id);
  }
  const queues = shuffle([...groups.values()].map((g) => shuffle(g, rnd)), rnd);
  // Na zmianę po jednym pytaniu z każdego źródła.
  while (out.length < max && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (out.length >= max) break;
      const id = q.shift();
      if (id && !taken.has(id)) { out.push(id); taken.add(id); }
    }
  }
  return out;
}
