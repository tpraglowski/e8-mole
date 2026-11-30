// =============================================================
// Szkielet aplikacji: nagłówek, menu, przełączanie ekranów,
// okienka dialogowe, wskaźnik "zapisano", skróty klawiszowe.
// =============================================================

import { hasState, onSave, state } from '../state/store';
import { currentStreak } from '../state/progress';
import { setMusic, setSound } from '../fx/sound';
import { stopSpeaking } from '../fx/speech';
import { h } from '../util';
import { icon } from './icons';
import { moleSVG } from './mole';
import { avatarSVG } from './avatar';

export type ScreenFn = (root: HTMLElement, params?: any) => void | (() => void);

const screens: Record<string, ScreenFn> = {};
let cleanup: (() => void) | null = null;
let currentName = '';
let main: HTMLElement;
let header: HTMLElement;

/** Rejestruje ekran pod nazwą (np. 'home', 'lesson'). */
export function register(name: string, fn: ScreenFn) {
  screens[name] = fn;
}

/** Przechodzi do ekranu. */
export function go(name: string, params?: unknown) {
  closeMenu();
  stopSpeaking();
  cleanup?.();
  cleanup = null;
  currentName = name;
  document.body.dataset.screen = name;
  main.replaceChildren();
  main.scrollTop = 0;
  window.scrollTo(0, 0);
  renderHeader();
  const res = screens[name]?.(main, params);
  if (typeof res === 'function') cleanup = res;
  // Ustaw fokus na nagłówek ekranu (czytniki ekranu, klawiatura).
  // (chyba że ekran sam ustawił fokus, np. na przycisku "Graj!")
  const heading = main.querySelector('h1, h2') as HTMLElement | null;
  if (heading && !main.contains(document.activeElement)) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

export function screenName() { return currentName; }

/** Tworzy szkielet strony. */
export function mountShell(root: HTMLElement) {
  header = h('header', { class: 'topbar' });
  main = h('main', { class: 'screen', id: 'main' });
  root.replaceChildren(
    h('a', { class: 'skip-link', href: '#main' }, 'Przejdź do treści'),
    header, main,
    h('div', { class: 'saved-indicator', id: 'saved', 'aria-live': 'polite' }, 'Zapisano'),
  );
  // Wskaźnik "zapisano" po każdym zapisie + odświeżenie nagłówka.
  let t: number | undefined;
  onSave(() => {
    const el = document.getElementById('saved')!;
    el.classList.add('show');
    clearTimeout(t);
    t = window.setTimeout(() => el.classList.remove('show'), 1200);
    updateHeaderStats();
  });
  // Klawiatura: Esc otwiera menu (poza lekcją, gdzie Esc = wyjście).
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('.modal')) {
      if (document.querySelector('.drawer.open')) closeMenu();
      else if (hasState() && !['lesson', 'minigame', 'exam', 'duel'].includes(currentName)) openMenu();
    }
  });
}

// ---------- nagłówek ----------

function renderHeader() {
  const logo = h('button', { class: 'logo', type: 'button', 'aria-label': 'E8 Mole – strona główna',
    onclick: () => { if (hasState()) go('home'); } });
  logo.innerHTML = moleSVG(36) + '<span class="logo-text">E8 Mole</span>';
  if (!hasState()) {
    header.replaceChildren(logo);
    return;
  }
  const s = state();
  header.replaceChildren(
    logo,
    h('div', { class: 'top-stats' },
      h('span', { class: 'stat streak', title: 'Seria dni nauki', id: 'hdr-streak' }),
      h('span', { class: 'stat xp', title: 'Punkty doświadczenia', id: 'hdr-xp' })),
    h('button', { class: 'avatar-btn', type: 'button', 'aria-label': `Profil: ${s.nickname}`, title: s.nickname,
      html: avatarSVG(s.avatar, 34), onclick: () => go('profile') }),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Menu (Esc)', title: 'Menu (Esc)', html: icon('menu'), onclick: openMenu }),
  );
  updateHeaderStats();
}

function updateHeaderStats() {
  if (!hasState()) return;
  const s = state();
  const st = document.getElementById('hdr-streak');
  const xp = document.getElementById('hdr-xp');
  if (st) st.innerHTML = `${icon('flame', 18)}<span>${currentStreak(s)}</span><span class="sr-only"> dni serii</span>`;
  if (xp) xp.innerHTML = `${icon('star', 18)}<span>${s.xp}</span><span class="sr-only"> XP</span>`;
}

// ---------- menu ----------

let drawer: HTMLElement | null = null;

export function openMenu() {
  if (!hasState()) return;
  closeMenu();
  const item = (ico: string, label: string, screen: string, params?: unknown) =>
    h('button', { type: 'button', class: 'menu-item', onclick: () => go(screen, params), html: `${icon(ico)}<span>${label}</span>` });
  drawer = h('div', { class: 'drawer open', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu' },
    h('div', { class: 'drawer-backdrop', onclick: closeMenu }),
    h('nav', { class: 'drawer-panel' },
      h('div', { class: 'drawer-head' }, h('strong', null, 'Menu'),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Zamknij menu', html: icon('close'), onclick: closeMenu })),
      item('home', 'Mapa', 'home'),
      item('calendar', 'Klasa i semestr', 'grade'),
      item('repeat', 'Powtórka', 'lesson', { kind: 'recap' }),
      item('target', 'Tryb błędów', 'lesson', { kind: 'mistakes' }),
      item('clock', 'Egzamin próbny', 'exam'),
      item('chart', 'Statystyki', 'stats'),
      item('medal', 'Odznaki', 'badges'),
      item('cards', 'Karty', 'cards'),
      item('trophy', 'Liga', 'league'),
      item('users', 'Rodzic kontra dziecko', 'duel'),
      item('user', 'Mój profil i awatar', 'profile'),
      item('gear', 'Ustawienia', 'settings'),
      item('cloud', 'Konto i chmura', 'account'),
      item('refresh', 'Zmień profil', 'profiles'),
    ));
  document.body.append(drawer);
  (drawer.querySelector('.menu-item') as HTMLElement)?.focus();
}

export function closeMenu() {
  drawer?.remove();
  drawer = null;
}

// ---------- ustawienia wyglądu ----------

/** Stosuje motyw, rozmiar tekstu, czcionkę i dźwięk z ustawień profilu. */
export function applySettings() {
  const root = document.documentElement;
  if (!hasState()) {
    root.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return;
  }
  const st = state().settings;
  const dark = st.theme === 'dark' || (st.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.text = st.textSize;
  root.dataset.font = st.easyFont ? 'easy' : 'normal';
  setSound(st.sound);
  setMusic(st.music);
}

// ---------- okienka ----------

/** Okienko z przyciskami. Zwraca indeks klikniętego przycisku (−1 = zamknięte). */
export function dialog(title: string, body: string | HTMLElement, buttons: { label: string; kind?: 'primary' | 'soft' | 'danger' }[]): Promise<number> {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const close = (i: number) => {
      modal.remove();
      document.removeEventListener('keydown', onKey, true);
      prevFocus?.focus?.();
      resolve(i);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(-1); }
    };
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' },
      h('div', { class: 'modal-card' },
        h('h2', { id: 'modal-title' }, title),
        typeof body === 'string' ? h('p', { class: 'pre' }, body) : body,
        h('div', { class: 'modal-buttons' }, ...buttons.map((b, i) =>
          h('button', { type: 'button', class: `btn ${b.kind ?? 'soft'}`, onclick: () => close(i) }, b.label)))));
    document.body.append(modal);
    document.addEventListener('keydown', onKey, true);
    (modal.querySelector('.btn.primary, .btn') as HTMLElement)?.focus();
  });
}

export async function confirmDialog(title: string, body: string, yes = 'Tak', no = 'Anuluj', danger = false): Promise<boolean> {
  return (await dialog(title, body, [{ label: no }, { label: yes, kind: danger ? 'danger' : 'primary' }])) === 1;
}

/** Krótki komunikat na dole ekranu. */
export function toast(text: string) {
  const t = h('div', { class: 'toast', role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}

/** Nagłówek ekranu z przyciskiem "wstecz". */
export function screenTitle(title: string, back: string | null = 'home'): HTMLElement {
  return h('div', { class: 'screen-head' },
    back ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Wróć', html: icon('back'), onclick: () => go(back) }) : null,
    h('h1', null, title));
}
