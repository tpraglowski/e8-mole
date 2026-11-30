// =============================================================
// Ilustracje kart kolekcjonerskich – proste, własne rysunki SVG.
// Nowa karta = nowy klucz tutaj + "card.art" w pliku sekcji.
// Zablokowana karta = sylwetka (jednolity kolor).
// =============================================================

const ART: Record<string, string> = {
  // Drzewo, na którym zamiast liści rosną książki
  'book-tree': `
    <rect x="54" y="70" width="12" height="38" rx="4" fill="#b08968"/>
    <circle cx="60" cy="52" r="30" fill="#b8e3cf"/>
    <rect x="38" y="38" width="14" height="10" rx="2" fill="#f4a7a7"/>
    <rect x="62" y="30" width="14" height="10" rx="2" fill="#9cc3f0"/>
    <rect x="66" y="56" width="14" height="10" rx="2" fill="#f3e3a1"/>
    <rect x="44" y="60" width="14" height="10" rx="2" fill="#d6c4ee"/>
    <ellipse cx="60" cy="110" rx="34" ry="5" fill="#e6dccf"/>`,
  // Most z łuków podzielonych na równe części (ułamki)
  'fraction-bridge': `
    <rect x="10" y="80" width="100" height="10" rx="3" fill="#7aaee8"/>
    <path d="M16 80 a22 22 0 0 1 44 0" fill="none" stroke="#9cc3f0" stroke-width="7"/>
    <path d="M60 80 a22 22 0 0 1 44 0" fill="none" stroke="#9cc3f0" stroke-width="7"/>
    <path d="M38 58v22M27 62l4 18M49 62l-4 18M82 58v22M71 62l4 18M93 62l-4 18" stroke="#c4dcf7" stroke-width="2"/>
    <path d="M10 100 q12 -6 25 0 t25 0 t25 0 t25 0" fill="none" stroke="#c4dcf7" stroke-width="4"/>
    <text x="60" y="36" text-anchor="middle" font-size="18" font-weight="700" fill="#4f7fbf">½ + ¼</text>`,
  // Filiżanka z parującą herbatą i zegarem (dzień codzienny)
  'teacup-clock': `
    <circle cx="82" cy="34" r="20" fill="#e2f5e8" stroke="#7cc89a" stroke-width="4"/>
    <path d="M82 22v12l8 5" stroke="#4f9c6f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M22 62h52v14a22 22 0 0 1-22 22h-8a22 22 0 0 1-22-22z" fill="#9fd8b5"/>
    <path d="M74 68h6a9 9 0 0 1 0 18h-6" fill="none" stroke="#9fd8b5" stroke-width="5"/>
    <path d="M36 56q-6 -8 0 -16M48 56q-6 -8 0 -16M60 56q-6 -8 0 -16" stroke="#c6eacf" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="104" rx="36" ry="5" fill="#c6eacf"/>`,
  star: `<path d="M60 18l12 26 28 4-20 20 5 28-25-14-25 14 5-28-20-20 28-4z" fill="#f3e3a1"/>`,
};

/** Zwraca SVG karty. locked = sylwetka. */
export function cardArt(key: string, unlocked: boolean): string {
  const body = ART[key] ?? ART.star;
  const inner = unlocked ? body : `<g class="silhouette">${body}</g>`;
  return `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">${inner}</svg>`;
}
