// =============================================================
// Wczytywanie treści z plików JSON.
// Aby dodać sekcję, wystarczy dodać plik:
//   content/grade8/semester1/math/procenty.json
// Vite sam znajdzie wszystkie pliki pasujące do wzorca poniżej.
// =============================================================

import type { Grade, PracticeExam, Question, ReviewBank, Section, Semester, Subject } from './types';

// Leniwe ładowanie – pliki pobierane dopiero, gdy są potrzebne.
const sectionFiles = import.meta.glob<Section>('/content/grade*/semester*/*/*.json', { import: 'default' });
const reviewFiles = import.meta.glob<ReviewBank>('/content/review/grade*/*.json', { import: 'default' });
const examFiles = import.meta.glob<PracticeExam>('/content/practice/*.json', { import: 'default' });

/** Informacje o pytaniu potrzebne poza lekcją (powtórki, statystyki). */
export interface QuestionRef {
  q: Question;
  sectionId: string;
  lessonId: string;
  subject: Subject;
  grade: Grade;
  semester: Semester;
  review?: boolean; // pytanie z banku powtórek (klasy 4–6)
}

let allSections: Section[] | null = null;
const questionIndex = new Map<string, QuestionRef>();
const topicSubject = new Map<string, Subject>();

/** Wczytuje wszystkie sekcje (wszystkie klasy) i buduje indeks pytań. */
export async function loadAllSections(): Promise<Section[]> {
  if (allSections) return allSections;
  const [loaded, banks] = await Promise.all([
    Promise.all(Object.values(sectionFiles).map((load) => load())),
    Promise.all(Object.values(reviewFiles).map((load) => load())),
  ]);
  // Banki powtórek z klas 4–6: tylko do indeksu pytań (bez mapy).
  for (const b of banks) {
    Object.assign(TOPIC_NAMES, b.topics ?? {});
    for (const q of b.questions) {
      tagLektura(q, b.lektury);
      q.grade ??= b.grade;
      q.semester ??= 1;
      questionIndex.set(q.id, { q, sectionId: b.id, lessonId: '', subject: b.subject, grade: q.grade, semester: q.semester, review: true });
      topicSubject.set(q.topic, b.subject);
    }
  }
  allSections = loaded.sort((a, b) => a.grade - b.grade || a.semester - b.semester || a.order - b.order);
  for (const s of allSections) {
    Object.assign(TOPIC_NAMES, s.topics ?? {});
    for (const l of s.lessons) {
      for (const q of l.questions) {
        tagLektura(q, s.lektury);
        // Pytanie dziedziczy klasę i semestr z sekcji, jeśli ich nie ma.
        q.grade ??= s.grade;
        q.semester ??= s.semester;
        questionIndex.set(q.id, { q, sectionId: s.id, lessonId: l.id, subject: s.subject, grade: q.grade, semester: q.semester });
        topicSubject.set(q.topic, s.subject);
      }
    }
  }
  return allSections;
}

/** Ustawia pełny tytuł lektury na podstawie tematu pytania (także w podpunktach). */
function tagLektura(q: Question, map?: Record<string, string>) {
  if (map?.[q.topic]) q.lektura ??= map[q.topic];
  q.questions?.forEach((sq) => { if (map?.[sq.topic]) sq.lektura ??= map[sq.topic]; });
}

/** Sekcje wybranej klasy i semestru w kolejności na mapie. */
export function sectionsFor(grade: Grade, semester: Semester): Section[] {
  return (allSections ?? []).filter((s) => s.grade === grade && s.semester === semester);
}

export function sectionById(id: string): Section | undefined {
  return allSections?.find((s) => s.id === id);
}

export function questionById(id: string): QuestionRef | undefined {
  return questionIndex.get(id);
}

export function allQuestionRefs(): QuestionRef[] {
  return [...questionIndex.values()];
}

export function subjectOfTopic(topic: string): Subject | undefined {
  return topicSubject.get(topic);
}

/** Wszystkie pytania sekcji (np. do mini-gry). */
export function sectionQuestions(s: Section): Question[] {
  return s.lessons.flatMap((l) => l.questions);
}

/** Próbne egzaminy (arkusze) – wszystkie dostępne. */
export async function loadPracticeExams(): Promise<PracticeExam[]> {
  const loaded = await Promise.all(Object.values(examFiles).map((load) => load()));
  for (const e of loaded) {
    Object.assign(TOPIC_NAMES, e.topics ?? {});
    for (const t of e.tasks) {
      t.grade ??= e.grade;
      t.semester ??= e.semester;
      if (!topicSubject.has(t.topic)) topicSubject.set(t.topic, e.subject);
    }
  }
  return loaded;
}

/** Czytelne nazwy tematów – zbierane z pól "topics" w plikach sekcji i arkuszy. */
export const TOPIC_NAMES: Record<string, string> = {};

export function topicName(t: string): string {
  return TOPIC_NAMES[t] ?? t;
}
