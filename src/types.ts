// =============================================================
// Typy treści (pliki JSON w folderze content/)
// Tu opisujemy, jak wygląda sekcja, lekcja i pytanie.
// =============================================================

export type Subject = 'polish' | 'math' | 'english';
/** Klasy 7–8 mają sekcje na mapie; 4–6 tylko banki pytań do powtórek. */
export type Grade = 4 | 5 | 6 | 7 | 8;
export type Semester = 1 | 2;
export type Difficulty = 1 | 2 | 3;

/** Wszystkie formaty ćwiczeń, które umie wyświetlić aplikacja. */
export type QuestionType =
  | 'single_choice'   // jedna poprawna odpowiedź
  | 'multiple_choice' // kilka poprawnych odpowiedzi
  | 'true_false'      // prawda / fałsz (jedno lub kilka zdań)
  | 'fill_gap'        // uzupełnij lukę (___ w treści)
  | 'type_answer'     // wpisz odpowiedź
  | 'order_words'     // ułóż wyrazy w kolejności
  | 'match_pairs'     // połącz w pary
  | 'listening'       // słuchanie (angielski)
  | 'reading'         // czytanie ze zrozumieniem
  | 'flashcard'       // fiszka: znam / nie znam
  | 'word_problem'    // zadanie tekstowe z częściami a, b, c
  | 'open';           // zadanie otwarte z wzorcową odpowiedzią

/** Jedno pytanie. Nie każde pole jest potrzebne w każdym typie. */
export interface Question {
  id: string;
  type: QuestionType;
  topic: string;
  difficulty: Difficulty;
  grade?: Grade;        // jeśli brak – bierzemy z sekcji
  semester?: Semester;  // jeśli brak – bierzemy z sekcji
  lang?: 'pl' | 'en';   // język treści (do czytania na głos)
  instruction?: string; // polecenie po polsku (np. nad angielskim zdaniem)
  lektura?: string;     // pełny tytuł lektury, której dotyczy pytanie (pokazywany w ramce)
  prompt: string;
  explanation: string;
  hint?: string;

  options?: string[];                 // single/multiple choice
  answer?: unknown;                   // zależy od typu (patrz engine/check.ts)
  numeric?: boolean;                  // sprawdzaj jako liczbę (0,5 = 1/2)
  unit?: string;                      // jednostka pokazywana obok pola
  statements?: { text: string; answer: boolean }[]; // prawda/fałsz – kilka zdań
  gaps?: (string[] | null)[];         // fill_gap: lista wyboru dla każdej luki (null = wpisz)
  words?: string[];                   // order_words: dodatkowe "fałszywe" słowa
  pairs?: [string, string][];         // match_pairs
  audio?: { src?: string; text?: string; lang?: 'pl' | 'en' }; // listening
  text?: string;                      // reading: tekst do przeczytania
  textTitle?: string;
  questions?: Question[];             // reading / listening: pytania do tekstu
  back?: string;                      // flashcard: odwrotna strona
  parts?: WordProblemPart[];          // word_problem
  steps?: string[];                   // word_problem: rozwiązanie krok po kroku
  modelAnswer?: string;               // open: wzorcowa odpowiedź
  points?: number;                    // punkty (egzamin próbny, zadania otwarte)
}

export interface WordProblemPart {
  label: string;      // "a", "b", "c"
  prompt: string;
  answer: string | string[];
  numeric?: boolean;
  unit?: string;
}

export type LessonType = 'regular' | 'exam';

export interface Lesson {
  id: string;
  type: LessonType;
  title: string;
  /** Krótka karta z wyjaśnieniem pokazywana przed ćwiczeniami. */
  intro?: { title: string; text: string };
  /** Ile pytań zadać (domyślnie ok. 8). Reszta zostaje na powtórki. */
  length?: number;
  questions: Question[];
}

export interface Section {
  id: string;
  grade: Grade;
  semester: Semester;
  subject: Subject;
  order: number;          // kolejność na mapie (przedmioty rotują: pol, mat, ang…)
  title: string;          // temat, np. "Ułamki"
  theme: string;          // nazwa miejsca na mapie, np. "Most Ułamków"
  minigame: 'catch' | 'boss';
  boss?: string;          // nazwa bossa w walce
  story: string;          // scenka fabularna po ukończeniu sekcji
  card: { name: string; fact: string; art: string }; // karta kolekcjonerska
  topics?: Record<string, string>; // czytelne nazwy tematów, np. { "fractions-add": "Dodawanie ułamków" }
  lektury?: Record<string, string>; // temat → pełny tytuł lektury, np. { "wig-plot": "Charles Dickens, „Opowieść wigilijna”" }
  /** Ściąga proponowana na start działu („Potrzebujesz powtórzenia?”). */
  refresher?: { title: string; pages: { title: string; text: string }[] };
  lessons: Lesson[];
}

/** Bank pytań powtórkowych z wcześniejszej klasy (content/review/grade<4|5|6>/<subject>.json).
 *  Nie ma go na mapie – pytania trafiają tylko do lekcji „Powtórka”. */
export interface ReviewBank {
  id: string;
  grade: Grade;
  subject: Subject;
  title: string;
  topics?: Record<string, string>;
  lektury?: Record<string, string>;
  questions: Question[];
}

export interface PracticeExam {
  id: string;
  subject: Subject;
  grade: Grade;
  semester: Semester;
  title: string;
  timeLimitMin: number;
  topics?: Record<string, string>;
  tasks: Question[];
}

/** Wynik sprawdzenia jednej odpowiedzi. */
export interface CheckResult {
  correct: boolean;
  score: number;   // 0..1 – część poprawnych podpunktów
  points?: number; // zdobyte punkty (egzamin)
  maxPoints?: number;
}
