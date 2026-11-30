// Testy plików treści: struktura, rotacja przedmiotów, poprawne odpowiedzi.
// Uruchamiają się przy każdym `npm test`, więc błąd w nowym pliku JSON wyjdzie od razu.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { PracticeExam, Question, ReviewBank, Section } from '../src/types';

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.json') ? [path.join(dir, e.name)] : []);
}
const sectionFiles = walk('content').filter((f) => /grade[78][\\/]semester[12]/.test(f));
const sections: Section[] = sectionFiles.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const exams: PracticeExam[] = walk('content/practice').map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));

function flat(qs: Question[]): Question[] {
  return qs.flatMap((q) => [q, ...flat(q.questions ?? [])]);
}

function checkQuestion(q: Question) {
  expect(q.id, 'id').toBeTruthy();
  expect(q.topic, `${q.id} topic`).toBeTruthy();
  expect(q.explanation, `${q.id} explanation`).toBeTruthy();
  expect([1, 2, 3], `${q.id} difficulty`).toContain(q.difficulty);
  expect(q.grade, `${q.id} grade`).toBeDefined();
  expect(q.semester, `${q.id} semester`).toBeDefined();
  switch (q.type) {
    case 'single_choice':
      expect(Number.isInteger(q.answer) && (q.answer as number) < q.options!.length, `${q.id} answer index`).toBe(true);
      break;
    case 'multiple_choice':
      expect((q.answer as number[]).every((i) => i < q.options!.length), `${q.id} answers`).toBe(true);
      break;
    case 'true_false':
      expect(q.statements ? q.statements.length > 0 : typeof q.answer === 'boolean', `${q.id} tf`).toBe(true);
      break;
    case 'fill_gap': {
      const gaps = q.prompt.split('___').length - 1;
      expect((q.answer as unknown[]).length, `${q.id} gaps`).toBe(gaps);
      if (q.gaps) (q.answer as string[]).forEach((a, i) => { if (q.gaps![i]) expect(q.gaps![i], `${q.id} gap ${i}`).toContain(a); });
      break;
    }
    case 'match_pairs':
      expect(q.pairs!.length).toBeGreaterThanOrEqual(2);
      break;
    case 'reading': case 'listening':
      expect(q.questions!.length, `${q.id} sub-questions`).toBeGreaterThanOrEqual(3);
      expect(q.questions!.length).toBeLessThanOrEqual(6);
      break;
    case 'word_problem':
      expect(q.parts!.length).toBeGreaterThan(0);
      expect(q.steps!.length).toBeGreaterThan(0);
      break;
    case 'open':
      expect(q.modelAnswer).toBeTruthy();
      break;
  }
}

describe('sekcje', () => {
  it('są co najmniej 3 sekcje startowe', () => expect(sections.length).toBeGreaterThanOrEqual(3));

  it('ścieżka do pliku zgadza się z klasą, semestrem i przedmiotem', () => {
    sectionFiles.forEach((f, i) => {
      const s = sections[i];
      expect(f.replace(/\\/g, '/')).toContain(`grade${s.grade}/semester${s.semester}/${s.subject}/`);
    });
  });

  it('6–8 lekcji, mini-gra, zadanie egzaminacyjne pod koniec, scenka i karta', () => {
    for (const s of sections) {
      expect(s.lessons.length, s.id).toBeGreaterThanOrEqual(6);
      expect(s.lessons.length, s.id).toBeLessThanOrEqual(8);
      expect(['catch', 'boss']).toContain(s.minigame);
      expect(s.lessons.slice(-2).some((l) => l.type === 'exam'), `${s.id} exam near end`).toBe(true);
      expect(Boolean(s.story && s.card?.name && s.theme), s.id).toBe(true);
    }
  });

  it('przedmioty rotują (polski → matematyka → angielski), a typ mini-gry się zmienia', () => {
    for (const [g, sem] of [[7, 1], [7, 2], [8, 1], [8, 2]]) {
      const list = sections.filter((s) => s.grade === g && s.semester === sem).sort((a, b) => a.order - b.order);
      const rot = ['polish', 'math', 'english'];
      list.forEach((s, i) => {
        expect(s.subject, s.id).toBe(rot[i % 3]);
        if (i > 0) expect(s.minigame, `${s.id} minigame alternates`).not.toBe(list[i - 1].minigame);
      });
    }
  });

  it('każde pytanie ma poprawną budowę, a id są unikalne', () => {
    const ids = new Set<string>();
    const all = [...sections.flatMap((s) => flat(s.lessons.flatMap((l) => l.questions))), ...exams.flatMap((e) => flat(e.tasks))];
    for (const q of all) {
      checkQuestion(q);
      expect(ids.has(q.id), `duplikat ${q.id}`).toBe(false);
      ids.add(q.id);
    }
  });

  it('lekcja ma co najmniej tyle pytań, ile ma zadać', () => {
    for (const s of sections) for (const l of s.lessons) {
      expect(l.questions.length, l.id).toBeGreaterThanOrEqual(l.length ?? 8);
    }
  });
});

describe('banki powtórek z klas 4–6', () => {
  const bankFiles = fs.existsSync('content/review') ? walk('content/review') : [];
  const banks: ReviewBank[] = bankFiles.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));

  it('jest bank dla każdej klasy 4–6 i każdego przedmiotu', () => {
    for (const g of [4, 5, 6]) for (const subj of ['polish', 'math', 'english']) {
      expect(banks.some((b) => b.grade === g && b.subject === subj), `brak banku ${g}/${subj}`).toBe(true);
    }
  });

  it('ścieżka zgadza się z klasą i przedmiotem, a pytania mają tę samą klasę', () => {
    bankFiles.forEach((f, i) => {
      const b = banks[i];
      expect(f.replace(/\\/g, '/')).toContain(`review/grade${b.grade}/${b.subject}.json`);
      for (const q of flat(b.questions)) {
        expect(q.grade, q.id).toBe(b.grade);
        expect(b.topics?.[q.topic], `${q.id}: temat ${q.topic} bez nazwy`).toBeTruthy();
      }
    });
  });

  it('pytania są krótkie i poprawnie zbudowane, id unikalne w całej treści', () => {
    const ids = new Set([
      ...sections.flatMap((s) => flat(s.lessons.flatMap((l) => l.questions))).map((q) => q.id),
      ...exams.flatMap((e) => flat(e.tasks)).map((q) => q.id),
    ]);
    for (const b of banks) {
      expect(b.questions.length, b.id).toBeGreaterThanOrEqual(20);
      for (const q of b.questions) {
        checkQuestion(q);
        expect(['reading', 'listening', 'open'], `${q.id}: za długi typ do powtórki`).not.toContain(q.type);
        expect(ids.has(q.id), `duplikat ${q.id}`).toBe(false);
        ids.add(q.id);
      }
    }
  });
});

describe('egzaminy próbne', () => {
  it('jeden arkusz na przedmiot, z limitem czasu i punktami', () => {
    expect(exams.map((e) => e.subject).sort()).toEqual(['english', 'math', 'polish']);
    for (const e of exams) {
      expect(e.timeLimitMin).toBeGreaterThan(0);
      expect(e.tasks.every((t) => (t.points ?? 1) > 0)).toBe(true);
    }
  });
  it('arkusz angielski zawiera słuchanie', () => {
    expect(exams.find((e) => e.subject === 'english')!.tasks.some((t) => t.type === 'listening')).toBe(true);
  });
});
