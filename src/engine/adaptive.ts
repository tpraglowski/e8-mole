// =============================================================
// Przebieg lekcji z dopasowaniem trudności.
// - Dwie złe odpowiedzi z rzędu → następne pytanie łatwiejsze.
// - Cztery dobre z rzędu → następne trudniejsze.
// - Zła odpowiedź → pytanie wraca na koniec tej samej lekcji.
// - Pytania biorę TYLKO z puli tej lekcji (nie wychodzimy poza temat).
// Stan lekcji to zwykły obiekt, który da się zapisać w localStorage.
// =============================================================

import type { Difficulty } from '../types';

export interface RunState {
  pool: string[];          // pytania jeszcze nie zadane
  retry: string[];         // pytania do ponowienia (po złej odpowiedzi)
  current: string | null;  // pytanie na ekranie
  currentIsRetry: boolean;
  target: number;          // ile nowych pytań zadać w lekcji
  served: number;          // ile nowych już zadano
  level: Difficulty;       // bieżący poziom trudności
  okStreak: number;
  badStreak: number;
  firstTry: Record<string, boolean>; // wynik za pierwszym podejściem
}

/** Tworzy nowy przebieg. difficulties: poziom trudności każdego pytania. */
export function startRun(ids: string[], target: number, difficulties: Record<string, Difficulty>): RunState {
  const levels = ids.map((id) => difficulties[id] ?? 2);
  // Zaczynamy od najłatwiejszego dostępnego poziomu (ale nie wyżej niż 2).
  const startLevel = Math.min(2, Math.min(...levels)) as Difficulty;
  const run: RunState = {
    pool: [...ids],
    retry: [],
    current: null,
    currentIsRetry: false,
    target: Math.min(target, ids.length),
    served: 0,
    level: startLevel,
    okStreak: 0,
    badStreak: 0,
    firstTry: {},
  };
  return nextQuestion(run, difficulties);
}

/** Wybiera następne pytanie (zmienia i zwraca ten sam obiekt). */
export function nextQuestion(run: RunState, difficulties: Record<string, Difficulty>): RunState {
  if (run.served < run.target && run.pool.length > 0) {
    // Najbliższy poziom trudności; przy remisie – kolejność z pliku.
    let bestIdx = 0;
    let bestDist = Infinity;
    run.pool.forEach((id, i) => {
      const dist = Math.abs((difficulties[id] ?? 2) - run.level);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    });
    run.current = run.pool.splice(bestIdx, 1)[0];
    run.currentIsRetry = false;
    run.served++;
  } else if (run.retry.length > 0) {
    run.current = run.retry.shift()!;
    run.currentIsRetry = true;
  } else {
    run.current = null; // koniec lekcji
  }
  return run;
}

/** Zapisuje odpowiedź na bieżące pytanie i ustawia poziom trudności. */
export function answerCurrent(run: RunState, correct: boolean): RunState {
  const id = run.current;
  if (!id) return run;
  if (!run.currentIsRetry) run.firstTry[id] = correct;
  if (correct) {
    run.okStreak++;
    run.badStreak = 0;
    if (run.okStreak >= 4) {
      run.level = Math.min(3, run.level + 1) as Difficulty;
      run.okStreak = 0;
    }
  } else {
    run.badStreak++;
    run.okStreak = 0;
    run.retry.push(id); // wraca na koniec lekcji
    if (run.badStreak >= 2) {
      run.level = Math.max(1, run.level - 1) as Difficulty;
      run.badStreak = 0;
    }
  }
  return run;
}

/** Postęp 0..1 do paska u góry lekcji. */
export function progressOf(run: RunState): number {
  const total = run.target + run.retry.length + (run.currentIsRetry ? 1 : 0);
  const done = run.served - (run.current && !run.currentIsRetry ? 1 : 0);
  return total ? Math.max(0, Math.min(1, done / total)) : 1;
}
