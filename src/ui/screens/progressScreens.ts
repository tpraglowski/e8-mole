// =============================================================
// Ekrany postępu: statystyki (wykresy SVG), odznaki, karty, liga.
// =============================================================

import { sectionsFor, topicName } from '../../content';
import { BADGES, leagueTable, TIERS } from '../../state/progress';
import { lastWeekStart, topicMastery, weeklyReport } from '../../state/reports';
import { save, state } from '../../state/store';
import { h, SUBJECT_NAMES, today } from '../../util';
import { register, screenTitle } from '../app';
import { avatarSVG } from '../avatar';
import { icon } from '../icons';
import { weeklyReportView } from './home';
import { collectibleCard } from './summary';

// ---------- statystyki ----------

/** Wykres liniowy w czystym SVG. values: wartości dla kolejnych dni. */
function lineChart(values: (number | null)[], labels: string[], opts: { max?: number; suffix?: string; color: string; title: string }): HTMLElement {
  const W = 320, H = 140, P = 28;
  const max = opts.max ?? Math.max(10, ...values.map((v) => v ?? 0));
  const x = (i: number) => P + (i * (W - P - 8)) / Math.max(1, values.length - 1);
  const y = (v: number) => H - P - (v / max) * (H - P - 10);
  let d = '';
  values.forEach((v, i) => { if (v !== null) d += `${d ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; });
  const dots = values.map((v, i) => (v === null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${opts.color}"><title>${labels[i]}: ${v}${opts.suffix ?? ''}</title></circle>`)).join('');
  const grid = [0, 0.5, 1].map((k) => `<line x1="${P}" x2="${W - 8}" y1="${y(max * k)}" y2="${y(max * k)}" class="grid"/><text x="${P - 4}" y="${y(max * k) + 4}" text-anchor="end" class="axis">${Math.round(max * k)}</text>`).join('');
  const xl = labels.map((l, i) => (i % 2 === 0 || labels.length < 8 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="axis">${l}</text>` : '')).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${opts.title}">${grid}<path d="${d}" fill="none" stroke="${opts.color}" stroke-width="2.5" stroke-linejoin="round"/>${dots}${xl}</svg>`;
  return h('figure', { class: 'chart-fig' }, h('figcaption', null, opts.title), h('div', { html: svg }));
}

register('stats', (root) => {
  const s = state();
  const days: string[] = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(today(d)); }
  const labels = days.map((d) => d.slice(8) + '.' + d.slice(5, 7));
  const xp = days.map((d) => s.xpLog[d] ?? 0);
  const acc = days.map((d) => (s.accLog[d]?.t ? Math.round((s.accLog[d].c / s.accLog[d].t) * 100) : null));

  const tm = topicMastery(s);
  const topicBlock = h('div', { class: 'topic-map' });
  for (const subj of ['polish', 'math', 'english'] as const) {
    const list = tm.filter((t) => t.subject === subj).sort((a, b) => a.value - b.value);
    topicBlock.append(h('div', { class: `topic-col subj-${subj}` },
      h('h3', null, SUBJECT_NAMES[subj]),
      list.length ? h('ul', null, ...list.map((t) => {
        const lvl = t.value >= 0.7 ? 'strong' : t.value >= 0.4 ? 'mid' : 'weak';
        return h('li', { class: `topic ${lvl}` },
          h('span', null, topicName(t.topic)),
          h('span', { class: 'topic-val' }, `${Math.round(t.value * 100)}% ${lvl === 'strong' ? 'mocny' : lvl === 'mid' ? 'średni' : 'słaby'}`));
      })) : h('p', { class: 'muted small' }, 'Brak danych')));
  }

  const totalC = s.lessonsLog.reduce((n, l) => n + l.correct, 0);
  const totalT = s.lessonsLog.reduce((n, l) => n + l.total, 0);
  let reportOpen = false;
  const reportBox = h('div');
  root.append(screenTitle('Statystyki'),
    h('section', { class: 'card' },
      h('div', { class: 'stat-tiles' },
        h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, String(s.xp)), h('span', { class: 'muted small' }, 'XP razem')),
        h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, totalT ? `${Math.round((totalC / totalT) * 100)}%` : '–'), h('span', { class: 'muted small' }, 'Skuteczność')),
        h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, String(s.lessonsLog.length)), h('span', { class: 'muted small' }, 'Lekcje')),
        h('div', { class: 'tile-stat' }, h('span', { class: 'tile-num' }, String(s.streak.best)), h('span', { class: 'muted small' }, 'Najdłuższa seria'))),
      lineChart(xp, labels, { color: 'var(--accent)', title: 'XP w ostatnich 14 dniach' }),
      lineChart(acc, labels, { max: 100, suffix: '%', color: 'var(--english)', title: 'Skuteczność (%) w ostatnich 14 dniach' })),
    h('section', { class: 'card' }, h('h2', null, 'Mapa tematów'), h('p', { class: 'muted small' }, 'Od najsłabszych do najmocniejszych.'), topicBlock),
    h('section', { class: 'card' },
      h('button', { type: 'button', class: 'btn soft', onclick: () => {
        reportOpen = !reportOpen;
        reportBox.replaceChildren(reportOpen ? weeklyReportView(weeklyReport(s, lastWeekStart())) : '');
      } }, 'Pokaż raport poprzedniego tygodnia'),
      reportBox));
});

// ---------- odznaki ----------

register('badges', (root) => {
  const s = state();
  root.append(screenTitle('Odznaki'), h('section', { class: 'card' },
    h('div', { class: 'badge-shelf' }, ...BADGES.map((b) => {
      const got = s.badges[b.id];
      return h('div', { class: 'badge' + (got ? ' got' : ' locked') },
        h('div', { class: 'badge-icon', html: icon(got ? b.icon : 'lock', 34) }),
        h('p', { class: 'badge-name' }, b.name),
        h('p', { class: 'muted small' }, got ? `Zdobyta ${got}` : b.desc));
    }))));
});

// ---------- karty ----------

register('cards', (root) => {
  const s = state();
  const grid = h('div', { class: 'card-gallery' });
  for (const [g, sem] of [[7, 1], [7, 2], [8, 1], [8, 2]] as const) {
    for (const sec of sectionsFor(g, sem)) grid.append(collectibleCard(sec, s.cards.includes(sec.id)));
  }
  root.append(screenTitle('Karty'), h('section', { class: 'card' },
    h('p', { class: 'muted' }, 'Każda ukończona sekcja odkrywa jedną kartę.'),
    grid.childElementCount ? grid : h('p', null, 'Brak kart.')));
});

// ---------- liga ----------

register('league', (root) => {
  const s = state();
  const table = leagueTable(s);
  save();
  const res = s.league.lastResult;
  root.append(screenTitle('Liga tygodniowa'), h('section', { class: 'card' },
    h('div', { class: 'league-head' },
      h('span', { class: `tier tier-${s.league.tier}`, html: `${icon('trophy', 28)}<span>Liga: ${TIERS[s.league.tier]}</span>` }),
      h('span', { class: 'muted small' }, `XP w tym tygodniu: ${s.league.weeklyXp}`)),
    res ? h('p', { class: 'small' }, `Poprzedni tydzień: miejsce ${res.rank}` + (res.change === 1 ? ' – awans!' : res.change === -1 ? ' – spadek.' : '.')) : null,
    h('p', { class: 'muted small' }, 'Najlepsza trójka awansuje w niedzielę o północy, ostatnia trójka spada. Rywale są wymyśleni i grają na tym urządzeniu.'),
    h('ol', { class: 'league-table' }, ...table.map((r, i) => h('li', { class: (r.me ? 'me ' : '') + (i < 3 ? 'up' : i >= table.length - 3 ? 'down' : '') },
      h('span', { class: 'rank' }, String(i + 1)),
      r.me ? h('span', { html: avatarSVG(s.avatar, 28) }) : h('span', { class: 'rival-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'rname' }, r.name + (r.me ? ' (Ty)' : '')),
      h('span', { class: 'rxp' }, `${r.xp} XP`))))));
});
