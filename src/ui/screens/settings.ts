// =============================================================
// Ustawienia, profil (awatar, pseudonim) i kopia zapasowa.
// =============================================================

import { exportJSON, importJSON, save, state } from '../../state/store';
import type { Settings } from '../../state/state';
import { h } from '../../util';
import { applySettings, confirmDialog, go, register, screenTitle, toast } from '../app';
import { avatarEditor } from '../avatar';
import { icon } from '../icons';

function toggle(label: string, value: boolean, onChange: (v: boolean) => void): HTMLElement {
  const input = h('input', { type: 'checkbox', class: 'switch', onchange: () => onChange(input.checked) });
  input.checked = value;
  return h('label', { class: 'toggle-row' }, h('span', null, label), input);
}

function select<T extends string>(label: string, value: T, options: [T, string][], onChange: (v: T) => void): HTMLElement {
  const sel = h('select', { class: 'select', onchange: () => onChange(sel.value as T) },
    ...options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
  return h('label', { class: 'toggle-row' }, h('span', null, label), sel);
}

register('settings', (root) => {
  const s = state();
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    s.settings[k] = v;
    save();
    applySettings();
  };
  const examInput = h('input', { type: 'date', class: 'select', value: s.settings.examDate ?? '',
    onchange: () => set('examDate', examInput.value || null) });

  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'hidden', onchange: async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    const ok = await confirmDialog('Wczytać kopię?', 'Obecny postęp tego profilu zostanie zastąpiony postępem z pliku (stara wersja zostanie zachowana jako kopia w przeglądarce).', 'Wczytaj');
    if (!ok) return;
    try {
      importJSON(await f.text());
      applySettings();
      toast('Postęp wczytany z pliku.');
      go('home');
    } catch {
      toast('Nie udało się wczytać pliku – to nie jest kopia E8 Mole.');
    }
  } });

  root.append(screenTitle('Ustawienia'),
    h('section', { class: 'card' }, h('h2', null, 'Wygląd'),
      select('Motyw', s.settings.theme, [['auto', 'Jak w urządzeniu'], ['light', 'Jasny'], ['dark', 'Ciemny']], (v) => set('theme', v)),
      select('Rozmiar tekstu', s.settings.textSize, [['small', 'Mały'], ['normal', 'Normalny'], ['large', 'Duży'], ['xl', 'Bardzo duży']], (v) => set('textSize', v)),
      toggle('Czcionka łatwa do czytania', s.settings.easyFont, (v) => set('easyFont', v))),
    h('section', { class: 'card' }, h('h2', null, 'Dźwięk'),
      toggle('Efekty dźwiękowe', s.settings.sound, (v) => set('sound', v)),
      toggle('Muzyka w tle', s.settings.music, (v) => set('music', v))),
    h('section', { class: 'card' }, h('h2', null, 'Nauka'),
      toggle('Powtórki z wcześniejszych klas i semestrów', s.settings.crossReview, (v) => set('crossReview', v)),
      h('label', { class: 'toggle-row' }, h('span', null, 'Data egzaminu ósmoklasisty'), examInput),
      h('p', { class: 'muted small' }, 'Wpisz oficjalną datę, gdy zostanie ogłoszona. Na mapie pojawi się odliczanie i sugerowane tempo.')),
    h('section', { class: 'card' }, h('h2', null, 'Kopia zapasowa'),
      h('p', { class: 'muted small' }, 'Gra zapisuje się sama w przeglądarce. Możesz też pobrać plik z postępem i trzymać go np. na swoim dysku w chmurze.'),
      h('div', { class: 'row gap wrap' },
        h('button', { type: 'button', class: 'btn soft', html: `${icon('download', 18)}<span>Eksportuj postęp</span>`, onclick: () => {
          const blob = new Blob([exportJSON()], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: `e8-mole-${s.nickname}-${new Date().toISOString().slice(0, 10)}.json` });
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } }),
        h('button', { type: 'button', class: 'btn soft', html: `${icon('upload', 18)}<span>Importuj postęp</span>`, onclick: () => fileInput.click() }),
        fileInput)),
    h('section', { class: 'card' }, h('h2', null, 'Skróty klawiszowe'),
      h('ul', { class: 'small' },
        h('li', null, '1–4: wybór odpowiedzi'), h('li', null, 'Enter: sprawdź / dalej'), h('li', null, 'Esc: menu (w lekcji: wyjście)'))));
});

register('profile', (root) => {
  const s = state();
  const nick = h('input', { class: 'answer-input', type: 'text', maxlength: '20', value: s.nickname, 'aria-label': 'Pseudonim',
    onchange: () => { const v = nick.value.trim(); if (v.length >= 2) { s.nickname = v; save(); } } });
  root.append(screenTitle('Mój profil'), h('section', { class: 'card' },
    h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Pseudonim'), nick),
    avatarEditor(s.avatar, s, (a) => { s.avatar = a; save(); }),
    h('p', { class: 'muted small' }, 'Nowe części awatara odblokowujesz odznakami i ukończonymi sekcjami.')));
});
