// =============================================================
// Powtórki w odstępach (system Leitnera, 5 pudełek).
// Pudełko 1 → powtórka za 1 dzień, 2 → 3 dni, 3 → 7, 4 → 14, 5 → 30.
// Dobra odpowiedź: pudełko wyżej. Zła: z powrotem do pudełka 1.
// =============================================================

export const INTERVALS = [1, 3, 7, 14, 30];

/** Historia jednego pytania (zapisywana w stanie gry). */
export interface QuestionHistory {
  box: number;        // 1..5
  due: string;        // data następnej powtórki, "RRRR-MM-DD"
  seen: number;       // ile razy odpowiadano
  correct: number;
  wrong: number;
  lastAnswer: 'ok' | 'bad';
  lastSeen: string;   // data ostatniej odpowiedzi
}

/** Dodaje dni do daty w formacie "RRRR-MM-DD". */
export function addDays(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Aktualizuje historię pytania po odpowiedzi. Zwraca NOWY obiekt. */
export function schedule(prev: QuestionHistory | undefined, correct: boolean, today: string): QuestionHistory {
  const base: QuestionHistory = prev ?? {
    box: 0, due: today, seen: 0, correct: 0, wrong: 0, lastAnswer: 'ok', lastSeen: today,
  };
  const box = correct ? Math.min(5, Math.max(1, base.box + 1)) : 1;
  return {
    box,
    due: addDays(today, INTERVALS[box - 1]),
    seen: base.seen + 1,
    correct: base.correct + (correct ? 1 : 0),
    wrong: base.wrong + (correct ? 0 : 1),
    lastAnswer: correct ? 'ok' : 'bad',
    lastSeen: today,
  };
}

/** Czy pytanie czeka na powtórkę dzisiaj (lub wcześniej). */
export function isDue(h: QuestionHistory, today: string): boolean {
  return h.due <= today;
}

/**
 * Wybiera pytania do powtórki: tylko zaległe, najstarsze najpierw.
 * @param history   historia wszystkich pytań
 * @param today     dzisiejsza data
 * @param allowed   funkcja filtrująca (np. tylko bieżąca klasa)
 * @param max       maksymalna liczba pytań
 */
export function pickDue(
  history: Record<string, QuestionHistory>,
  today: string,
  allowed: (id: string) => boolean,
  max: number,
): string[] {
  return Object.entries(history)
    .filter(([id, h]) => isDue(h, today) && allowed(id))
    .sort((a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : a[1].box - b[1].box))
    .slice(0, max)
    .map(([id]) => id);
}

/** Opanowanie 0..1 – im wyższe pudełko i lepsza skuteczność, tym lepiej. */
export function mastery(h: QuestionHistory): number {
  const acc = h.seen ? h.correct / h.seen : 0;
  return 0.6 * (h.box / 5) + 0.4 * acc;
}
