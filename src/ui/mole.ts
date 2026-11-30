// =============================================================
// Kret – logo E8 Mole i ekran ładowania.
// Własny, prosty projekt: pastelowy, okrągły, z listkiem na głowie.
// Kret pojawia się TYLKO w logo i na ekranie ładowania.
// =============================================================

/** SVG kreta (bez otworu). Kolory z CSS: --mole-body, --mole-belly. */
export function moleSVG(size = 40, title = 'E8 Mole'): string {
  return `
<svg class="mole" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${title}">
  <title>${title}</title>
  <path d="M33 9 C 35 3, 42 2, 44 4 C 41 5, 37 7, 34 11 Z" fill="var(--mole-leaf)"/>
  <ellipse cx="32" cy="38" rx="22" ry="21" fill="var(--mole-body)"/>
  <ellipse cx="32" cy="45" rx="13" ry="11" fill="var(--mole-belly)"/>
  <path d="M22 30 q3 -3 6 0" stroke="var(--mole-ink)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M36 30 q3 -3 6 0" stroke="var(--mole-ink)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="32" cy="36.5" rx="4.2" ry="3.2" fill="var(--mole-nose)"/>
  <circle cx="20" cy="37" r="2.6" fill="var(--mole-cheek)"/>
  <circle cx="44" cy="37" r="2.6" fill="var(--mole-cheek)"/>
  <path d="M15 50 q-4 2 -3 6 q3 0 6 -3 Z" fill="var(--mole-paw)"/>
  <path d="M49 50 q4 2 3 6 q-3 0 -6 -3 Z" fill="var(--mole-paw)"/>
</svg>`;
}

/** Kret wyglądający z norki – animowany kluczowymi klatkami CSS (.mole-peek). */
export function moleInHoleSVG(): string {
  return `
<svg class="mole-hole" width="140" height="120" viewBox="0 0 140 120" aria-hidden="true">
  <defs><clipPath id="holeClip"><rect x="0" y="0" width="140" height="92"/></clipPath></defs>
  <g clip-path="url(#holeClip)">
    <g class="mole-peek">${moleSVG(84).replace('<svg class="mole"', '<svg x="28" y="20" class="mole"')}</g>
  </g>
  <ellipse cx="70" cy="94" rx="52" ry="11" fill="var(--hole)"/>
  <ellipse cx="70" cy="92" rx="40" ry="6" fill="var(--hole-inner)"/>
  <circle class="dirt d1" cx="30" cy="96" r="4" fill="var(--hole)"/>
  <circle class="dirt d2" cx="110" cy="97" r="3.5" fill="var(--hole)"/>
  <circle class="dirt d3" cx="118" cy="90" r="2.5" fill="var(--hole)"/>
</svg>`;
}
