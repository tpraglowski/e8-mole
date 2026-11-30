// =============================================================
// Ekran lekcji – wspólny dla lekcji zwykłej, zadania egzaminacyjnego,
// powtórki (przypomnienie), trybu błędów i wyzwania dnia.
//
// Przebieg: karta z wyjaśnieniem → pytania → po każdej odpowiedzi
// zielone/czerwone okienko z wyjaśnieniem → zła odpowiedź wraca na
// koniec lekcji → podsumowanie.
// Autozapis: przy starcie, po KAŻDEJ odpowiedzi, przy wyjściu i końcu.
// =============================================================

import { allQuestionRefs, questionById, sectionById, sectionsFor } from '../../content';
import { answerCurrent, nextQuestion, progressOf, startRun } from '../../engine/adaptive';
import { pickDue } from '../../engine/leitner';
import { buildRecap, type RecapCandidate } from '../../engine/recap';
import { sfx } from '../../fx/sound';
import {
  addXp, checkBadges, isSectionDone, isSemesterDone, markActiveDay, markSubjectTried, recordAnswer, XP,
} from '../../state/progress';
import { comboKey, comboOf, type ActiveLesson, type SaveState } from '../../state/state';
import { save, state } from '../../state/store';
import type { Difficulty, Question, Section, Subject } from '../../types';
import { h, SUBJECT_NAMES, today } from '../../util';
import { confirmDialog, dialog, go, register } from '../app';
import { renderExercise, type ExerciseView } from '../exercises';
import { icon } from '../icons';
import { cheerStreak, isStreakMilestone } from '../moleCheer';

export type LessonKind = ActiveLesson['kind'];

export interface LessonParams {
  kind: LessonKind;
  sectionId?: string;
  lessonId?: string;
  then?: LessonParams;   // co uruchomić po tej lekcji (np. lekcja po powtórce)
  subject?: Subject;     // powtórka tylko z tego przedmiotu (powtórka przed lekcją)
}

/** Dane do ekranu podsumowania. */
export interface SummaryData {
  kind: LessonKind;
  title: string;
  correct: number;
  total: number;
  xp: number;
  weakTopics: string[];
  newBadges: string[];
  sectionId: string | null;
  lessonId: string | null;
  sectionJustDone: boolean;
  semesterJustDone: boolean;
  bestStreak?: number;
  then?: LessonParams;
}

const SESSION_RECAP = 'e8mole:recap-done';

// ---------- wybór pytań ----------

/** Filtr pytań dozwolonych w powtórkach (klasa/semestr). */
export function reviewFilter(s: SaveState): (id: string) => boolean {
  const g = s.grade ?? 8, sem = s.semester ?? 1;
  return (id) => {
    const ref = questionById(id);
    if (!ref) return false;
    if (!s.settings.crossReview) return ref.grade === g && ref.semester === sem;
    // Wcześniejsze lub bieżące kombinacje: klasa 7, semestr 2 powtarza semestr 2,
    // semestr 1 oraz klasy 4–6; klasa 8 dodatkowo całą klasę 7.
    return ref.grade < g || (ref.grade === g && ref.semester <= sem);
  };
}

export function dueIds(s: SaveState, max = 8, subject?: Subject): string[] {
  const allowed = reviewFilter(s);
  return pickDue(s.history, today(), (id) => allowed(id) && (!subject || questionById(id)?.subject === subject), max);
}

export function mistakeIds(s: SaveState, max = 10): string[] {
  const allowed = reviewFilter(s);
  return Object.entries(s.history)
    .filter(([id, hh]) => hh.wrong > 0 && (hh.lastAnswer === 'bad' || hh.box <= 2) && allowed(id))
    .sort((a, b) => (a[1].lastSeen < b[1].lastSeen ? 1 : -1))
    .slice(0, max)
    .map(([id]) => id);
}

/** Krótkie typy pytań, które pasują do szybkiej powtórki (bez długich tekstów). */
const QUICK_TYPES = new Set(['single_choice', 'multiple_choice', 'true_false', 'fill_gap', 'type_answer', 'order_words', 'match_pairs', 'flashcard']);

/**
 * Pytania do „dopełnienia” powtórki: banki z klas 4–6 oraz pytania z już
 * ukończonych lekcji bieżącego i wcześniejszych semestrów (nie z lekcji,
 * których uczeń jeszcze nie zrobił). Pomijamy pytania widziane dzisiaj.
 */
export function recapCandidates(s: SaveState, subject?: Subject): RecapCandidate[] {
  const allowed = reviewFilter(s);
  const d = today();
  return allQuestionRefs()
    .filter((r) => (!subject || r.subject === subject) && QUICK_TYPES.has(r.q.type) && allowed(r.q.id) && s.history[r.q.id]?.lastSeen !== d)
    .filter((r) => r.review || comboOf(s, `${r.grade}-${r.semester}`).completedLessons.includes(r.lessonId))
    .map((r) => ({ id: r.q.id, source: r.review ? String(r.grade) : `${r.grade}-${r.semester}` }));
}

/**
 * Pytania powtórki: najpierw zaległe, potem mieszanka z wcześniejszych klas i semestrów.
 * subject – powtórka przed lekcją bierze tylko przedmiot tej lekcji (polski przed polskim).
 */
export function recapIds(s: SaveState, max = 8, subject?: Subject): string[] {
  return buildRecap(dueIds(s, max, subject), recapCandidates(s, subject), max);
}

/** Pytanie dnia: najpierw zaległe, potem najsłabiej opanowane, a na start – z powtórek. */
export function dailyQuestionId(s: SaveState): string | null {
  const due = dueIds(s, 1);
  if (due.length) return due[0];
  const allowed = reviewFilter(s);
  const seen = Object.entries(s.history).filter(([id]) => allowed(id)).sort((a, b) => a[1].box - b[1].box);
  if (seen.length) return seen[0][0];
  const pool = recapCandidates(s);
  if (!pool.length) return null;
  // Ten sam wybór przez cały dzień (ziarno = data).
  const n = [...today()].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return pool[n % pool.length].id;
}

/** Powtórka na start każdej sesji nauki – z przedmiotu lekcji (jeśli jest z czego ją ułożyć). */
export function needsRecap(s: SaveState, subject?: Subject): boolean {
  return !sessionStorage.getItem(SESSION_RECAP) && recapIds(s, 8, subject).length >= 5;
}

function difficulties(ids: string[], local?: Map<string, Question>): Record<string, Difficulty> {
  const out: Record<string, Difficulty> = {};
  for (const id of ids) out[id] = (local?.get(id) ?? questionById(id)?.q)?.difficulty ?? 2;
  return out;
}

/** Tworzy nową aktywną lekcję albo zwraca null, gdy nie ma pytań. */
function buildLesson(s: SaveState, p: LessonParams): ActiveLesson | null {
  const combo = comboKey(s.grade ?? 8, s.semester ?? 1);
  let ids: string[] = [];
  let target = 8;
  if (p.kind === 'regular' || p.kind === 'exam') {
    const sec = sectionById(p.sectionId!);
    const lesson = sec?.lessons.find((l) => l.id === p.lessonId);
    if (!sec || !lesson) return null;
    ids = lesson.questions.map((q) => q.id);
    target = lesson.length ?? (lesson.type === 'exam' ? ids.length : 8);
  } else if (p.kind === 'recap') {
    ids = recapIds(s, 8, p.subject); target = ids.length;
  } else if (p.kind === 'mistakes') {
    ids = mistakeIds(s, 10); target = ids.length;
  } else if (p.kind === 'daily') {
    const id = dailyQuestionId(s);
    ids = id ? [id] : []; target = 1;
  }
  if (!ids.length) return null;
  return {
    kind: p.kind, combo,
    sectionId: p.sectionId ?? null, lessonId: p.lessonId ?? null,
    run: startRun(ids, target, difficulties(ids)),
    xp: 0, hintsUsed: [], wrongTopics: {}, startedAt: Date.now(),
    subject: p.subject,
  };
}

function lessonTitle(a: ActiveLesson): string {
  if (a.kind === 'recap') return a.subject ? `Powtórka przed lekcją: ${SUBJECT_NAMES[a.subject]}` : 'Powtórka';
  if (a.kind === 'mistakes') return 'Tryb błędów';
  if (a.kind === 'daily') return 'Wyzwanie dnia';
  const sec = sectionById(a.sectionId!);
  return sec?.lessons.find((l) => l.id === a.lessonId)?.title ?? 'Lekcja';
}

function subjectOf(a: ActiveLesson): Subject | 'mixed' {
  if (a.subject) return a.subject;
  if (a.sectionId) return sectionById(a.sectionId)?.subject ?? 'mixed';
  return 'mixed';
}

// ---------- ekran ----------

register('lesson', (root, params: LessonParams & { resume?: boolean }) => {
  const s = state();
  let a = s.activeLesson;

  // Wznowienie przerwanej lekcji albo start nowej.
  // Sprawdzamy, czy zapisana lekcja to NA PEWNO ta, którą kliknięto (ta sama lekcja,
  // a przy powtórce – ten sam przedmiot). Inaczej zaczynamy właściwą od nowa.
  const sameLesson = a && (params.resume || (a.kind === params.kind && a.lessonId === (params.lessonId ?? null)
    && (a.kind !== 'recap' || (a.subject ?? null) === (params.subject ?? null))));
  if (!a || !sameLesson) {
    a = buildLesson(s, params);
    if (!a) {
      root.append(h('section', { class: 'card center' },
        h('h1', null, params.kind === 'mistakes' ? 'Brak błędów do poprawy' : 'Nic do powtórki'),
        h('p', { class: 'muted' }, params.kind === 'mistakes'
          ? 'Nie masz teraz pytań z błędami. Świetna robota!'
          : 'Na dziś nie ma zaległych pytań. Wróć jutro albo zrób nową lekcję.'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => go('home') }, 'Wróć do mapy')));
      if (params.then) go('lesson', params.then);
      return;
    }
    s.activeLesson = a;
    save(); // zapis przy starcie lekcji
  }
  if (a.kind === 'recap') sessionStorage.setItem(SESSION_RECAP, '1');

  const active = a;
  const sec = active.sectionId ? sectionById(active.sectionId) : undefined;
  const lesson = sec?.lessons.find((l) => l.id === active.lessonId);
  const subj = subjectOf(active);
  document.body.dataset.subject = subj;
  const local = new Map<string, Question>(lesson?.questions.map((q) => [q.id, q]) ?? []);
  const diffs = difficulties([...active.run.pool, ...active.run.retry, active.run.current ?? ''], local);
  const getQ = (id: string) => local.get(id) ?? questionById(id)?.q;

  // --- elementy ekranu ---
  const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Postęp lekcji', 'aria-valuemin': '0', 'aria-valuemax': '100' },
    h('div', { class: 'progress-fill' }));
  const exitBtn = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Wyjdź z lekcji (postęp zostanie zapisany)', html: icon('close'),
    onclick: () => exit() });
  const head = h('div', { class: 'lesson-head' }, exitBtn, bar,
    h('span', { class: 'lesson-xp', 'aria-live': 'polite' }));
  const body = h('div', { class: 'lesson-body' });
  const footer = h('div', { class: 'lesson-footer' });
  root.append(h('div', { class: 'lesson' }, h('h1', { class: 'sr-only' }, lessonTitle(active)), head, body, footer));

  let view: ExerciseView | null = null;
  let phase: 'intro' | 'answer' | 'feedback' | 'busy' = 'answer';
  let usedHint = false;

  const updateBar = () => {
    const pct = Math.round(progressOf(active.run) * 100);
    (bar.firstElementChild as HTMLElement).style.width = pct + '%';
    bar.setAttribute('aria-valuenow', String(pct));
    (head.querySelector('.lesson-xp') as HTMLElement).innerHTML = `${icon('star', 16)} +${active.xp}`;
  };

  const exit = async () => {
    const ok = await confirmDialog('Przerwać lekcję?', 'Twój postęp jest zapisany. Gdy wrócisz, zaczniesz od tego samego pytania.', 'Wyjdź', 'Zostań');
    if (ok) { save(); go('home'); }
  };

  // --- karta z wyjaśnieniem (tylko na początku nowej lekcji) ---
  const showIntro = () => {
    phase = 'intro';
    body.replaceChildren(h('div', { class: 'intro-card' },
      h('p', { class: 'eyebrow' }, lesson!.type === 'exam' ? 'Zadanie egzaminacyjne' : 'Nowy temat'),
      h('h2', null, lesson!.intro!.title),
      h('p', { class: 'pre' }, lesson!.intro!.text)));
    footer.replaceChildren(h('button', { type: 'button', class: 'btn primary wide', onclick: () => showQuestion() }, 'Zaczynamy'));
    (footer.firstElementChild as HTMLElement).focus();
  };

  // --- karta przed powtórką na start sesji (z możliwością pominięcia) ---
  const showRecapIntro = () => {
    phase = 'intro';
    const nextLesson = params.then?.sectionId ? sectionById(params.then.sectionId)?.lessons.find((l) => l.id === params.then!.lessonId) : undefined;
    const n = active.run.target;
    body.replaceChildren(h('div', { class: 'intro-card' },
      h('p', { class: 'eyebrow' }, active.subject ? `Powtórka · ${SUBJECT_NAMES[active.subject]}` : 'Powtórka'),
      h('h2', null, 'Najpierw krótka powtórka'),
      h('p', { class: 'pre' }, (nextLesson ? `Zanim zaczniesz lekcję „${nextLesson.title}”, ` : '') +
        `powtórzmy ${n} ${n === 1 ? 'pytanie' : n < 5 ? 'pytania' : 'pytań'}` +
        (active.subject ? ` z przedmiotu: ${SUBJECT_NAMES[active.subject].toLowerCase()}` : '') +
        ' – z wcześniejszych lekcji i z klas 4–6. To pomaga nie zapominać.')));
    footer.replaceChildren(
      ...(params.then ? [h('button', { type: 'button', class: 'btn soft', onclick: () => {
        s.activeLesson = null;
        save();
        go('lesson', params.then);
      } }, 'Pomiń powtórkę')] : []),
      h('button', { type: 'button', class: 'btn primary wide', onclick: () => showQuestion() }, 'Zaczynamy'));
    (footer.lastElementChild as HTMLElement).focus();
  };

  // --- pytanie ---
  const showQuestion = () => {
    const id = active.run.current;
    if (!id) { finish(); return; }
    const q = getQ(id);
    if (!q) { // pytanie usunięte z treści – pomiń je
      active.run = nextQuestion(active.run, diffs);
      save();
      showQuestion();
      return;
    }
    phase = 'answer';
    usedHint = active.hintsUsed.includes(id);
    updateBar();
    const lang: 'pl' | 'en' = q.lang ?? (questionById(id)?.subject === 'english' || subj === 'english' ? 'en' : 'pl');
    const checkBtn = h('button', { type: 'button', class: 'btn primary wide', disabled: true, onclick: () => doCheck() }, 'Sprawdź');
    view = renderExercise(q, {
      lang,
      mathKeyboard: (questionById(id)?.subject ?? subj) === 'math',
      onChange: () => { checkBtn.disabled = !view!.isReady(); },
      submit: () => { if (view!.isReady()) doCheck(); },
    });
    const hintText = h('p', { class: 'hint-text', 'aria-live': 'polite' });
    const hintBtn = h('button', { type: 'button', class: 'btn soft', html: `${icon('bulb', 18)}<span>Podpowiedź</span>`,
      title: 'Podpowiedź obniża XP za to pytanie',
      onclick: () => {
        hintText.textContent = view!.hint();
        if (!usedHint) { usedHint = true; active.hintsUsed.push(id); save(); }
        hintBtn.disabled = true;
      } });
    body.replaceChildren(
      ...(active.run.currentIsRetry ? [h('p', { class: 'retry-tag' }, 'Spróbuj jeszcze raz')] : []),
      view.el, hintText);
    footer.replaceChildren(hintBtn, checkBtn);
  };

  // --- sprawdzenie odpowiedzi ---
  const doCheck = async () => {
    if (phase !== 'answer' || !view || !view.isReady()) return;
    phase = 'busy';
    footer.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
    const id = active.run.current!;
    const q = getQ(id)!;
    const res = await view.check();
    const first = !active.run.currentIsRetry;

    // XP: pierwsze podejście 10, z podpowiedzią 5, ponowne 3. Wyzwanie dnia ×2.
    let gained = 0;
    if (res.correct) gained = first ? (usedHint ? XP.withHint : XP.correct) : XP.retry;
    else if (res.score > 0 && first) gained = Math.round(XP.correct * res.score / 2);
    if (active.kind === 'daily') gained *= 2;
    active.xp += gained;
    addXp(s, gained);

    recordAnswer(s, id, res.correct); // historia + Leitner
    if (!res.correct) active.wrongTopics[q.topic] = (active.wrongTopics[q.topic] ?? 0) + 1;
    answerCurrent(active.run, res.correct);

    // Seria idealnych odpowiedzi: dobrze za pierwszym razem i bez podpowiedzi.
    // Liczy się także między lekcjami; zła odpowiedź lub podpowiedź ją zeruje.
    const perfect = res.correct && first && !usedHint;
    s.perfectStreak = perfect ? s.perfectStreak + 1 : 0;
    s.answerStreakBest = Math.max(s.answerStreakBest, s.perfectStreak);
    active.bestStreak = Math.max(active.bestStreak ?? 0, s.perfectStreak);
    save(); // zapis po każdej odpowiedzi
    sfx(res.correct ? 'correct' : 'wrong');
    updateBar();
    if (perfect && isStreakMilestone(s.perfectStreak)) cheerStreak(s.perfectStreak);

    // Okienko z wynikiem i wyjaśnieniem.
    phase = 'feedback';
    const extra = view.afterCheck?.() ?? null;
    const panel = h('div', { class: 'feedback ' + (res.correct ? 'ok' : 'bad'), role: 'status' },
      h('p', { class: 'fb-title', html: `${icon(res.correct ? 'check' : 'close', 22)}<span>${res.correct ? 'Dobrze!' : res.score > 0 ? 'Częściowo dobrze' : 'Nie tym razem'}</span>` }),
      !res.correct ? h('p', { class: 'fb-answer' }, h('b', null, 'Poprawna odpowiedź: '), h('span', { class: 'pre' }, view.correctText())) : null,
      h('p', { class: 'fb-expl pre' }, q.explanation),
      extra,
      !res.correct ? h('p', { class: 'muted small' }, 'To pytanie wróci na końcu lekcji.') : null,
      gained ? h('p', { class: 'fb-xp' }, `+${gained} XP`) : null);
    body.append(panel);
    const next = h('button', { type: 'button', class: 'btn primary wide', onclick: () => goNext() }, 'Dalej');
    footer.replaceChildren(next);
    next.focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const goNext = () => {
    if (phase !== 'feedback') return;
    active.run = nextQuestion(active.run, diffs);
    save();
    showQuestion();
  };

  // --- koniec lekcji ---
  const finish = () => {
    phase = 'busy';
    const total = Object.keys(active.run.firstTry).length;
    const correct = Object.values(active.run.firstTry).filter(Boolean).length;
    const acc = total ? correct / total : 0;
    let bonus = 0;
    if (active.kind === 'regular' || active.kind === 'exam') {
      bonus = XP.lessonDone + (acc >= 0.9 ? XP.perfect : 0);
      const c = comboOf(s, active.combo);
      if (!c.completedLessons.includes(active.lessonId!)) c.completedLessons.push(active.lessonId!);
      c.currentSection = active.sectionId;
      c.currentLesson = active.lessonId;
    }
    if (active.kind === 'daily') s.daily = { date: today(), done: true };
    active.xp += bonus;
    addXp(s, bonus);
    markActiveDay(s);
    if (subj !== 'mixed') markSubjectTried(s, subj);

    // Czy właśnie skończyła się sekcja / semestr?
    let sectionJustDone = false, semesterJustDone = false;
    let allSecs: Section[] = [];
    if (sec) {
      allSecs = sectionsFor(sec.grade, sec.semester);
      const c = comboOf(s, active.combo);
      sectionJustDone = isSectionDone(s, sec) && !c.celebratedSections.includes(sec.id);
      if (sectionJustDone && !s.cards.includes(sec.id)) s.cards.push(sec.id);
      semesterJustDone = isSemesterDone(s, allSecs) && !c.celebratedSemester;
    }
    const newBadges = checkBadges(s, { lessonAccuracy: total >= 3 ? acc : 0, allSections: allSecs, semesterDone: semesterJustDone || undefined });
    s.lessonsLog.push({ date: today(), kind: active.kind, lessonId: active.lessonId, subject: subj, correct, total, xp: active.xp });
    if (s.lessonsLog.length > 500) s.lessonsLog.splice(0, s.lessonsLog.length - 500);
    s.activeLesson = null;
    save(); // zapis na końcu lekcji
    sfx('lesson');

    const weak = Object.entries(active.wrongTopics).sort((x, y) => y[1] - x[1]).map(([t]) => t).slice(0, 3);
    const summary: SummaryData = {
      kind: active.kind, title: lessonTitle(active), correct, total, xp: active.xp, weakTopics: weak, newBadges,
      sectionId: active.sectionId, lessonId: active.lessonId, sectionJustDone, semesterJustDone, bestStreak: active.bestStreak ?? 0, then: params.then,
    };
    go(sectionJustDone ? 'sectionDone' : 'summary', summary);
  };

  // --- klawiatura: 1–4 wybór, Enter sprawdź/dalej, Esc wyjście ---
  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector('.modal')) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (e.key === 'Escape') { e.preventDefault(); exit(); return; }
    if (e.key === 'Enter' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
      e.preventDefault();
      if (phase === 'intro') showQuestion();
      else if (phase === 'answer') doCheck();
      else if (phase === 'feedback') goNext();
      return;
    }
    if (phase === 'answer' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && view?.onKey?.(e.key)) e.preventDefault();
  };
  document.addEventListener('keydown', onKey);

  // Start: karta wprowadzająca tylko przy świeżej lekcji z intro.
  const fresh = Object.keys(active.run.firstTry).length === 0 && !active.run.currentIsRetry;
  if (fresh && active.kind === 'recap') showRecapIntro();
  else if (fresh && lesson?.intro) showIntro();
  else showQuestion();

  return () => {
    document.removeEventListener('keydown', onKey);
    delete document.body.dataset.subject;
  };
});

/** Pomocnik dla mapy: uruchom lekcję, ale najpierw powtórkę, jeśli trzeba. */
export async function startLesson(p: LessonParams) {
  const s = state();
  if (s.activeLesson && (s.activeLesson.lessonId !== (p.lessonId ?? null) || s.activeLesson.kind !== p.kind)) {
    const choice = await dialog('Masz przerwaną lekcję', `„${lessonTitle(s.activeLesson)}” czeka na dokończenie. Co robimy?`,
      [{ label: 'Dokończ przerwaną' }, { label: 'Zacznij nową', kind: 'primary' }]);
    if (choice === 0) { go('lesson', { ...p, resume: true }); return; }
    if (choice !== 1) return;
    s.activeLesson = null;
    save(); // porzucenie lekcji też zapisujemy
  }
  // Początek działu: zapytaj, czy przypomnieć temat (np. lekturę czytaną dawno temu).
  const sec = p.sectionId ? sectionById(p.sectionId) : undefined;
  if (sec?.refresher && p.kind === 'regular' && sec.lessons[0]?.id === p.lessonId) {
    const c = comboOf(s, `${sec.grade}-${sec.semester}`);
    if (!c.completedLessons.includes(p.lessonId!) && !c.refresherAsked.includes(sec.id)) {
      c.refresherAsked.push(sec.id);
      save();
      const want = await dialog('Potrzebujesz powtórzenia?',
        `Zaczynasz nowy dział: „${sec.theme}”.\nCzy chcesz najpierw przypomnieć sobie ${sec.refresher.title}?`,
        [{ label: 'Nie, pamiętam' }, { label: 'Tak, przypomnij mi', kind: 'primary' }]);
      if (want === 1) { go('refresher', { sectionId: sec.id, then: p }); return; }
      if (want !== 0) return; // zamknięte okienko – zostajemy na mapie (zapytamy przez przycisk „Ściąga”)
    }
  }
  // Powtórka na start sesji – tylko z przedmiotu klikniętej lekcji, żeby
  // po wybraniu polskiego nie pojawiała się nagle matematyka.
  if ((p.kind === 'regular' || p.kind === 'exam') && sec && needsRecap(s, sec.subject)) {
    go('lesson', { kind: 'recap', subject: sec.subject, then: p });
    return;
  }
  go('lesson', p);
}

/** Ile zaległych pytań (do kafelka na mapie). */
export function dueCount(s: SaveState): number {
  return dueIds(s, 999).length;
}
