// 설정 화면: 일주일·한 달 학습량, 날짜별 기록, 학습 설정, 기록 옮기기
import { POINT } from './data.js';
import * as X from './store.js';

const WD = '일월화수목금토', date = k => new Date(k * 86400000), num = v => Math.max(0, Math.floor(+v || 0));
const day = k => { const l = X.S.log[k] || {}, ok = num(l.ok), no = num(l.no); return { ok, no, n: ok + no, fresh: num(l.new), rev: num(l.rev), np: (l.np || []).filter(p => POINT[p]), rp: (l.rp || []).filter(p => POINT[p]) }; };
const md = k => `${date(k).getUTCMonth() + 1}월 ${date(k).getUTCDate()}일`, label = k => `${md(k)} ${WD[date(k).getUTCDay()]}요일`, rate = d => d.n ? Math.round(d.ok / d.n * 100) : 0;
let mode = 'week', back = 0, pick = 0;   // back: 몇 주(몇 달) 전을 보고 있는지

const span = () => { // 지금 보고 있는 기간의 날짜들
  const now = X.today(); if (mode === 'week') return Array.from({ length: 7 }, (_, i) => now - back * 7 - 6 + i);
  const t = date(now), y = t.getUTCFullYear(), m = t.getUTCMonth() - back, a = Date.UTC(y, m, 1) / 86400000, b = Date.UTC(y, m + 1, 1) / 86400000; return Array.from({ length: b - a }, (_, i) => a + i);
};
export function open() { mode = 'week'; back = 0; pick = X.today(); }

function chart() {
  const l = span(), now = X.today(), max = Math.max(10, ...l.map(k => day(k).n));
  if (mode === 'week') return `<div class="week">${l.map(k => { const d = day(k); return `<button data-day="${k}" class="${k === now ? 'now' : ''}" aria-pressed="${k === pick}" aria-label="${label(k)} ${d.n}문제"><span>${d.n || ''}</span><i style="height:${d.n / max * 100}px"></i><b>${k === now ? '오늘' : WD[date(k).getUTCDay()]}</b></button>`; }).join('')}</div>`;
  return `<div class="days">${[...WD].map(w => `<em>${w}</em>`).join('')}${'<span></span>'.repeat(date(l[0]).getUTCDay())}${l.map(k => { const d = day(k), lv = !d.n ? 0 : d.n < 15 ? 1 : d.n < 35 ? 2 : 3; return `<button data-day="${k}" class="lv${lv}${k === now ? ' now' : ''}" aria-pressed="${k === pick}" aria-label="${label(k)} ${d.n}문제" ${k > now ? 'disabled' : ''}><i>${date(k).getUTCDate()}</i>${d.n ? `<b>${d.n}</b>` : ''}</button>`; }).join('')}</div>`;
}
function record() {
  const l = span(), a = l.map(day), sum = f => a.reduce((n, d) => n + f(d), 0), n = sum(d => d.n), ok = sum(d => d.ok), t = date(l[0]), d = day(pick), names = (h, p) => p.length ? `<h4>${h}</h4><p class="tags">${p.map(x => `<span>${POINT[x].n}</span>`).join('')}</p>` : '';
  return `<div class="tabs"><button data-mode="week" aria-pressed="${mode === 'week'}">일주일</button><button data-mode="month" aria-pressed="${mode === 'month'}">한 달</button></div>
    <div class="mhead"><button class="btn sm" data-move="1" aria-label="${mode === 'week' ? '이전 주' : '이전 달'}">‹</button><b>${mode === 'week' ? `${md(l[0])} ~ ${md(l[6])}` : `${t.getUTCFullYear()}년 ${t.getUTCMonth() + 1}월`}</b><button class="btn sm" data-move="-1" aria-label="${mode === 'week' ? '다음 주' : '다음 달'}" ${back ? '' : 'disabled'}>›</button></div>
    ${chart()}<dl class="sum"><div><dt>연습한 날</dt><dd>${a.filter(d => d.n).length}일</dd></div><div><dt>푼 문제</dt><dd>${n.toLocaleString()}개</dd></div><div><dt>정답률</dt><dd>${n ? Math.round(ok / n * 100) + '%' : '-'}</dd></div><div><dt>새 문법</dt><dd>${sum(d => d.fresh)}가지</dd></div></dl>
    <div class="dayv"><h3>${label(pick)}</h3>${d.n ? `<p>${d.n}문제를 풀어 ${d.ok}개 맞혔어요. 정답률 ${rate(d)}%</p>${names('새로 배운 문법', d.np)}${names('복습하고 연습한 문법', d.rp)}` : '<p>이날은 연습 기록이 없어요</p>'}</div>`;
}
const row = (n, k, o) => `<fieldset><legend>${n}</legend>${o.map(([v, t]) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${X.S.set[k] === v}">${t}</button>`).join('')}</fieldset>`;
export const html = () => `<section class="sheet settings"><header><h1>설정</h1><button class="btn" data-do="home">닫기</button></header><h2>학습량</h2>${record()}
  <h2>학습 설정</h2>${row('하루에 배울 새 문법', 'goal', [[2, '2가지'], [4, '4가지'], [6, '6가지'], [8, '8가지']])}${row('답을 고른 뒤 문장 읽어 주기', 'auto', [[true, '자동으로 듣기'], [false, '누를 때만']])}${row('읽는 속도', 'rate', [[.7, '천천히'], [.9, '보통'], [1.1, '빠르게']])}${row('효과음', 'sfx', [[true, '켜기'], [false, '끄기']])}
  <h2>기록 옮기기</h2><p>지금은 이 기기에만 저장돼요. 파일로 저장해 두면 다른 기기에서 불러올 수 있어요.</p><div class="two even"><button class="btn" data-do="out">기록 저장하기</button><label class="btn" tabindex="0">기록 불러오기<input type="file" accept="application/json,.json" hidden></label></div>
  <h2>출처</h2><p>인물은 pixiv의 VRoid 견본 모델(CC0), 동작은 Microsoft Rocketbox(MIT), 3D 표시는 three.js(MIT)를 고쳐 썼어요. 문제와 해설은 문법데뷔가 새로 썼어요. <a href="LICENSES.txt" target="_blank" rel="noopener">라이선스 보기</a></p></section>`;
// 눌린 버튼을 처리했으면 true
export function click(d) {
  if (d.mode) { mode = d.mode; back = 0; pick = X.today(); }
  else if (d.move) { back = Math.max(0, back + +d.move); const l = span().filter(k => k <= X.today()); pick = [...l].reverse().find(k => day(k).n) ?? l[l.length - 1]; }   // 그 기간에 마지막으로 연습한 날
  else if (d.day) pick = +d.day;
  else if (d.set) { X.S.set[d.set] = JSON.parse(d.v); X.save(); }
  else return false; return true;
}
