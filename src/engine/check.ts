// =============================================================
// Sprawdzanie odpowiedzi.
// - Liczby: 0,5 = 0.5 = 1/2 = 2/4, "1 1/2" = 1,5, "-3" itd.
// - Tekst: bez znaczenia wielkość liter i spacje na początku/końcu.
// =============================================================

/** Ujednolica tekst: małe litery, pojedyncze spacje, bez kropki na końcu. */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'") // różne apostrofy → '
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!]+$/, '')
    .trim();
}

/**
 * Zamienia tekst na liczbę albo zwraca null.
 * Obsługuje: przecinek dziesiętny, ułamki (3/4), liczby mieszane (1 1/2),
 * minus (- lub −), procenty (25% → 25), spacje w tysiącach (1 000).
 */
export function parseNumber(raw: string): number | null {
  let s = raw.trim().replace(/−/g, '-').replace(/%$/, '').trim();
  if (s === '') return null;
  s = s.replace(',', '.');

  // liczba mieszana: "1 1/2" lub "-2 3/4"
  const mixed = s.match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const den = Number(mixed[4]);
    if (den === 0) return null;
    const val = Number(mixed[2]) + Number(mixed[3]) / den;
    return mixed[1] === '-' ? -val : val;
  }
  // ułamek: "3/4", "-1/2", "1.5/3"
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (frac) {
    const den = Number(frac[2]);
    if (den === 0) return null;
    return Number(frac[1]) / den;
  }
  // zwykła liczba, ewentualnie ze spacjami tysięcy: "1 000"
  const plain = s.replace(/(\d)\s+(?=\d{3}\b)/g, '$1');
  if (/^-?\d+(\.\d+)?$/.test(plain) || /^-?\.\d+$/.test(plain)) return Number(plain);
  return null;
}

/** Czy dwie liczby są równe (z małą tolerancją na zaokrąglenia). */
export function numbersEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}

/**
 * Sprawdza wpisaną odpowiedź.
 * @param given    co wpisał uczeń
 * @param accepted poprawna odpowiedź lub lista akceptowanych wariantów
 * @param numeric  true = porównuj jako liczby; undefined = wykryj automatycznie
 */
export function checkTyped(given: string, accepted: string | string[], numeric?: boolean): boolean {
  const list = Array.isArray(accepted) ? accepted : [accepted];
  for (const ok of list) {
    const okNum = parseNumber(ok);
    const givenNum = parseNumber(given);
    const useNumbers = numeric ?? okNum !== null;
    if (useNumbers && okNum !== null && givenNum !== null) {
      if (numbersEqual(okNum, givenNum)) return true;
      continue;
    }
    if (normalizeText(given) === normalizeText(ok)) return true;
  }
  return false;
}

/** Jedna odpowiedź z listy (indeks). */
export function checkSingle(chosen: number | null, answer: number): boolean {
  return chosen === answer;
}

/** Kilka odpowiedzi – zbiory muszą być identyczne. */
export function checkMultiple(chosen: number[], answer: number[]): boolean {
  if (chosen.length !== answer.length) return false;
  const a = [...chosen].sort();
  const b = [...answer].sort();
  return a.every((v, i) => v === b[i]);
}

/** Ułóż wyrazy: porównujemy zdanie po złożeniu (bez wielkości liter). */
export function checkOrder(chosen: string[], answer: string[]): boolean {
  return normalizeText(chosen.join(' ')) === normalizeText(answer.join(' '));
}
