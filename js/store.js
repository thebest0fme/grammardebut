// 저장, 간격 반복, 오늘의 연습 구성. 단어숲과 달리 문제가 아니라 '문법 항목'을 기억한다
import { POINTS, POINT, QS, Q, AREAS } from './data.js';
import { LOOKS } from './wardrobe.js';
export const DEMO = typeof location !== 'undefined' && /[?&]demo/.test(location.search);   // 주소 끝에 ?demo를 붙이면 모든 무대를 미리 볼 수 있다. 실제 기록과 따로 저장한다
const KEY = DEMO ? 'grammardebut-demo' : 'grammardebut-v1';                 // 단어숲(wordforest-*)과 같은 주소에 올려도 섞이지 않는다
export const INTERVAL = [0, 1, 3, 7, 16, 35], MASTER = 3, GOAL = 4;   // 하루에 새 문법 4가지, 문법마다 문제 2개
export const STAGES = [{ n: '오디션', fans: 0 }, { n: '연습생', fans: 60 }, { n: '데뷔', fans: 200 }, { n: '음악 프로그램 입성', fans: 500 }, { n: '음악 프로그램 1위', fans: 1000 }, { n: '국내 톱 가수', fans: 1800 }, { n: '세계 진출', fans: 2800 }, { n: '세계적 흥행', fans: 4000 }];
const fresh = () => ({ v: 1, id: null, wear: 'practice', fans: 0, p: {}, used: {}, last: {}, log: {}, streak: { n: 0, last: -9 }, set: { goal: GOAL, auto: false, rate: .9, sfx: true }, ses: null });
export let S = fresh();
export const today = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000 - 4 * 3600000) / 86400000);
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('저장하지 못했어요', e); } }
// 다른 기기에서 저장한 기록을 불러온다. 문법데뷔의 기록이 아니면 오류를 낸다
export function restore(text) { const o = JSON.parse(text); if (!o || o.v !== 1 || !['f', 'm'].includes(o.id) || typeof o.p !== 'object' || typeof o.fans !== 'number' || !Object.keys(o.p).every(k => POINT[k])) throw new Error('기록 형식이 달라요'); localStorage.setItem(KEY, JSON.stringify(o)); load(); }
export function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) S = { ...fresh(), ...o, set: { ...fresh().set, ...o.set }, streak: { ...fresh().streak, ...o.streak } }; } catch (e) { S = fresh(); }
  const l = S.log[today()]; if (l && l.new && !l.np) l.np = Object.keys(S.p).filter(k => POINT[k] && S.p[k].d === today() + 1 && S.p[k].s <= 1).slice(0, l.new);   // 문법 이름을 적기 전에 배운 것도 오늘 기록에 보여 준다
  if (DEMO && !S.id) { S.id = 'f'; S.fans = 5000; } if (!LOOKS.some(k => k.id === S.wear && lookOpen(k))) S.wear = 'practice';
  if (S.ses) { S.ses.q = S.ses.q.filter(t => POINT[t.p] && (!t.q || Q[t.q])); if (!S.ses.q.length) S.ses = null; }
}
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const logToday = () => S.log[today()] = S.log[today()] || { new: 0, rev: 0, ok: 0, no: 0, done: 0 };
export const streakNow = () => S.streak.last >= today() - 1 ? S.streak.n : 0;
export const stageNow = () => STAGES.reduce((a, s, i) => S.fans >= s.fans ? i : a, 0);
export const lookOpen = k => stageNow() >= k.need;
export const due = () => POINTS.filter(p => S.p[p.id] && S.p[p.id].d <= today()).map(p => p.id);
// 능력치 0~100: 그 영역의 문법을 얼마나 익혔는지
export const ability = area => { const l = POINTS.filter(p => p.area === area); return Math.round(l.reduce((n, p) => n + Math.min(MASTER, S.p[p.id] ? S.p[p.id].s : 0), 0) / (l.length * MASTER) * 100); };

// 같은 문법에서 가장 덜 본 문제를 고른다. 바로 전에 푼 문제는 피한다
export function nextQ(p) { const l = QS.filter(q => q.p === p), k = l.filter(q => q.id !== S.last[p]); return shuffle((k.length ? k : l).slice()).sort((a, b) => (S.used[a.id] || 0) - (S.used[b.id] || 0))[0].id; }
export function plan(extra) { const l = logToday(), n = extra ? 2 : Math.max(0, S.set.goal - l.new); return { rev: due(), fresh: POINTS.filter(p => !S.p[p.id]).slice(0, n).map(p => p.id) }; }
export function start(extra) {
  if (S.ses && S.ses.day === today() && S.ses.q.length) return S.ses;
  const { rev, fresh: f } = plan(extra); let q = [...rev.map(p => ({ t: 'R', p })), ...shuffle(rev.slice()).slice(0, 10).map(p => ({ t: 'X', p }))];
  if (!q.length && !f.length && extra) q = shuffle(POINTS.filter(p => S.p[p.id]).map(p => p.id)).slice(0, 10).map(p => ({ t: 'X', p }));   // 다 배웠으면 자유 연습
  for (let i = 0; i < f.length; i += 2) { const part = f.slice(i, i + 2); part.forEach(p => q.push({ t: 'L', p })); for (let k = 0; k < 2; k++) shuffle(part.slice()).forEach(p => q.push({ t: 'Q', p })); }   // 개념 2장 → 문제 4개
  S.ses = q.length ? { day: today(), q, total: q.length, ok: 0, no: 0, fans: 0, combo: 0, missed: [], fresh: f.length, rev: rev.length } : null; save(); return S.ses;
}
// 능력치 하나를 골라 집중 연습: 그 영역에서 배운 문법 위주로 10문제, 약한 문법이 먼저
export function focus(area) {
  const l = POINTS.filter(p => p.area === area), known = l.filter(p => S.p[p.id]), use = [...known, ...l.filter(p => !S.p[p.id]).slice(0, Math.max(0, 3 - known.length))].sort((a, b) => (S.p[a.id] ? S.p[a.id].s : 0) - (S.p[b.id] ? S.p[b.id].s : 0)), q = Array.from({ length: 10 }, (_, i) => ({ t: 'X', p: use[i % use.length].id }));
  S.ses = { day: today(), q, total: q.length, ok: 0, no: 0, fans: 0, combo: 0, missed: [], fresh: 0, rev: 0, focus: area }; save(); return S.ses;
}
const gain = n => { S.fans += n; if (S.ses) S.ses.fans += n; };
export function learned() { S.ses.q.shift(); gain(1); save(); }
const note = (l, k, p) => { l[k] = l[k] || []; if (!l[k].includes(p)) l[k].push(p); };   // np, rp: 그날 새로 배운 문법과 복습하고 연습한 문법
export function answer(right) {
  const s = S.ses, t = s.q.shift(), l = logToday(), d = today(), out = {}; let r = S.p[t.p]; S.used[t.q] = (S.used[t.q] || 0) + 1; S.last[t.p] = t.q;
  if (right) { s.ok++; l.ok++; s.combo++; gain(t.miss ? 2 : 5); } else { s.no++; l.no++; s.combo = 0; if (!s.missed.includes(t.p)) s.missed.push(t.p); }
  if (t.t === 'Q' && right && !r) { S.p[t.p] = { s: t.miss ? 0 : 1, d: d + 1, r: 1, x: t.miss || 0 }; l.new++; note(l, 'np', t.p); }
  else if (t.t === 'R') { l.rev++; if (right) { r.r++; r.s = Math.min(INTERVAL.length - 1, r.s + 1); r.d = d + Math.max(1, INTERVAL[r.s]); if (r.s === MASTER) out.master = 1; } else { r.x++; r.s = Math.max(0, r.s - 2); r.d = d + 1; } }
  if (!(l.np || []).includes(t.p) && S.p[t.p]) note(l, 'rp', t.p);
  if (!right) { const i = s.q.findIndex(x => x.t === 'L'); s.q.splice(i < 0 ? s.q.length : i, 0, { t: t.t === 'R' ? 'P' : t.t, p: t.p, miss: (t.miss || 0) + 1 }); }   // 같은 문법의 다른 문제로 끝나기 전에 다시
  save(); return out;
}
export function finish() {
  const s = S.ses, l = logToday(), d = today(), first = !l.done && !s.focus, before = STAGES.reduce((a, x, i) => S.fans - s.fans >= x.fans ? i : a, 0); if (!s.focus) l.done++; gain(first ? 20 : 5);
  if (first) { S.streak.n = S.streak.last === d - 1 ? S.streak.n + 1 : 1; S.streak.last = d; } const now = stageNow(), sum = { ...s, first, up: now > before ? STAGES[now].n : null, look: LOOKS.filter(k => k.need > before && k.need <= now).pop() || null }; S.ses = null; save(); return sum;
}
export const reset = () => { S = fresh(); save(); };
export { AREAS };
