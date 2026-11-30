// =============================================================
// Wspólny szablon mini-gier.
// Każda gra dostaje pytania z banku SWOJEJ sekcji i zwraca wynik.
// Wynik trafia do tego samego systemu XP i historii (Leitner).
// =============================================================

import type { Question, Section } from '../types';
import { sectionQuestions } from '../content';
import { shuffle } from '../util';

/** Pytanie uproszczone do gry: treść + 2–4 odpowiedzi. */
export interface GameQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  lang: 'pl' | 'en';
}

export interface GameAnswer { id: string; correct: boolean }

export interface GameResult {
  score: number;          // punkty w grze (rekord)
  won?: boolean;          // walka z bossem
  answers: GameAnswer[];  // do historii pytań
}

/** Interfejs gry: uruchom w kontenerze, wywołaj done() na końcu. Zwraca funkcję sprzątającą. */
export type GameFn = (box: HTMLElement, qs: GameQuestion[], done: (r: GameResult) => void) => () => void;

/** Zamienia pytania sekcji na pytania do gry (tylko krótkie, zamknięte). */
export function gameQuestions(sec: Section): GameQuestion[] {
  return toGameQuestions(sectionQuestions(sec), sec.subject === 'english' ? 'en' : 'pl');
}

/** To samo dla dowolnej listy pytań (np. pojedynek rodzic–dziecko, banki z klas 4–6). */
export function toGameQuestions(questions: Question[], lang: 'pl' | 'en'): GameQuestion[] {
  const out: GameQuestion[] = [];
  const add = (q: Question) => {
    if (q.type === 'single_choice' && q.options && q.options.length <= 4 && q.options.every((o) => o.length <= 40)) {
      // Tasujemy odpowiedzi i przeliczamy indeks poprawnej.
      const order = shuffle(q.options.map((_, i) => i));
      out.push({ id: q.id, prompt: q.prompt, options: order.map((i) => q.options![i]), answer: order.indexOf(q.answer as number), lang: q.lang ?? lang });
    } else if (q.type === 'true_false' && !q.statements) {
      out.push({ id: q.id, prompt: q.prompt, options: ['Prawda', 'Fałsz'], answer: q.answer ? 0 : 1, lang: q.lang ?? lang });
    }
  };
  for (const q of questions) {
    if (q.type === 'reading' || q.type === 'listening') q.questions?.forEach(add);
    else add(q);
  }
  return shuffle(out);
}
