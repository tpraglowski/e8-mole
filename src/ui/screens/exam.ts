// =============================================================
// Egzamin próbny: pełny arkusz w formacie egzaminu ósmoklasisty,
// z limitem czasu, punktami i omówieniem każdego zadania na końcu.
// Podczas pisania nie ma podpowiedzi ani kolorów – jak na egzaminie.
// =============================================================

import { loadPracticeExams } from '../../content';
import { sfx } from '../../fx/sound';
import { addXp, markActiveDay, markSubjectTried, recordAnswer } from '../../state/progress';
import { save, state } from '../../state/store';
import type { CheckResult, PracticeExam } from '../../types';
import { h, today, SUBJECT_NAMES } from '../../util';
import { confirmDialog, go, register, screenTitle } from '../app';
import { renderExercise, type ExerciseView } from '../exercises';
import { icon } from '../icons';
import { withLoading } from '../loading';

register('exam', (root) => {
  const s = state();
  root.append(screenTitle('Egzamin próbny'));
  const list = h('div', { class: 'exam-list' });
  root.append(h('section', { class: 'card' },
    h('p', null, 'Arkusz w formacie egzaminu ósmoklasisty. Masz limit czasu, a po zakończeniu zobaczysz punkty i omówienie każdego zadania.'),
    s.grade === 8 && s.semester === 2 ? h('p', { class: 'highlight' }, 'To jest Twój etap przygotowania do egzaminu – rób arkusze regularnie!') : null,
    list));
  withLoading(loadPracticeExams()).then((exams) => {
    if (!exams.length) { list.append(h('p', { class: 'muted' }, 'Brak arkuszy.')); return; }
    for (const e of exams.sort((a, b) => a.subject.localeCompare(b.subject))) {
      const maxPts = e.tasks.reduce((n, t) => n + (t.points ?? 1), 0);
      const best = s.practiceBest[e.id];
      list.append(h('button', { type: 'button', class: `exam-pick subj-${e.subject}`, onclick: () => go('examRun', e) },
        h('span', { class: 'eyebrow' }, SUBJECT_NAMES[e.subject]),
        h('b', null, e.title),
        h('span', { class: 'muted small' }, `${e.tasks.length} zadań · ${maxPts} pkt · ${e.timeLimitMin} min` + (best !== undefined ? ` · najlepszy wynik ${best}%` : ''))));
    }
  });
});

register('examRun', (root, exam: PracticeExam) => {
  const s = state();
  const lang: 'pl' | 'en' = exam.subject === 'english' ? 'en' : 'pl';
  const views: ExerciseView[] = exam.tasks.map((t) => renderExercise(t, {
    lang: t.lang ?? lang, mathKeyboard: exam.subject === 'math', examMode: true,
    onChange: () => updateNav(), submit: () => updateNav(),
  }));
  let idx = 0;
  let deadline = Date.now() + exam.timeLimitMin * 60_000;
  let finished = false;

  const timer = h('span', { class: 'exam-timer', role: 'timer', 'aria-live': 'off' });
  const nav = h('div', { class: 'exam-nav', role: 'navigation', 'aria-label': 'Zadania' });
  const taskBox = h('div', { class: 'exam-task' });
  root.append(h('div', { class: 'exam-run' },
    h('div', { class: 'exam-top' },
      h('h1', { class: 'small-title' }, exam.title),
      timer,
      h('button', { type: 'button', class: 'btn soft small', onclick: () => endExam(false) }, 'Zakończ')),
    nav, taskBox,
    h('div', { class: 'row gap center' },
      h('button', { type: 'button', class: 'btn soft', onclick: () => show(idx - 1) }, 'Poprzednie'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => (idx < views.length - 1 ? show(idx + 1) : endExam(false)) }, 'Następne'))));

  const updateNav = () => {
    nav.replaceChildren(...views.map((v, i) => h('button', {
      type: 'button', class: 'nav-dot' + (i === idx ? ' current' : '') + (v.isReady() ? ' answered' : ''),
      'aria-label': `Zadanie ${i + 1}` + (v.isReady() ? ' (odpowiedziano)' : ''), onclick: () => show(i),
    }, String(i + 1))));
  };

  const show = (i: number) => {
    if (i < 0 || i >= views.length) return;
    idx = i;
    const t = exam.tasks[i];
    taskBox.replaceChildren(
      h('p', { class: 'eyebrow' }, `Zadanie ${i + 1} (${t.points ?? 1} pkt)`),
      views[i].el);
    updateNav();
    window.scrollTo({ top: 0 });
  };

  const tick = () => {
    const left = Math.max(0, deadline - Date.now());
    const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
    timer.innerHTML = `${icon('clock', 18)} ${m}:${String(sec).padStart(2, '0')}`;
    timer.classList.toggle('low', left < 5 * 60_000);
    if (left <= 0 && !finished) endExam(true);
  };
  const interval = window.setInterval(tick, 1000);
  tick();
  show(0);

  const endExam = async (timeUp: boolean) => {
    if (finished) return;
    if (!timeUp) {
      const unanswered = views.filter((v) => !v.isReady()).length;
      const ok = await confirmDialog('Zakończyć egzamin?', unanswered ? `Bez odpowiedzi: ${unanswered} zadań. Na pewno kończysz?` : 'Oddajesz arkusz do sprawdzenia.', 'Zakończ', 'Wróć do arkusza');
      if (!ok) return;
    }
    finished = true;
    clearInterval(interval);
    deadline = Date.now();
    review(timeUp);
  };

  // Omówienie: każde zadanie z punktami, poprawną odpowiedzią i wyjaśnieniem.
  const review = async (timeUp: boolean) => {
    root.replaceChildren();
    const head = h('section', { class: 'card center' }, h('h1', null, timeUp ? 'Koniec czasu!' : 'Arkusz oddany'),
      h('p', { class: 'muted' }, 'Sprawdzam… Przy zadaniach otwartych porównaj się ze wzorem i przyznaj sobie punkty.'));
    const list = h('div', { class: 'review-list' });
    root.append(head, list);
    let pts = 0, max = 0;
    const results: CheckResult[] = [];
    for (let i = 0; i < views.length; i++) {
      const t = exam.tasks[i], v = views[i];
      const item = h('section', { class: 'card review-item' }, h('p', { class: 'eyebrow' }, `Zadanie ${i + 1}`), v.el);
      list.append(item);
      const tMax = t.points ?? 1;
      let r: CheckResult;
      if (v.isReady()) {
        if (t.type === 'open') item.scrollIntoView({ behavior: 'smooth', block: 'center' });
        r = await v.check();
      } else {
        r = { correct: false, score: 0, points: 0, maxPoints: tMax };
      }
      // Jak na egzaminie: pełne punkty za pełną odpowiedź, za częściową – zaokrąglone w dół.
      const got = r.correct ? tMax
        : r.points !== undefined && r.maxPoints ? Math.floor((r.points / r.maxPoints) * tMax) : Math.floor(r.score * tMax);
      pts += got; max += tMax;
      results.push(r);
      recordAnswer(s, t.id, r.correct);
      item.classList.add(r.correct ? 'ok' : 'bad');
      item.append(h('div', { class: 'feedback ' + (r.correct ? 'ok' : 'bad') },
        h('p', { class: 'fb-title' }, `${got} / ${tMax} pkt`),
        !r.correct ? h('p', { class: 'fb-answer' }, h('b', null, 'Poprawna odpowiedź: '), h('span', { class: 'pre' }, v.correctText())) : null,
        h('p', { class: 'fb-expl pre' }, t.explanation),
        v.afterCheck?.() ?? null));
    }
    const pct = max ? Math.round((pts / max) * 100) : 0;
    const xp = Math.round(pct / 2);
    addXp(s, xp);
    s.practiceBest[exam.id] = Math.max(s.practiceBest[exam.id] ?? 0, pct);
    s.lessonsLog.push({ date: today(), kind: 'practice', lessonId: exam.id, subject: exam.subject, correct: results.filter((r) => r.correct).length, total: results.length, xp });
    markActiveDay(s);
    markSubjectTried(s, exam.subject);
    save();
    sfx('lesson');
    head.replaceChildren(
      h('h1', null, 'Wynik egzaminu próbnego'),
      h('p', { class: 'tile-num' }, `${pts} / ${max} pkt (${pct}%)`),
      h('p', null, `+${xp} XP`),
      h('p', { class: 'muted small' }, 'Poniżej omówienie wszystkich zadań.'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => go('home') }, 'Wróć do mapy'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return () => clearInterval(interval);
});
