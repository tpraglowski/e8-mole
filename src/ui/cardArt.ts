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
  // --- klasa 7, semestr 1 ---
  // Świeca w lichtarzu z trzema płomykami-duszkami
  candle: `
    <ellipse cx="60" cy="104" rx="34" ry="6" fill="#fbe3e3"/>
    <path d="M34 98h52l-6 6H40z" fill="#e58b8b"/>
    <rect x="48" y="48" width="24" height="50" rx="4" fill="#fde2e2"/>
    <path d="M48 56q6 4 12 0t12 0" fill="none" stroke="#f4a7a7" stroke-width="3"/>
    <path d="M60 22c6 8 8 13 8 17a8 8 0 0 1-16 0c0-4 2-9 8-17z" fill="#f3e3a1"/>
    <path d="M60 30c3 4 4 7 4 9a4 4 0 0 1-8 0c0-2 1-5 4-9z" fill="#e9c46a"/>
    <circle cx="28" cy="34" r="5" fill="#f7c6c6"/><circle cx="92" cy="30" r="4" fill="#f7c6c6"/><circle cx="86" cy="54" r="3" fill="#f7c6c6"/>`,
  // Wieża z klocków, każdy piętro to kolejna potęga
  'power-tower': `
    <ellipse cx="60" cy="106" rx="38" ry="5" fill="#e1edfb"/>
    <rect x="28" y="80" width="64" height="24" rx="4" fill="#7aaee8"/>
    <rect x="38" y="58" width="44" height="22" rx="4" fill="#9cc3f0"/>
    <rect x="46" y="38" width="28" height="20" rx="4" fill="#c4dcf7"/>
    <rect x="52" y="22" width="16" height="16" rx="3" fill="#e1edfb"/>
    <text x="60" y="97" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">2³</text>
    <text x="60" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="#3d6ea8">2²</text>
    <text x="60" y="53" text-anchor="middle" font-size="11" font-weight="700" fill="#3d6ea8">2¹</text>`,
  // Walizka z naklejkami z podróży
  suitcase: `
    <ellipse cx="60" cy="104" rx="38" ry="5" fill="#e0f3e7"/>
    <path d="M48 36v-8a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v8" fill="none" stroke="#2f7d50" stroke-width="5"/>
    <rect x="22" y="36" width="76" height="62" rx="10" fill="#6fbe8e"/>
    <path d="M40 36v62M80 36v62" stroke="#4f9c6f" stroke-width="4"/>
    <circle cx="60" cy="58" r="9" fill="#f3e3a1"/>
    <rect x="50" y="74" width="20" height="12" rx="3" fill="#f4a7a7" transform="rotate(-10 60 80)"/>
    <circle cx="34" cy="100" r="4" fill="#4a4458"/><circle cx="86" cy="100" r="4" fill="#4a4458"/>`,
  // --- klasa 7, semestr 2 ---
  // Mur zamkowy przedzielony na pół (o niego toczy się spór)
  'castle-wall': `
    <ellipse cx="60" cy="106" rx="44" ry="5" fill="#fbe3e3"/>
    <path d="M16 102V48h10v-8h10v8h10v-8h10v8h4v54z" fill="#f4a7a7"/>
    <path d="M64 102V48h4v-8h10v8h10v-8h10v8h6v54z" fill="#e58b8b"/>
    <path d="M60 30v74" stroke="#a54646" stroke-width="3" stroke-dasharray="6 5"/>
    <path d="M30 70h20M30 84h20M74 70h20M74 84h20" stroke="#fde2e2" stroke-width="3"/>
    <path d="M60 30l14 6-14 6z" fill="#f3e3a1"/>`,
  // Waga szalkowa w równowadze (równanie)
  scales: `
    <ellipse cx="60" cy="106" rx="34" ry="5" fill="#e1edfb"/>
    <path d="M60 24v74M42 100h36" stroke="#3d6ea8" stroke-width="5" stroke-linecap="round"/>
    <path d="M22 40h76" stroke="#7aaee8" stroke-width="5" stroke-linecap="round"/>
    <circle cx="60" cy="24" r="5" fill="#3d6ea8"/>
    <path d="M22 40l-12 26h24zM98 40l-12 26h24z" fill="none" stroke="#9cc3f0" stroke-width="2"/>
    <path d="M8 66a14 6 0 0 0 28 0zM84 66a14 6 0 0 0 28 0z" fill="#9cc3f0"/>
    <text x="22" y="62" text-anchor="middle" font-size="11" font-weight="700" fill="#3d6ea8">x+2</text>
    <text x="98" y="62" text-anchor="middle" font-size="11" font-weight="700" fill="#3d6ea8">5</text>`,
  // Kalendarz, z którego startuje rakieta (plany na przyszłość)
  'calendar-rocket': `
    <rect x="16" y="40" width="58" height="56" rx="8" fill="#e0f3e7"/>
    <rect x="16" y="40" width="58" height="14" rx="6" fill="#6fbe8e"/>
    <path d="M28 34v12M62 34v12" stroke="#2f7d50" stroke-width="4" stroke-linecap="round"/>
    <path d="M26 64h10M42 64h10M58 64h8M26 78h10M42 78h10" stroke="#9fd8b5" stroke-width="5" stroke-linecap="round"/>
    <path d="M92 22c10 10 12 26 2 40l-14-4c-2-16 2-28 12-36z" fill="#9fd8b5"/>
    <circle cx="92" cy="40" r="4" fill="#fff"/>
    <path d="M80 58l-6 12 10-4zM94 62l4 12-10-6z" fill="#f4a7a7"/>`,
  // --- klasa 8, semestr 2 ---
  // Stos kamieni układających się w szaniec
  stones: `
    <ellipse cx="60" cy="106" rx="44" ry="5" fill="#fbe3e3"/>
    <ellipse cx="34" cy="92" rx="18" ry="12" fill="#e58b8b"/>
    <ellipse cx="66" cy="94" rx="20" ry="11" fill="#f4a7a7"/>
    <ellipse cx="94" cy="94" rx="14" ry="10" fill="#e58b8b"/>
    <ellipse cx="48" cy="72" rx="16" ry="11" fill="#f7c6c6"/>
    <ellipse cx="78" cy="74" rx="15" ry="10" fill="#f4a7a7"/>
    <ellipse cx="62" cy="54" rx="13" ry="9" fill="#fde2e2"/>
    <path d="M62 44V22l14 6-14 6" fill="#e58b8b"/>`,
  // Ostrosłup z zaznaczoną wysokością i trójkątem prostokątnym
  pyramid: `
    <ellipse cx="60" cy="104" rx="42" ry="6" fill="#e1edfb"/>
    <path d="M60 18L18 92l42 10z" fill="#9cc3f0"/>
    <path d="M60 18l42 74-42 10z" fill="#7aaee8"/>
    <path d="M60 18v80" stroke="#e1edfb" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M60 98h14" stroke="#e1edfb" stroke-width="2"/>
    <path d="M60 92h6v6" fill="none" stroke="#e1edfb" stroke-width="2"/>`,
  // Globus z pieczątką z podróży (doświadczenia – Present Perfect)
  'globe-stamp': `
    <ellipse cx="54" cy="106" rx="30" ry="5" fill="#e0f3e7"/>
    <circle cx="54" cy="56" r="34" fill="#9fd8b5"/>
    <path d="M34 40q10-6 18 2t-4 16q-10 4-14-8zM62 60q10-4 16 4t-6 14q-10 2-10-18z" fill="#6fbe8e"/>
    <path d="M54 90v12M40 102h28" stroke="#2f7d50" stroke-width="4" stroke-linecap="round"/>
    <rect x="76" y="14" width="34" height="28" rx="3" fill="#fff" stroke="#e58b8b" stroke-width="2" stroke-dasharray="3 2" transform="rotate(12 93 28)"/>
    <path d="M86 30l6 6 10-12" fill="none" stroke="#e58b8b" stroke-width="3" transform="rotate(12 93 28)"/>`,
  star: `<path d="M60 18l12 26 28 4-20 20 5 28-25-14-25 14 5-28-20-20 28-4z" fill="#f3e3a1"/>`,
};

/** Zwraca SVG karty. locked = sylwetka. */
export function cardArt(key: string, unlocked: boolean): string {
  const body = ART[key] ?? ART.star;
  const inner = unlocked ? body : `<g class="silhouette">${body}</g>`;
  return `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">${inner}</svg>`;
}
