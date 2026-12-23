// 화면: 첫 만남, 홈, 연습(개념 카드와 문제), 결과, 능력치. 설정 화면의 내용은 settings.js에 있다
import { AREAS, POINTS, POINT, Q, fullText } from './data.js';
import * as X from './store.js';
import { Stage } from './stage.js';
import { LOOKS } from './wardrobe.js';
import * as Settings from './settings.js';
import { speak, hush, chime as ring, song } from './sound.js';

const $ = (s, e = document) => e.querySelector(s), layer = $('#layer'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), star = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const CAST = { f: { n: '하린', d: '춤이 특기인 연습생' }, m: { n: '도윤', d: '노래가 특기인 연습생' } };
let toastT = 0, timer = 0, music = null, busy = false, seq = [];
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };
const quiet = f => { try { f(); } catch (e) { console.warn('소리 재생 실패', e); } };      // 소리가 고장 나도 학습은 계속된다
const chime = (...a) => { if (X.S.set.sfx) ring(...a); };
const mode = m => { document.body.dataset.mode = m; $('#home').inert = m !== 'home'; Stage.view({ home: 'home', welcome: 'home', study: 'study', dance: 'dance', sheet: 'home', close: 'close' }[m]); };

// ───────── 홈 ─────────
function home() {
  clearTimeout(timer); hush(); layer.innerHTML = ''; mode('home'); Stage.idle(); Stage.face('calm'); const { S } = X, st = X.stageNow(), nx = X.STAGES[st + 1], p = X.plan(false), cont = S.ses && S.ses.day === X.today() && S.ses.q.length, fin = !cont && !p.rev.length && !p.fresh.length;
  $('#stat').innerHTML = `<b>${CAST[S.id].n}</b><span>${X.STAGES[st].n}</span><span>팬 ${S.fans.toLocaleString()}명</span><span>${X.streakNow()}일 연속</span>`;
  $('#menu').innerHTML = `<button data-do="dance">춤추기</button><button data-do="looks">무대와 의상</button><button data-do="close">얼굴 보기</button><button data-do="cast">친구 바꾸기</button><button data-do="stats">능력치</button>`;
  $('#goal').innerHTML = nx ? `<span>${nx.n}까지 팬 <b>${S.fans}</b> / ${nx.fans}</span><i><u style="width:${Math.min(100, S.fans / nx.fans * 100)}%"></u></i>` : '<span>세계가 사랑하는 스타가 됐어요</span>';
  $('#go').innerHTML = cont ? `이어서 연습<small>${S.ses.q.length}장 남았어요</small>` : fin ? '더 연습하기<small>오늘 연습을 마쳤어요</small>' : `오늘의 연습<small>${[p.fresh.length && `새 문법 ${p.fresh.length}`, p.rev.length && `복습 ${p.rev.length}`].filter(Boolean).join(', ')}</small>`; $('#go').dataset.extra = fin ? 1 : '';
}
async function dress(id, wear) { document.body.classList.add('loading'); try { await Stage.show(id, wear); X.S.id = id; X.S.wear = wear; X.save(); } catch (e) { console.error(e); toast('인물을 불러오지 못했어요. 인터넷 연결을 확인해 주세요'); } document.body.classList.remove('loading'); }
function dance() {
  if (!Stage.ready('dance')) return toast('춤을 불러오는 중이에요. 잠시 뒤에 다시 눌러 주세요'); mode('dance'); quiet(() => { music = song(); }); Stage.dance(music || { bps: 1.87 });
  layer.innerHTML = '<div class="float"><button class="btn" data-do="stop">그만 추기</button></div>';
}
function stopDance() { if (music) music.stop(); music = null; Stage.stopDance(); home(); }
const DO = {
  dance, stop: stopDance, home, looks,
  async cast() { await dress(X.S.id === 'f' ? 'm' : 'f', X.S.wear); home(); Stage.wink(); }, close() { mode('close'); Stage.wink(); layer.innerHTML = '<div class="float"><button class="btn" data-do="home">돌아가기</button></div>'; }, stats, settings() { Settings.open(); settings(); }, out,
};
// 무대와 의상 고르기. 단계가 오르면 하나씩 열린다
function looks() {
  mode('sheet'); const { S } = X;
  layer.innerHTML = `<section class="sheet looks"><header><h1>무대와 의상</h1><button class="btn" data-do="home">닫기</button></header><p>팬이 늘어 단계가 오르면 새 무대와 의상이 열려요. 지금은 ${X.STAGES[X.stageNow()].n} 단계예요.</p><div class="cards">${LOOKS.map((k, i) => { const open = X.lookOpen(k), need = X.STAGES[k.need]; return `<button class="look ${open ? '' : 'locked'}" data-look="${k.id}" aria-pressed="${S.wear === k.id}"><i style="background-image:url(models/thumbs_${S.id}.webp);background-position:${i / (LOOKS.length - 1) * 100}% 0"></i><b>${k.n}</b><small>${open ? k.d : `팬 ${need.fans.toLocaleString()}명부터`}</small></button>`; }).join('')}</div></section>`;
}
async function wearLook(id) {
  const k = LOOKS.find(x => x.id === id); if (!k) return; if (!X.lookOpen(k)) return toast(`${X.STAGES[k.need].n} 단계에 열려요. 팬이 ${(X.STAGES[k.need].fans - X.S.fans).toLocaleString()}명 더 필요해요`);
  const show = !!$('.study'); await dress(X.S.id, id); home(); Stage.wink(); if (show && Stage.ready('dance')) dance(); else quiet(() => chime([659, 880, 1047]));   // 결과 화면에서 고르면 바로 무대에 선다
}
function stats() {
  mode('sheet'); const n = POINTS.filter(p => X.S.p[p.id] && X.S.p[p.id].s >= X.MASTER).length;
  layer.innerHTML = `<section class="sheet"><header><h1>능력치</h1><button class="btn" data-do="home">닫기</button></header><p>문법을 익히면 능력치가 올라요. '연습'을 누르면 그 영역만 10문제를 풀 수 있어요. 지금까지 문법 ${POINTS.length}가지 중 ${n}가지를 익혔어요.</p><dl class="abil">${Object.entries(AREAS).map(([k, a]) => { const v = X.ability(k); return `<div><dt>${a.stat}<small>${a.n}</small></dt><dd><i><u style="width:${v}%"></u></i><b>${v}</b><button class="btn sm" data-focus="${k}">연습</button></dd></div>`; }).join('')}</dl>
    <h2>문법별 기록</h2><ul class="pts">${POINTS.map(p => { const r = X.S.p[p.id]; return `<li><span>${p.n}</span><small>${!r ? '아직 안 배움' : `${r.s >= X.MASTER ? '익힘' : '익히는 중'}, 맞힘 ${r.r}, 틀림 ${r.x}`}</small></li>`; }).join('')}</ul></section>`;
}
function settings() {
  const y = $('.settings') ? $('.settings').scrollTop : 0; mode('sheet'); layer.innerHTML = Settings.html(); $('.settings').scrollTop = y;
  layer.querySelector('input[type=file]').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const text = await f.text(), n = Object.keys(JSON.parse(text).p || {}).length; if (!confirm(`배운 문법 ${n}가지가 담긴 기록이에요. 지금 기록을 이 기록으로 바꿀까요?`)) return; X.restore(text); await dress(X.S.id, X.S.wear); home(); toast('기록을 불러왔어요'); } catch (x) { toast('문법데뷔 기록 파일이 아니에요'); } e.target.value = ''; };
}
async function out() {
  const n = new Date(), name = `문법데뷔_기록_${n.getFullYear()}-${n.getMonth() + 1}-${n.getDate()}.json`, text = JSON.stringify(X.S), touch = navigator.maxTouchPoints > 1 && /Mac|iPad|iPhone|Android/.test(navigator.userAgent), file = new File([text], name, { type: 'application/json' });
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return toast('기록을 저장했어요'); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('기록 파일을 저장했어요');
}

// ───────── 연습 ─────────
const show = (body, foot) => { $('#card').innerHTML = body; $('#card').scrollTop = 0; $('#foot').innerHTML = foot; };
function study(extra) {
  if (!X.start(extra)) return toast('오늘 할 연습을 모두 마쳤어요'); mode('study');
  layer.innerHTML = '<section class="study"><header><button class="btn" data-do="home">멈추기</button><div class="prog" role="progressbar" aria-label="오늘 연습 진행"><i></i></div><b class="left"></b></header><p class="say" hidden></p><div class="panel"><main id="card"></main><div id="foot"></div></div></section>'; next();
}
function next() {
  clearTimeout(timer); const s = X.S.ses; if (!s || !$('#card')) return; busy = false; Stage.idle(); Stage.face('calm'); $('.say').hidden = true; if (!s.q.length) return result();
  const p = Math.max(.02, 1 - s.q.length / Math.max(s.total, s.q.length)); $('.prog i').style.width = p * 100 + '%'; $('.prog').setAttribute('aria-valuenow', Math.round(p * 100)); $('.left').textContent = s.q.length + '장'; const t = s.q[0]; t.t === 'L' ? concept(t) : quiz(t);
}
function concept(t) {
  const p = POINT[t.p]; show(`<p class="kind">새 문법, ${AREAS[p.area].n}</p><h1>${p.n}</h1><p class="rule">${esc(p.rule)}</p><div class="ex no" lang="en"><small lang="ko">틀린 문장</small><p>${star(p.bad)}</p></div><div class="ex ok" lang="en"><small lang="ko">바른 문장</small><p>${star(p.good)}</p></div>`, '<button class="btn main wide" data-learn>알겠어요</button>');
}
function quiz(t) {
  if (!t.q) { t.q = X.nextQ(t.p); X.save(); } const q = Q[t.q], kind = t.t === 'R' ? '복습' : t.miss ? '같은 문법, 다른 문제' : t.t === 'X' ? '자유 연습' : '확인 문제', ask = { pick: '알맞은 것을 고르세요', blank: '빈칸에 들어갈 말을 고르세요', error: '어법상 틀린 곳을 고르세요', order: '우리말에 맞게 순서대로 누르세요' }[q.t]; seq = [];
  const body = q.t === 'order' ? `<p class="line" lang="en"></p><p class="ko">${esc(q.ko)}</p>` : `<p class="sent" lang="en">${q.t === 'error' ? q.q.replace(/\{(\d)\|([^}]*)\}/g, (_, n, w) => `<button class="mark" data-o="${n}"><i>${'①②③④⑤'[n - 1]}</i>${esc(w)}</button>`) : esc(q.q).replace('___', '<u></u>')}</p>`;
  const foot = q.t === 'order' ? `<div class="chips" lang="en">${X.shuffle(q.a.map((w, i) => [w, i])).map(([w, i]) => `<button class="chip" data-c="${i}">${esc(w)}</button>`).join('')}</div><button class="btn wide" data-undo>처음부터 다시</button>` : q.t === 'error' ? `<div class="opts five">${[1, 2, 3, 4, 5].map(n => `<button class="opt" data-o="${n}">${'①②③④⑤'[n - 1]}</button>`).join('')}</div>` : `<div class="opts" lang="en">${X.shuffle(q.opts.map((o, i) => [o, i])).map(([o, i]) => `<button class="opt" data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
  show(`<p class="kind">${kind}</p><p class="ask">${ask}</p>${body}<div class="fb" aria-live="polite"></div>`, foot);
}
function answer(ok, mine) {
  if (busy) return; busy = true; const t = X.S.ses.q[0], q = Q[t.q], r = X.answer(ok), cb = X.S.ses.combo, say = $('.say');
  layer.querySelectorAll('.opt,.mark,.chip').forEach(b => { b.setAttribute('aria-disabled', 'true'); const o = b.dataset.o; if (o === undefined) return; if (+o === q.a) b.classList.add('yes'); else if (+o === mine) b.classList.add('no'); });
  const u = $('.sent u'); if (u) { u.textContent = q.opts[q.a]; u.classList.add('on'); }
  $('.fb').innerHTML = `<div class="${ok ? 'good' : 'bad'}"><b>${ok ? '맞았어요' : '아쉬워요'}</b>${q.t === 'error' ? `<p>${'①②③④⑤'[q.a - 1]} → <b lang="en">${esc(q.fix)}</b></p>` : q.t === 'order' && !ok ? `<p lang="en">${esc(fullText(q))}</p>` : ''}<p>${esc(q.why)}</p>${q.t === 'order' ? '' : `<p class="ko">${esc(q.ko)}</p>`}</div>`;
  $('#foot').innerHTML = `${q.t === 'order' ? '' : $('#foot').innerHTML}<div class="two"><button class="btn" data-say>문장 듣기</button><button class="btn main" data-next>다음</button></div>`; $('#card').scrollTop = $('#card').scrollHeight;
  Stage.face(ok ? 'happy' : 'sad'); if (ok) { if (r.master || cb % 5 === 0) Stage.cheer(); else if (Stage.ready('dance')) Stage.bit(); Stage.wink(); }
  say.textContent = ok ? (r.master ? '이제 완전히 익혔어요!' : cb >= 3 ? `${cb}개 연속 정답!` : '좋았어요!') : '다른 문제로 다시 해 봐요'; say.hidden = false; setTimeout(() => quiet(() => chime(ok ? [784, 1047] : [330, 262], ok ? .08 : .12)), 0); if (X.S.set.auto) quiet(() => speak(fullText(q), X.S.set.rate));
}
function result() {
  const r = X.finish(), acc = r.ok + r.no ? Math.round(r.ok / (r.ok + r.no) * 100) : 100, nx = X.STAGES[X.stageNow() + 1]; $('.prog i').style.width = '100%'; $('.left').textContent = '완료';
  show(`<h1>${r.focus ? `집중 연습 끝!` : r.first ? '오늘의 연습 끝!' : '한 번 더 해냈어요!'}</h1>${r.up ? `<div class="news"><p>${r.up} 단계로 올라갔어요!</p>${r.look ? `<p>새 무대와 의상이 열렸어요: ${r.look.n}</p><button class="btn main" data-look="${r.look.id}">새 무대에 서기</button>` : ''}</div>` : ''}<dl class="sum"><div><dt>새 문법</dt><dd>${r.fresh}</dd></div><div><dt>복습</dt><dd>${r.rev}</dd></div><div><dt>정답률</dt><dd>${acc}%</dd></div><div><dt>새 팬</dt><dd>+${r.fans}</dd></div></dl>${r.missed.length ? `<p class="kind">다시 볼 문법</p><ul class="pts">${r.missed.map(p => `<li><span>${POINT[p].n}</span><small>${esc(POINT[p].rule)}</small></li>`).join('')}</ul>` : ''}<p class="ko">${nx ? `${nx.n}까지 팬 ${nx.fans - X.S.fans}명 남았어요.` : ''}</p>`, '<div class="two"><button class="btn" data-more>더 연습하기</button><button class="btn main" data-do="home">무대로 돌아가기</button></div>');
  Stage.face('happy'); Stage.cheer(); setTimeout(() => quiet(() => chime([523, 659, 784, 1047], .11)), 0);
}

// ───────── 첫 만남 ─────────
function welcome() {
  mode('welcome'); let id = 'f'; const draw = () => { layer.innerHTML = `<section class="hello"><h1>문법데뷔</h1><p>문법을 익힐 때마다 팬이 생겨요. 오디션부터 데뷔까지 함께해요.</p><div class="pick">${Object.entries(CAST).map(([k, c]) => `<button data-id="${k}" aria-pressed="${k === id}"><b>${c.n}</b><small>${c.d}</small></button>`).join('')}</div><button class="btn main wide" data-begin>${CAST[id].n}와 시작하기</button></section>`.replace('하린와', '하린과').replace('도윤와', '도윤과'); };
  draw(); layer.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) { id = b.dataset.id; draw(); await dress(id, 'practice'); X.S.id = null; Stage.wink(); } else if ('begin' in b.dataset) { layer.onclick = null; X.S.id = id; X.save(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); home(); quiet(() => chime([523, 659, 784])); } };
}

// ───────── 연결 ─────────
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return; const d = b.dataset; if (b.id === 'go') return study(!!d.extra); if (d.do) return DO[d.do](); if (d.look) return wearLook(d.look); if (d.focus) { if (X.S.ses && X.S.ses.q.length && !X.S.ses.focus && X.S.ses.day === X.today()) return toast('오늘의 연습을 먼저 마쳐 주세요'); X.focus(d.focus); return study(false); }
  if ($('.settings')) { if (Settings.click(d)) { settings(); const k = Object.keys(d)[0], same = [...layer.querySelectorAll(`[data-${k}]`)].find(x => x.dataset[k] === d[k] && x.dataset.v === d.v); if (same) same.focus({ preventScroll: true }); if (d.set === 'rate') quiet(() => speak('The stars are visible tonight.', X.S.set.rate)); if (d.set === 'sfx') quiet(() => chime([784, 1047])); } return; }
  if (!$('.study')) return; const t = X.S.ses && X.S.ses.q[0], q = t && t.q && Q[t.q];
  if ('learn' in d) { X.learned(); next(); } else if ('next' in d) { hush(); next(); } else if ('more' in d) { if (X.start(true)) next(); else toast('준비된 문법을 모두 배웠어요. 내일 복습에서 만나요'); }
  else if ('say' in d) quiet(() => speak(b.closest('.study').dataset.en || '', X.S.set.rate)); else if (busy || !q) return;
  else if (d.o !== undefined) { $('.study').dataset.en = fullText(q); answer(+d.o === q.a, +d.o); }
  else if ('undo' in d) { seq = []; $('.line').textContent = ''; layer.querySelectorAll('.chip').forEach(c => c.classList.remove('used')); }
  else if (d.c !== undefined && !b.classList.contains('used')) { b.classList.add('used'); seq.push(+d.c); $('.line').textContent = seq.map(i => q.a[i]).join(' '); if (seq.length === q.a.length) { $('.study').dataset.en = fullText(q); answer(seq.map(i => q.a[i]).join(' ') === q.a.join(' ')); } }
});
document.addEventListener('keydown', e => { if (!$('.study') || e.metaKey || e.ctrlKey || e.altKey) return; const n = +e.key; if (n >= 1 && n <= 5) { const o = layer.querySelectorAll('.opt,.chip'); if (o[n - 1]) o[n - 1].click(); } else if (e.key === 'Enter' && !e.target.closest('button')) { const b = $('[data-next],[data-learn]'); if (b) b.click(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (music) stopDance(); Stage.pause(); X.save(); } else Stage.resume(); });

X.load();
try { await Stage.init($('#stage'), () => { Stage.wink(); }); await Stage.show(X.S.id || 'f', X.S.wear); document.body.classList.remove('loading'); X.S.id ? home() : welcome(); }
catch (e) { console.error(e); $('#wait p').textContent = '무대를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'; }
window.GD = { X, Stage, Q };   // 점검용
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
