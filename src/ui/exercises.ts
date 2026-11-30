// =============================================================
// Widoki ćwiczeń – jeden renderer dla każdego typu pytania.
// Każdy widok ma te same metody (ExerciseView), więc ekran lekcji
// i egzamin próbny nie muszą wiedzieć, jaki to typ.
// =============================================================

import type { CheckResult, Question } from '../types';
import { checkMultiple, checkOrder, checkTyped } from '../engine/check';
import { canSpeak, speak } from '../fx/speech';
import { h, shuffle } from '../util';
import { icon } from './icons';

export interface ExerciseView {
  el: HTMLElement;
  /** Czy można kliknąć "Sprawdź". */
  isReady(): boolean;
  /** Sprawdza, blokuje pola i pokazuje kolory. Może czekać na samoocenę. */
  check(): CheckResult | Promise<CheckResult>;
  /** Poprawna odpowiedź jako tekst (do okienka z wyjaśnieniem). */
  correctText(): string;
  /** Podpowiedź – zwraca tekst (i np. wyszarza jedną złą odpowiedź). */
  hint(): string;
  /** Klawisze 1–9 (wybór odpowiedzi). Zwraca true, jeśli obsłużono. */
  onKey?(key: string): boolean;
  /** Dodatkowa treść po sprawdzeniu (np. rozwiązanie krok po kroku). */
  afterCheck?(): HTMLElement | null;
}

export interface ExerciseOptions {
  onChange: () => void;       // odpowiedź się zmieniła (włącz/wyłącz "Sprawdź")
  submit: () => void;         // natychmiast sprawdź (fiszki, pary)
  lang: 'pl' | 'en';          // język treści
  mathKeyboard: boolean;      // pokaż klawiaturę matematyczną przy polach liczbowych
  examMode?: boolean;         // egzamin próbny: bez kolorów do końca
  nested?: boolean;           // podpunkt zadania (czytanie/słuchanie) – bez ramki z lekturą
}

// Pliki mp3 z folderu content (do zadań ze słuchania).
const audioFiles = import.meta.glob<string>('/content/**/*.mp3', { query: '?url', import: 'default', eager: true });

// ---------- wspólne kawałki ----------

/** Przycisk "czytaj na głos". */
export function speakButton(text: string, lang: 'pl' | 'en', label = 'Czytaj na głos'): HTMLElement | null {
  if (!canSpeak()) return null;
  return h('button', {
    class: 'icon-btn speak', type: 'button', 'aria-label': label, title: label,
    html: icon('speaker', 20), onclick: () => speak(text, lang),
  });
}

function promptBlock(q: Question, lang: 'pl' | 'en'): HTMLElement {
  return h('div', { class: 'q-block' },
    q.instruction ? h('p', { class: 'instruction', lang: 'pl' }, q.instruction) : null,
    h('div', { class: 'q-prompt' },
      h('p', { class: 'q-text', lang }, q.prompt),
      speakButton(q.prompt, lang)));
}

/** Klawiatura do odpowiedzi liczbowych: ułamki, potęgi, pierwiastki, przecinek. */
export function mathKeyboard(getInput: () => HTMLInputElement | null, onInput: () => void): HTMLElement {
  const keys = ['7', '8', '9', '/', '4', '5', '6', '^', '1', '2', '3', '√', '0', ',', '−', '⌫'];
  const kb = h('div', { class: 'math-kb', role: 'group', 'aria-label': 'Klawiatura matematyczna' });
  for (const k of keys) {
    kb.append(h('button', {
      type: 'button', class: 'kb-key', 'aria-label': k === '⌫' ? 'Usuń' : k === '−' ? 'Minus' : k,
      onpointerdown: (e: Event) => e.preventDefault(), // nie zabieraj fokusu z pola
      onclick: () => {
        const input = getInput();
        if (!input || input.disabled) return;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        if (k === '⌫') {
          const from = start === end ? Math.max(0, start - 1) : start;
          input.value = input.value.slice(0, from) + input.value.slice(end);
          input.setSelectionRange(from, from);
        } else {
          const ch = k === '−' ? '-' : k;
          input.value = input.value.slice(0, start) + ch + input.value.slice(end);
          input.setSelectionRange(start + ch.length, start + ch.length);
        }
        input.focus();
        onInput();
      },
    }, k));
  }
  return kb;
}

/** Pole tekstowe/liczbowe z opcjonalną jednostką. */
function answerInput(placeholder: string, unit: string | undefined, onInput: () => void): { wrap: HTMLElement; input: HTMLInputElement } {
  const input = h('input', {
    class: 'answer-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    placeholder, 'aria-label': placeholder, oninput: onInput,
  });
  const wrap = h('div', { class: 'answer-row' }, input, unit ? h('span', { class: 'unit' }, unit) : null);
  return { wrap, input };
}

function asList(a: unknown): string[] {
  return Array.isArray(a) ? a.map(String) : [String(a)];
}

// ---------- jedna odpowiedź / kilka odpowiedzi ----------

function choiceView(q: Question, o: ExerciseOptions, multi: boolean): ExerciseView {
  const options = q.options ?? [];
  const answer = multi ? (q.answer as number[]) : [q.answer as number];
  const chosen = new Set<number>();
  const disabled = new Set<number>();
  const buttons: HTMLButtonElement[] = [];
  const list = h('div', { class: 'options', role: multi ? 'group' : 'radiogroup' });

  const toggle = (i: number) => {
    if (disabled.has(i) || list.classList.contains('locked')) return;
    if (multi) { if (chosen.has(i)) chosen.delete(i); else chosen.add(i); }
    else { chosen.clear(); chosen.add(i); }
    buttons.forEach((b, j) => {
      b.classList.toggle('selected', chosen.has(j));
      b.setAttribute('aria-checked', String(chosen.has(j)));
    });
    o.onChange();
  };

  // Kolejność odpowiedzi jest losowana przy każdym wyświetleniu, żeby nie
  // zapamiętywać pozycji. buttons[i] = przycisk odpowiedzi o indeksie i z pliku.
  const order = shuffle(options.map((_, i) => i));
  options.forEach((text, i) => {
    buttons[i] = h('button', {
      type: 'button', class: 'option', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false',
      onclick: () => toggle(i),
    }, h('span', { class: 'key-badge', 'aria-hidden': 'true' }, String(order.indexOf(i) + 1)), h('span', { lang: o.lang }, text));
  });
  order.forEach((i) => list.append(buttons[i]));

  const el = h('div', { class: 'exercise' }, promptBlock(q, o.lang),
    multi ? h('p', { class: 'muted small' }, 'Zaznacz wszystkie poprawne odpowiedzi.') : null, list);

  return {
    el,
    isReady: () => chosen.size > 0,
    check() {
      list.classList.add('locked');
      const ok = multi ? checkMultiple([...chosen], answer) : chosen.has(answer[0]) && chosen.size === 1;
      if (!o.examMode) {
        buttons.forEach((b, i) => {
          if (answer.includes(i)) b.classList.add('correct');
          else if (chosen.has(i)) b.classList.add('wrong');
        });
      }
      return { correct: ok, score: ok ? 1 : 0 };
    },
    correctText: () => answer.map((i) => options[i]).join(', '),
    hint() {
      // Wyszarz jedną złą odpowiedź.
      const wrong = options.map((_, i) => i).filter((i) => !answer.includes(i) && !disabled.has(i));
      if (wrong.length > 1) {
        const i = wrong[Math.floor(Math.random() * wrong.length)];
        disabled.add(i);
        chosen.delete(i);
        buttons[i].disabled = true;
        buttons[i].classList.add('eliminated');
        o.onChange();
      }
      return q.hint ?? 'Jedna zła odpowiedź została wykreślona.';
    },
    onKey(key) {
      const n = Number(key);
      if (n >= 1 && n <= options.length) { toggle(order[n - 1]); return true; }
      return false;
    },
  };
}

// ---------- prawda / fałsz ----------

function trueFalseView(q: Question, o: ExerciseOptions): ExerciseView {
  const statements = q.statements ?? [{ text: q.prompt, answer: Boolean(q.answer) }];
  const single = !q.statements;
  const picks: (boolean | null)[] = statements.map(() => null);
  const rows: { t: HTMLButtonElement; f: HTMLButtonElement }[] = [];
  const box = h('div', { class: 'tf-list' });

  const set = (i: number, v: boolean) => {
    if (box.classList.contains('locked')) return;
    picks[i] = v;
    rows[i].t.classList.toggle('selected', v === true);
    rows[i].f.classList.toggle('selected', v === false);
    rows[i].t.setAttribute('aria-pressed', String(v === true));
    rows[i].f.setAttribute('aria-pressed', String(v === false));
    o.onChange();
  };

  statements.forEach((st, i) => {
    const t = h('button', { type: 'button', class: 'option tf', 'aria-pressed': 'false', onclick: () => set(i, true) },
      single ? h('span', { class: 'key-badge', 'aria-hidden': 'true' }, '1') : null, 'Prawda');
    const f = h('button', { type: 'button', class: 'option tf', 'aria-pressed': 'false', onclick: () => set(i, false) },
      single ? h('span', { class: 'key-badge', 'aria-hidden': 'true' }, '2') : null, 'Fałsz');
    rows.push({ t, f });
    box.append(h('div', { class: 'tf-row' + (single ? ' single' : '') },
      single ? null : h('p', { class: 'tf-text', lang: o.lang }, st.text),
      h('div', { class: 'tf-buttons', role: 'group', 'aria-label': single ? 'Prawda czy fałsz' : st.text }, t, f)));
  });

  const el = h('div', { class: 'exercise' },
    single && !q.instruction ? h('p', { class: 'instruction' }, 'Prawda czy fałsz?') : null,
    single ? promptBlock(q, o.lang) : promptBlock(q, 'pl'), box);

  return {
    el,
    isReady: () => picks.every((p) => p !== null),
    check() {
      box.classList.add('locked');
      let good = 0;
      statements.forEach((st, i) => {
        const ok = picks[i] === st.answer;
        if (ok) good++;
        if (!o.examMode) {
          const right = st.answer ? rows[i].t : rows[i].f;
          right.classList.add('correct');
          if (!ok) (st.answer ? rows[i].f : rows[i].t).classList.add('wrong');
        }
      });
      return { correct: good === statements.length, score: good / statements.length, points: good, maxPoints: statements.length };
    },
    correctText: () => statements.map((s) => (single ? '' : s.text + ' – ') + (s.answer ? 'Prawda' : 'Fałsz')).join('\n'),
    hint: () => q.hint ?? 'Przeczytaj zdanie jeszcze raz, słowo po słowie.',
    onKey(key) {
      if (!single) return false;
      if (key === '1') { set(0, true); return true; }
      if (key === '2') { set(0, false); return true; }
      return false;
    },
  };
}

// ---------- uzupełnij lukę ----------

function fillGapView(q: Question, o: ExerciseOptions): ExerciseView {
  const parts = q.prompt.split('___');
  const answers = (q.answer as (string | string[])[]) ?? [];
  const fields: (HTMLInputElement | HTMLSelectElement)[] = [];
  const line = h('p', { class: 'q-text gap-line', lang: o.lang });
  parts.forEach((txt, i) => {
    line.append(txt);
    if (i < parts.length - 1) {
      const choices = q.gaps?.[i];
      let f: HTMLInputElement | HTMLSelectElement;
      if (choices) {
        f = h('select', { class: 'gap-select', 'aria-label': `Luka ${i + 1}`, onchange: o.onChange },
          h('option', { value: '' }, '…'), ...choices.map((c) => h('option', { value: c }, c)));
      } else {
        f = h('input', { class: 'gap-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
          'aria-label': `Luka ${i + 1}`, oninput: o.onChange, size: Math.max(4, String(asList(answers[i])[0] ?? '').length + 1) });
      }
      fields.push(f);
      line.append(f);
    }
  });
  let lastFocused: HTMLInputElement | null = null;
  fields.forEach((f) => f.addEventListener('focus', () => { if (f instanceof HTMLInputElement) lastFocused = f; }));
  const el = h('div', { class: 'exercise' }, h('p', { class: 'instruction' }, q.instruction ?? 'Uzupełnij luki.'), line,
    speakButton(q.prompt.replace(/___/g, '…'), o.lang),
    o.mathKeyboard && q.numeric ? mathKeyboard(() => lastFocused ?? (fields[0] as HTMLInputElement), o.onChange) : null);

  return {
    el,
    isReady: () => fields.every((f) => f.value.trim() !== ''),
    check() {
      let good = 0;
      fields.forEach((f, i) => {
        const ok = checkTyped(f.value, asList(answers[i]), q.numeric);
        if (ok) good++;
        f.disabled = true;
        if (!o.examMode) f.classList.add(ok ? 'correct' : 'wrong');
      });
      return { correct: good === fields.length, score: fields.length ? good / fields.length : 0, points: good, maxPoints: fields.length };
    },
    correctText: () => answers.map((a) => asList(a)[0]).join(', '),
    hint: () => q.hint ?? `Pierwsza litera: ${answers.map((a) => asList(a)[0][0] + '…').join(', ')}`,
  };
}

// ---------- wpisz odpowiedź ----------

function typeAnswerView(q: Question, o: ExerciseOptions): ExerciseView {
  const accepted = asList(q.answer);
  const { wrap, input } = answerInput('Wpisz odpowiedź', q.unit, o.onChange);
  const el = h('div', { class: 'exercise' }, promptBlock(q, o.lang), wrap,
    o.mathKeyboard && (q.numeric ?? true) ? mathKeyboard(() => input, o.onChange) : null);
  setTimeout(() => { if (!matchMedia('(pointer: coarse)').matches) input.focus(); }, 50);
  return {
    el,
    isReady: () => input.value.trim() !== '',
    check() {
      const ok = checkTyped(input.value, accepted, q.numeric);
      input.disabled = true;
      if (!o.examMode) input.classList.add(ok ? 'correct' : 'wrong');
      return { correct: ok, score: ok ? 1 : 0 };
    },
    correctText: () => accepted[0] + (q.unit ? ' ' + q.unit : ''),
    hint: () => q.hint ?? (q.numeric ? 'Zapisz wynik jako liczbę lub ułamek, np. 3/4 albo 0,75.' : `Zaczyna się na „${accepted[0][0]}”.`),
  };
}

// ---------- ułóż wyrazy ----------

function orderWordsView(q: Question, o: ExerciseOptions): ExerciseView {
  const correct = asList(q.answer);
  const tiles = shuffle([...correct, ...(q.words ?? [])]).map((w, i) => ({ w, i }));
  const picked: number[] = [];
  const lineEl = h('div', { class: 'order-line', 'aria-label': 'Twoje zdanie' });
  const bankEl = h('div', { class: 'order-bank', 'aria-label': 'Wyrazy do wyboru' });
  let locked = false;

  const render = () => {
    lineEl.replaceChildren(...picked.map((idx) => h('button', {
      type: 'button', class: 'tile', lang: o.lang,
      onclick: () => { if (locked) return; picked.splice(picked.indexOf(idx), 1); render(); o.onChange(); },
    }, tiles[idx].w)));
    bankEl.replaceChildren(...tiles.map((t, idx) => h('button', {
      type: 'button', class: 'tile' + (picked.includes(idx) ? ' used' : ''), disabled: picked.includes(idx), lang: o.lang,
      onclick: () => { if (locked) return; picked.push(idx); render(); o.onChange(); },
    }, t.w)));
  };
  render();

  const el = h('div', { class: 'exercise' }, promptBlock(q, 'pl'), lineEl, bankEl);
  return {
    el,
    isReady: () => picked.length > 0,
    check() {
      locked = true;
      const ok = checkOrder(picked.map((i) => tiles[i].w), correct);
      if (!o.examMode) lineEl.classList.add(ok ? 'correct' : 'wrong');
      return { correct: ok, score: ok ? 1 : 0 };
    },
    correctText: () => correct.join(' '),
    hint: () => q.hint ?? `Zdanie zaczyna się od: „${correct[0]}”.`,
  };
}

// ---------- połącz w pary ----------

function matchPairsView(q: Question, o: ExerciseOptions): ExerciseView {
  const pairs = q.pairs ?? [];
  const left = shuffle(pairs.map((p, i) => ({ t: p[0], i })));
  const right = shuffle(pairs.map((p, i) => ({ t: p[1], i })));
  let selLeft: number | null = null;
  let mistakes = 0;
  const matched = new Set<number>();
  const lBtns = new Map<number, HTMLButtonElement>();
  const rBtns = new Map<number, HTMLButtonElement>();

  const flash = (b: HTMLElement) => { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600); };

  const colL = h('div', { class: 'match-col' });
  const colR = h('div', { class: 'match-col' });
  left.forEach(({ t, i }) => {
    const b = h('button', { type: 'button', class: 'tile match', lang: o.lang, onclick: () => {
      if (matched.has(i)) return;
      selLeft = i;
      lBtns.forEach((x, k) => x.classList.toggle('selected', k === i));
    } }, t);
    lBtns.set(i, b); colL.append(b);
  });
  right.forEach(({ t, i }) => {
    const b = h('button', { type: 'button', class: 'tile match', lang: o.lang, onclick: () => {
      if (matched.has(i) || selLeft === null) return;
      if (selLeft === i) {
        matched.add(i);
        lBtns.get(i)!.classList.remove('selected');
        lBtns.get(i)!.classList.add('matched'); b.classList.add('matched');
        lBtns.get(i)!.disabled = true; b.disabled = true;
        selLeft = null;
        if (matched.size === pairs.length) o.submit();
      } else {
        mistakes++;
        flash(b); flash(lBtns.get(selLeft)!);
      }
    } }, t);
    rBtns.set(i, b); colR.append(b);
  });

  const el = h('div', { class: 'exercise' }, promptBlock(q, 'pl'),
    h('p', { class: 'muted small' }, 'Kliknij element po lewej, potem pasujący po prawej.'),
    h('div', { class: 'match-grid' }, colL, colR));
  return {
    el,
    isReady: () => matched.size === pairs.length,
    check() {
      const score = pairs.length / (pairs.length + mistakes);
      return { correct: mistakes === 0, score };
    },
    correctText: () => pairs.map((p) => `${p[0]} – ${p[1]}`).join('\n'),
    hint() {
      const i = pairs.findIndex((_, k) => !matched.has(k));
      if (i >= 0) { lBtns.get(i)!.classList.add('hinted'); rBtns.get(i)!.classList.add('hinted'); }
      return q.hint ?? 'Jedna para została podświetlona.';
    },
  };
}

// ---------- fiszka ----------

function flashcardView(q: Question, o: ExerciseOptions): ExerciseView {
  let flipped = false;
  let known: boolean | null = null;
  const card = h('button', { type: 'button', class: 'flashcard', 'aria-label': 'Odwróć fiszkę', onclick: () => flip() },
    h('div', { class: 'fc-face fc-front', lang: o.lang }, q.prompt),
    h('div', { class: 'fc-face fc-back' }, q.back ?? String(q.answer ?? '')));
  const answerBtns = h('div', { class: 'fc-buttons hidden' },
    h('button', { type: 'button', class: 'btn soft', onclick: () => { known = false; o.submit(); } }, h('span', { class: 'key-badge' }, '1'), 'Nie znam'),
    h('button', { type: 'button', class: 'btn primary', onclick: () => { known = true; o.submit(); } }, h('span', { class: 'key-badge' }, '2'), 'Znam'));
  const flip = () => {
    if (flipped) return;
    flipped = true;
    card.classList.add('flipped');
    answerBtns.classList.remove('hidden');
  };
  const el = h('div', { class: 'exercise' }, h('p', { class: 'instruction' }, q.instruction ?? 'Fiszka: pomyśl, co to znaczy, i odwróć kartę.'),
    card, speakButton(q.prompt, o.lang), answerBtns);
  return {
    el,
    isReady: () => known !== null,
    check: () => ({ correct: known === true, score: known ? 1 : 0 }),
    correctText: () => q.back ?? '',
    hint: () => q.hint ?? 'Spróbuj użyć słowa w zdaniu.',
    onKey(key) {
      if (key === ' ' || key === 'f') { flip(); return true; }
      if (!flipped) return false;
      if (key === '1') { known = false; o.submit(); return true; }
      if (key === '2') { known = true; o.submit(); return true; }
      return false;
    },
  };
}

// ---------- zadanie tekstowe (części a, b, c) ----------

function wordProblemView(q: Question, o: ExerciseOptions): ExerciseView {
  const parts = q.parts ?? [];
  let focused: HTMLInputElement | null = null;
  const inputs = parts.map((p) => {
    const r = answerInput(`Odpowiedź ${p.label})`, p.unit, o.onChange);
    r.input.addEventListener('focus', () => (focused = r.input));
    return { p, ...r };
  });
  const el = h('div', { class: 'exercise' }, promptBlock(q, 'pl'),
    ...inputs.map(({ p, wrap }) => h('div', { class: 'part' }, h('p', { class: 'part-label' }, h('b', null, p.label + ') '), p.prompt), wrap)),
    o.mathKeyboard ? mathKeyboard(() => focused ?? inputs[0]?.input ?? null, o.onChange) : null);
  return {
    el,
    isReady: () => inputs.every((x) => x.input.value.trim() !== ''),
    check() {
      let good = 0;
      inputs.forEach(({ p, input }) => {
        const ok = checkTyped(input.value, asList(p.answer), p.numeric ?? true);
        if (ok) good++;
        input.disabled = true;
        if (!o.examMode) input.classList.add(ok ? 'correct' : 'wrong');
      });
      const pts = q.points ? Math.round((good / parts.length) * q.points) : good;
      return { correct: good === parts.length, score: parts.length ? good / parts.length : 0, points: pts, maxPoints: q.points ?? parts.length };
    },
    correctText: () => parts.map((p) => `${p.label}) ${asList(p.answer)[0]}${p.unit ? ' ' + p.unit : ''}`).join('\n'),
    hint: () => q.hint ?? (q.steps?.[0] ? `Pierwszy krok: ${q.steps[0]}` : 'Wypisz dane i to, czego szukasz.'),
    afterCheck: () => q.steps?.length
      ? h('div', { class: 'steps' }, h('p', { class: 'steps-title' }, 'Rozwiązanie krok po kroku'),
        h('ol', null, ...q.steps.map((s) => h('li', null, s))))
      : null,
  };
}

// ---------- zadanie otwarte (porównaj ze wzorem) ----------

function openView(q: Question, o: ExerciseOptions): ExerciseView {
  const max = q.points ?? 2;
  const area = h('textarea', { class: 'open-answer', rows: 6, 'aria-label': 'Twoja odpowiedź', placeholder: 'Napisz swoją odpowiedź…', oninput: o.onChange, lang: o.lang });
  const reveal = h('div', { class: 'open-reveal hidden' });
  const el = h('div', { class: 'exercise' }, promptBlock(q, o.lang), area, reveal);
  let result: CheckResult | null = null;
  return {
    el,
    isReady: () => area.value.trim().length >= 3,
    check() {
      area.disabled = true;
      if (result) return result;
      return new Promise<CheckResult>((resolve) => {
        const pick = (pts: number) => {
          result = { correct: pts >= max / 2, score: pts / max, points: pts, maxPoints: max };
          reveal.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
          resolve(result);
        };
        reveal.classList.remove('hidden');
        reveal.replaceChildren(
          h('p', { class: 'steps-title' }, 'Wzorcowa odpowiedź'),
          h('p', { class: 'model-answer', lang: o.lang }, q.modelAnswer ?? ''),
          h('p', { class: 'muted small' }, 'Porównaj swoją odpowiedź ze wzorem. Ile punktów sobie dajesz?'),
          h('div', { class: 'points-row' }, ...Array.from({ length: max + 1 }, (_, i) =>
            h('button', { type: 'button', class: 'btn soft', onclick: () => pick(i) }, `${i} pkt`))),
        );
      });
    },
    correctText: () => q.modelAnswer ?? '',
    hint: () => q.hint ?? 'Odpowiedz pełnym zdaniem i podaj przykład.',
  };
}

// ---------- czytanie / słuchanie: tekst + kilka pytań ----------

function compositeView(q: Question, o: ExerciseOptions, kind: 'reading' | 'listening'): ExerciseView {
  const subs = (q.questions ?? []).map((sq) => renderExercise(sq, { ...o, submit: o.onChange, nested: true }));
  let left: HTMLElement;
  if (kind === 'reading') {
    left = h('div', { class: 'passage', tabindex: '0', 'aria-label': 'Tekst do przeczytania' },
      q.textTitle ? h('h3', null, q.textTitle) : null,
      h('div', { class: 'passage-text', lang: o.lang }, q.text ?? ''),
      speakButton(q.text ?? '', o.lang, 'Czytaj tekst na głos'));
  } else {
    left = listeningPlayer(q, o);
  }
  const right = h('div', { class: 'sub-questions' },
    ...subs.map((v, i) => h('div', { class: 'sub-q' }, h('span', { class: 'sub-num' }, `${i + 1}.`), v.el)));
  const el = h('div', { class: 'exercise composite ' + kind },
    h('p', { class: 'q-text' }, q.prompt), h('div', { class: 'composite-grid' }, left, right));

  return {
    el,
    isReady: () => subs.every((v) => v.isReady()),
    async check() {
      let good = 0;
      for (const v of subs) {
        const r = await v.check();
        if (r.correct) good++;
      }
      const max = q.points ?? subs.length;
      return { correct: good === subs.length, score: subs.length ? good / subs.length : 0,
        points: Math.round((good / Math.max(1, subs.length)) * max), maxPoints: max };
    },
    correctText: () => subs.map((v, i) => `${i + 1}. ${v.correctText()}`).join('\n'),
    hint: () => q.hint ?? (kind === 'reading' ? 'Szukaj w tekście słów z pytania.' : 'Słuchaj słów-kluczy: liczb, godzin, miejsc.'),
  };
}

/** Odtwarzacz nagrania – najwyżej 2 odsłuchania, jak na egzaminie. */
function listeningPlayer(q: Question, o: ExerciseOptions): HTMLElement {
  const MAX = 2;
  let plays = 0;
  let playing = false;
  const counter = h('span', { class: 'play-count' }, `Odsłuchania: 0 / ${MAX}`);
  const btn = h('button', { type: 'button', class: 'btn primary play-btn', html: `${icon('play', 20)}<span>Odtwórz nagranie</span>` });
  const lang = q.audio?.lang ?? o.lang;
  const src = q.audio?.src ? audioFiles[`/content/${q.audio.src}`] ?? q.audio.src : null;
  btn.addEventListener('click', async () => {
    if (playing || plays >= MAX) return;
    plays++;
    playing = true;
    btn.disabled = true;
    counter.textContent = `Odsłuchania: ${plays} / ${MAX}`;
    try {
      if (src) {
        const audio = new Audio(src);
        await new Promise<void>((res) => { audio.onended = () => res(); audio.onerror = () => res(); audio.play().catch(() => res()); });
      } else if (q.audio?.text) {
        await speak(q.audio.text, lang, 0.9);
      }
    } finally {
      playing = false;
      btn.disabled = plays >= MAX;
      if (plays >= MAX) btn.querySelector('span')!.textContent = 'Wykorzystano odsłuchania';
    }
  });
  return h('div', { class: 'listening-box' },
    h('p', { class: 'muted small' }, 'Nagranie możesz odtworzyć najwyżej dwa razy.'), btn, counter);
}

// ---------- wybór widoku ----------

/** Tworzy widok ćwiczenia dla dowolnego typu pytania. */
export function renderExercise(q: Question, o: ExerciseOptions): ExerciseView {
  const view = renderByType(q, o);
  // Pytanie o lekturę: pełny tytuł w osobnej ramce nad zadaniem.
  if (q.lektura && !o.nested) {
    view.el.prepend(h('aside', { class: 'lektura-box', 'aria-label': 'Lektura' },
      h('span', { html: icon('book', 20) }),
      h('span', null, h('span', { class: 'lektura-label' }, 'Lektura: '), q.lektura)));
  }
  return view;
}

function renderByType(q: Question, o: ExerciseOptions): ExerciseView {
  const lang = q.lang ?? o.lang;
  const opts = { ...o, lang };
  switch (q.type) {
    case 'single_choice': return choiceView(q, opts, false);
    case 'multiple_choice': return choiceView(q, opts, true);
    case 'true_false': return trueFalseView(q, opts);
    case 'fill_gap': return fillGapView(q, opts);
    case 'type_answer': return typeAnswerView(q, opts);
    case 'order_words': return orderWordsView(q, opts);
    case 'match_pairs': return matchPairsView(q, opts);
    case 'flashcard': return flashcardView(q, opts);
    case 'word_problem': return wordProblemView(q, opts);
    case 'open': return openView(q, opts);
    case 'reading': return compositeView(q, opts, 'reading');
    case 'listening': return compositeView(q, { ...opts, lang: 'en' }, 'listening');
    default: {
      const el = h('div', { class: 'exercise' }, h('p', null, `Nieznany typ pytania: ${q.type}`));
      return { el, isReady: () => true, check: () => ({ correct: true, score: 1 }), correctText: () => '', hint: () => '' };
    }
  }
}
