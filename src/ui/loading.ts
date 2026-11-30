// =============================================================
// Ekran ładowania: kret wygląda z norki + napis "Ładuję…".
// Pokazujemy go dopiero, gdy coś trwa dłużej niż ~300 ms,
// żeby nie migał przy szybkich operacjach.
// =============================================================

import { moleInHoleSVG } from './mole';

let overlay: HTMLElement | null = null;
let pending = 0;
let showTimer: number | null = null;

function show() {
  if (overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'loading';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.innerHTML = `${moleInHoleSVG()}<p class="loading-text">E8 Mole · Ładuję…</p>`;
  document.body.append(overlay);
  // Bezpiecznik: jeśli coś trwa podejrzanie długo (np. zamknięte okno logowania
  // albo brak internetu), pozwól schować kreta i wrócić do aplikacji.
  const el = overlay;
  slowTimer = window.setTimeout(() => {
    if (overlay !== el) return;
    const box = document.createElement('div');
    box.className = 'loading-slow';
    box.innerHTML = '<p class="small">To trwa dłużej niż zwykle. Sprawdź internet albo okno logowania.</p>';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn soft';
    btn.textContent = 'Ukryj';
    btn.onclick = () => hide();
    box.append(btn);
    el.append(box);
    btn.focus();
  }, 15000);
}

let slowTimer: number | null = null;

function hide() {
  if (slowTimer) clearTimeout(slowTimer);
  slowTimer = null;
  overlay?.remove();
  overlay = null;
}

/** Owija dowolną operację – kret pojawi się, jeśli potrwa > 300 ms. */
export async function withLoading<T>(work: Promise<T> | (() => Promise<T>)): Promise<T> {
  pending++;
  if (pending === 1) showTimer = window.setTimeout(show, 300);
  try {
    return await (typeof work === 'function' ? work() : work);
  } finally {
    pending--;
    if (pending === 0) {
      if (showTimer) clearTimeout(showTimer);
      showTimer = null;
      hide();
    }
  }
}

/** Natychmiast pokaż (np. przy starcie aplikacji, który na pewno chwilę trwa). */
export function showLoadingNow() { show(); }
export function hideLoadingNow() { if (pending === 0) hide(); }
