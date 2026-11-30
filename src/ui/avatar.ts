// =============================================================
// Awatar składany z prostych części SVG.
// Zapisujemy tylko wybrane opcje (mały obiekt JSON), nigdy obrazek.
// Niektóre części odblokowują odznaki i ukończone sekcje.
// =============================================================

import type { AvatarOptions, SaveState } from '../state/state';
import { badgeName } from '../state/progress';
import { h } from '../util';

interface Part { id: string; name: string; unlock?: string } // unlock = id odznaki

export const BODIES: Part[] = [
  { id: 'round', name: 'Okrągły' },
  { id: 'square', name: 'Kwadratowy' },
  { id: 'tall', name: 'Wysoki' },
  { id: 'bean', name: 'Fasolka' },
  { id: 'blob', name: 'Kleks', unlock: 'section1' },
];

export const COLORS: (Part & { fill: string })[] = [
  { id: 'peach', name: 'Brzoskwinia', fill: '#f8c9a8' },
  { id: 'mint', name: 'Mięta', fill: '#b8e3cf' },
  { id: 'sky', name: 'Niebo', fill: '#b9d6f2' },
  { id: 'lilac', name: 'Bez', fill: '#d6c4ee' },
  { id: 'lemon', name: 'Cytryna', fill: '#f3e3a1' },
  { id: 'rose', name: 'Róża', fill: '#f2bcc8' },
  { id: 'gold', name: 'Złoto', fill: '#e9c46a', unlock: 'semester' },
];

export const HAIRS: Part[] = [
  { id: 'none', name: 'Brak' },
  { id: 'short', name: 'Krótkie włosy' },
  { id: 'curly', name: 'Loki' },
  { id: 'cap', name: 'Czapka z daszkiem' },
  { id: 'beanie', name: 'Czapka zimowa' },
  { id: 'bow', name: 'Kokarda' },
  { id: 'crown', name: 'Korona', unlock: 'section3' },
  { id: 'wizard', name: 'Kapelusz czarodzieja', unlock: 'streak7' },
];

export const ACCS: Part[] = [
  { id: 'none', name: 'Brak' },
  { id: 'glasses', name: 'Okulary' },
  { id: 'scarf', name: 'Szalik' },
  { id: 'headphones', name: 'Słuchawki', unlock: 'acc90' },
  { id: 'star', name: 'Gwiazdka', unlock: 'allSubjects' },
  { id: 'cape', name: 'Peleryna', unlock: 'section6' },
];

/** Czy część jest odblokowana dla gracza. */
export function isUnlocked(p: Part, s: SaveState | null): boolean {
  return !p.unlock || !!s?.badges[p.unlock];
}

export function unlockText(p: Part): string {
  return p.unlock ? `Odblokuj odznaką „${badgeName(p.unlock)}”` : '';
}

const INK = '#4a4458';

/** Rysuje awatar jako SVG (tekst). */
export function avatarSVG(a: AvatarOptions, size = 64): string {
  const fill = COLORS.find((c) => c.id === a.color)?.fill ?? '#f8c9a8';
  const body: Record<string, string> = {
    round: `<circle cx="50" cy="56" r="32" fill="${fill}"/>`,
    square: `<rect x="20" y="25" width="60" height="62" rx="16" fill="${fill}"/>`,
    tall: `<ellipse cx="50" cy="56" rx="27" ry="36" fill="${fill}"/>`,
    bean: `<path d="M30 30 C 45 15, 80 22, 78 52 C 76 82, 60 92, 40 86 C 18 80, 16 45, 30 30 Z" fill="${fill}"/>`,
    blob: `<path d="M50 22 C 70 20, 86 38, 82 58 C 80 78, 66 90, 48 88 C 28 86, 14 72, 18 52 C 20 36, 32 23, 50 22 Z" fill="${fill}"/><circle cx="76" cy="30" r="6" fill="${fill}"/>`,
  };
  const hair: Record<string, string> = {
    none: '',
    short: `<path d="M26 40 C 28 20, 72 20, 74 40 C 66 30, 34 30, 26 40 Z" fill="${INK}"/>`,
    curly: `<g fill="${INK}"><circle cx="32" cy="30" r="8"/><circle cx="44" cy="24" r="8"/><circle cx="57" cy="24" r="8"/><circle cx="68" cy="30" r="8"/></g>`,
    cap: `<path d="M24 36 C 26 16, 74 16, 76 36 Z" fill="#8fb3e0"/><rect x="60" y="32" width="26" height="6" rx="3" fill="#7aa0d0"/>`,
    beanie: `<path d="M24 38 C 24 14, 76 14, 76 38 Z" fill="#e79aa6"/><rect x="22" y="34" width="56" height="8" rx="4" fill="#d98593"/><circle cx="50" cy="13" r="6" fill="#d98593"/>`,
    bow: `<path d="M60 24 l12 -8 v16 z M60 24 l-12 -8 v16 z" fill="#e88aa0"/><circle cx="60" cy="24" r="4" fill="#d4708a"/>`,
    crown: `<path d="M30 32 l6 -16 l8 10 l6 -14 l6 14 l8 -10 l6 16 z" fill="#e9c46a" stroke="#c9a240" stroke-width="2"/>`,
    wizard: `<path d="M28 36 L 52 2 L 72 36 Z" fill="#9c8cd4"/><rect x="22" y="32" width="56" height="7" rx="3.5" fill="#8676c2"/><circle cx="54" cy="18" r="2.5" fill="#f3e3a1"/>`,
  };
  const acc: Record<string, string> = {
    none: '',
    glasses: `<g fill="none" stroke="${INK}" stroke-width="2.5"><circle cx="40" cy="54" r="7"/><circle cx="60" cy="54" r="7"/><path d="M47 54h6"/></g>`,
    scarf: `<path d="M26 78 C 40 86, 60 86, 74 78 L 74 84 C 60 92, 40 92, 26 84 Z" fill="#e57373"/><rect x="58" y="82" width="8" height="14" rx="3" fill="#e57373"/>`,
    headphones: `<path d="M20 56 C 20 22, 80 22, 80 56" fill="none" stroke="${INK}" stroke-width="4"/><rect x="14" y="50" width="10" height="16" rx="4" fill="#8fb3e0"/><rect x="76" y="50" width="10" height="16" rx="4" fill="#8fb3e0"/>`,
    star: `<path d="M74 70 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z" fill="#e9c46a"/>`,
    cape: `<path d="M22 70 C 16 90, 30 98, 50 98 C 70 98, 84 90, 78 70 Z" fill="#b39ddb" opacity=".85"/>`,
  };
  const face = `
    <circle cx="40" cy="54" r="3.5" fill="${INK}"/><circle cx="60" cy="54" r="3.5" fill="${INK}"/>
    <path d="M42 66 q8 7 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="33" cy="63" r="3.5" fill="#f19aa8" opacity=".55"/><circle cx="67" cy="63" r="3.5" fill="#f19aa8" opacity=".55"/>`;
  const cape = a.acc === 'cape' ? acc.cape : '';
  const front = a.acc === 'cape' ? '' : acc[a.acc] ?? '';
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${cape}${body[a.body] ?? body.round}${face}${front}${hair[a.hair] ?? ''}</svg>`;
}

/**
 * Edytor awatara. Zwraca element; onChange wywoływane przy każdej zmianie.
 * s – stan gracza (do sprawdzenia odblokowań); null przy tworzeniu profilu.
 */
export function avatarEditor(start: AvatarOptions, s: SaveState | null, onChange: (a: AvatarOptions) => void): HTMLElement {
  const a = { ...start };
  const preview = h('div', { class: 'avatar-preview', html: avatarSVG(a, 120) });
  const groups: [keyof AvatarOptions, string, Part[]][] = [
    ['body', 'Kształt', BODIES], ['color', 'Kolor', COLORS], ['hair', 'Włosy / czapka', HAIRS], ['acc', 'Dodatek', ACCS],
  ];
  const root = h('div', { class: 'avatar-editor' }, preview);
  for (const [key, label, parts] of groups) {
    const row = h('div', { class: 'chip-row', role: 'radiogroup', 'aria-label': label });
    const render = () => {
      row.replaceChildren(...parts.map((p) => {
        const locked = !isUnlocked(p, s);
        const btn = h('button', {
          class: 'chip' + (a[key] === p.id ? ' selected' : '') + (locked ? ' locked' : ''),
          role: 'radio', 'aria-checked': a[key] === p.id ? 'true' : 'false',
          disabled: locked, title: locked ? unlockText(p) : p.name,
          onclick: () => { a[key] = p.id; render(); preview.innerHTML = avatarSVG(a, 120); onChange({ ...a }); },
        }, key === 'color' ? h('span', { class: 'swatch', style: `background:${(p as any).fill}` }) : null, p.name);
        return btn;
      }));
    };
    render();
    root.append(h('div', { class: 'field' }, h('span', { class: 'field-label' }, label), row));
  }
  return root;
}
