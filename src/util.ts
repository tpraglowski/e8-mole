// =============================================================
// Drobne narzędzia: tworzenie elementów, daty, losowanie.
// =============================================================

type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> | null;

/**
 * Tworzy element HTML. Przykład:
 *   h('button', { class: 'btn', onclick: () => alert('hej') }, 'Kliknij')
 * Tekst wstawiamy zawsze przez textContent (bezpiecznie).
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, props?: Props, ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [key, val] of Object.entries(props)) {
      if (val === undefined || val === null || val === false) continue;
      if (key === 'class') el.className = String(val);
      else if (key === 'style') el.setAttribute('style', String(val));
      else if (key === 'html') el.innerHTML = String(val); // tylko dla naszych własnych SVG!
      else if (key.startsWith('on') && typeof val === 'function') {
        el.addEventListener(key.slice(2), val as EventListener);
      } else if (val === true) el.setAttribute(key, '');
      else el.setAttribute(key, String(val));
    }
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

/** Dzisiejsza data lokalna jako "RRRR-MM-DD". */
export function today(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Różnica w dniach między datami "RRRR-MM-DD" (b − a). */
export function daysBetween(a: string, b: string): number {
  const ta = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  const tb = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round((tb - ta) / 86400000);
}

/** Numer tygodnia ISO, np. "2026-W48". */
export function isoWeek(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Poniedziałek tygodnia dla podanej daty (jako "RRRR-MM-DD"). */
export function weekStart(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = x.getDay() || 7;
  x.setDate(x.getDate() - day + 1);
  return today(x);
}

/** Tasuje kopię tablicy. */
export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Prosty generator liczb losowych z ziarnem (powtarzalny). */
export function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash tekstu na liczbę (do ziaren). */
export function hashStr(s: string): number {
  let hsh = 2166136261;
  for (let i = 0; i < s.length; i++) hsh = Math.imul(hsh ^ s.charCodeAt(i), 16777619);
  return hsh >>> 0;
}

/** Odmiana polska: 1 dzień, 2 dni, 5 dni. */
export function plural(n: number, one: string, few: string, many: string): string {
  const n10 = n % 10, n100 = n % 100;
  if (n === 1) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}

/** Czy użytkownik prosi o ograniczenie animacji. */
export function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export const SUBJECT_NAMES: Record<string, string> = {
  polish: 'Polski', math: 'Matematyka', english: 'Angielski', mixed: 'Mieszane',
};
