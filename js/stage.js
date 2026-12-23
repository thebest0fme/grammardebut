// 3D 무대와 인물. 화면 코드는 Stage 의 함수만 쓴다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dress, swap, springs } from './toon.js';
import { costume } from './costume.js';
import { place } from './sets.js';
import { RECT } from './wardrobe.js';

const V = (...a) => new THREE.Vector3(...a), lerp = (a, b, k) => a + (b - a) * k, Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
let renderer, scene, cam, cv, raf = 0, last = 0, idol = null, now = null, key, rim, fill, view = 'home', drag = null, yaw = 0, yawTo = 0, beat = null, clips = {};
const AX = V(0, 0, 1), FACES = { calm: { fun: .3 }, happy: { fun: .6, aa: .4 }, sad: { sorrow: .5 } };
let face = 'calm', faceNow = {}, blinkAt = 2, winkT = -9;
const VIEWS = { home: { y: .95, d: 4.7, look: .97, fov: 27 }, study: { y: 1.46, d: 1.9, look: 1.42, fov: 27 }, dance: { y: 1.05, d: 5.1, look: .94, fov: 27 }, close: { y: 1.55, d: 1.35, look: 1.53, fov: 27 } }, camNow = { ...VIEWS.home };

const tl = new THREE.TextureLoader(), tex = async f => { const t = await tl.loadAsync('models/' + f + '.webp'); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const texes = async (pre, l) => Object.fromEntries(await Promise.all(l.map(async p => [p, await tex(pre + p)])));
const FIXED = ['face', 'iris', 'shine', 'white', 'line', 'lash', 'brow', 'mouth', 'hair', 'hairback'], SCALE = { f: 1.06, m: .96 }, cache = {};
// 의상 한 벌은 그림 한 장이다. 부위마다 제자리만 잘라 쓴다
async function clothes(id, wear) { const all = await tex(`${id}_${wear}`), out = {}; for (const p of ['top', 'body', 'low', 'shoes', 'tie']) { const [x, y, w, h] = RECT[p][id] || RECT[p], t = out[p] = all.clone(); t.offset.set(x, y); t.repeat.set(w, h); t.needsUpdate = true; } return out; }
async function loadIdol(id, wear) {
  if (!cache[id]) cache[id] = (async () => {
    const [g, fixed, first] = await Promise.all([new GLTFLoader().loadAsync(`models/${id}.glb`), texes(id + '_', FIXED), clothes(id, wear)]), root = g.scene, bones = {}; root.traverse(o => { if (o.isBone) { bones[o.name] = o; o.userData.rest = o.position.clone(); } });
    const parts = dress(root, id, { ...fixed, ...first }), morphs = Object.values(parts).filter(m => m.morphTargetDictionary); root.scale.setScalar(SCALE[id]); root.updateMatrixWorld(true);
    return { id, root, bones, parts, morphs, hips: bones.Hips.position.clone(), wear, tex: first, costume: costume(id, bones, parts, root), sway: springs(root, bones.Head) };
  })().catch(e => { delete cache[id]; throw e; });
  const c = await cache[id]; if (c.wear !== wear) { const next = await clothes(id, wear), old = c.tex; swap(c.parts, next); c.tex = next; c.wear = wear; Object.values(old).forEach(t => t.dispose()); } c.costume.set(wear); return c;   // 벗은 옷은 메모리에서 내린다
}
// ───────── 동작 재생: 두 동작 사이를 부드럽게 잇는다 ─────────
const anim = { name: 'idle', t: 0, from: null, k: 1, once: false, then: null };
function pose(name, t, out) {
  const c = clips[name], len = (c.n - 1) / c.fps, x = Math.min(t, len) * c.fps, a = Math.floor(x), b = Math.min(c.n - 1, a + 1), f = x - a, n = c.bones.length;
  for (let i = 0; i < n; i++) { const o = (a * n + i) * 4, p = (b * n + i) * 4; Q1.set(c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]).normalize(); Q2.set(c.q[p], c.q[p + 1], c.q[p + 2], c.q[p + 3]).normalize(); (out.q[c.bones[i]] = out.q[c.bones[i]] || new THREE.Quaternion()).slerpQuaternions(Q1, Q2, f); }
  for (let i = 0; i < 3; i++) out.p.setComponent(i, lerp(c.p[a * 3 + i], c.p[b * 3 + i], f) / 1e4); return len;
}
const cur = { q: {}, p: V() }, old = { q: {}, p: V() };
function play(name, { once = false, then = null, at = 0 } = {}) { if (!clips[name]) return; for (const b in cur.q) (old.q[b] = old.q[b] || new THREE.Quaternion()).copy(cur.q[b]); old.p.copy(cur.p); Object.assign(anim, { name, t: at, k: Object.keys(old.q).length ? 0 : 1, once, then }); }
function step(dt) {
  anim.t += dt; anim.k = Math.min(1, anim.k + dt / .45); const len = pose(anim.name, anim.t, cur), k = anim.k * anim.k * (3 - 2 * anim.k);
  if (k < 1) { for (const b in cur.q) if (old.q[b]) cur.q[b].slerpQuaternions(old.q[b], cur.q[b].clone(), k); cur.p.lerpVectors(old.p, cur.p.clone(), k); }
  for (const b in cur.q) if (idol.bones[b]) idol.bones[b].quaternion.copy(cur.q[b]); for (const [L, s] of [['Left', -1], ['Right', 1]]) { Q1.setFromAxisAngle(AX, s * .12); idol.bones[L + 'Shoulder'].quaternion.multiply(Q1); idol.bones[L + 'Arm'].quaternion.premultiply(Q1.invert()).premultiply(Q2.setFromAxisAngle(AX, -s * (anim.name === 'idle' ? .11 * anim.k : .03))); }   // 어깨가 부풀지 않게 쇄골을 조금 내린다
  idol.bones.Hips.position.set(idol.hips.x + cur.p.x * .8, idol.hips.y + cur.p.y, idol.hips.z + cur.p.z * .8);
  if (anim.t > len - .5) { const t = anim.then; if (anim.once) { play('idle'); if (t) t(); } else play(anim.name); }
}
function faces(t, dt) {
  const to = { ...FACES[face] }; if (beat && anim.name === 'dance') to.aa = Math.max(0, Math.sin(t * 7.4)) * .75;
  if (t > blinkAt) { const k = (t - blinkAt) / .16; if (k > 1) blinkAt = t + 1.6 + Math.random() * 3.4; else to.blinkL = to.blinkR = Math.sin(k * Math.PI); }
  const w = (t - winkT) / .7; if (w > 0 && w < 1) to.blinkL = Math.min(1, Math.sin(w * Math.PI) * 1.8);
  for (const m of ['fun', 'joy', 'sorrow', 'wow', 'aa', 'blinkL', 'blinkR']) { faceNow[m] = lerp(faceNow[m] || 0, to[m] || 0, /blink/.test(m) ? 1 : Math.min(1, dt * 8)); for (const o of idol.morphs) { const i = o.morphTargetDictionary[m]; if (i !== undefined) o.morphTargetInfluences[i] = faceNow[m]; } }
}

function setPlace(id) { now = place(scene, id); scene.background = new THREE.Color(now.bg); scene.fog = new THREE.Fog(scene.background, 7, now.far); fill.intensity = now.fill; fill.color.set('#ffffff'); fill.groundColor.set(now.ground); key.intensity = now.key; key.color.set(now.keyC); rim.intensity = now.rim; rim.color.set(now.rimC); }
// ───────── 그리기 ─────────
function size() { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; }
function frame(ms) {
  raf = requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t; if (!idol) return; step(dt); faces(t, dt); for (const f of now.up) f(t, beat);
  yaw = lerp(yaw, yawTo, Math.min(1, dt * 9)); if (!drag && view !== 'home') yawTo *= 1 - Math.min(1, dt * 1.5); idol.root.rotation.y = yaw; idol.root.updateMatrixWorld(true); idol.sway(dt); idol.costume.update(dt, t);
  const v = VIEWS[view], k = Math.min(1, dt * 4), tall = cam.aspect < .62 ? .62 / cam.aspect : 1; for (const x of ['y', 'look', 'fov']) camNow[x] = lerp(camNow[x], v[x], k); const act = view === 'study' && anim.name !== 'idle'; camNow.d = lerp(camNow.d, v.d * (view === 'study' ? (act ? 1.65 : 1) : Math.min(1.5, tall)), k);
  const sway = view === 'dance' ? Math.sin(t * .35) * .5 : Math.sin(t * .22) * .06, follow = idol.bones.Hips.position, fx = follow.x * (view === 'study' ? 1 : .6); cam.fov = camNow.fov; cam.position.set(Math.sin(sway) * camNow.d + fx, camNow.y, Math.cos(sway) * camNow.d); cam.lookAt(fx, camNow.look - (view === 'home' ? .12 : 0), 0); cam.updateProjectionMatrix(); renderer.render(scene, cam);
}
export const Stage = {
  async init(canvas, onTap) {
    cv = canvas; renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(27, 1, .1, 40); fill = new THREE.HemisphereLight(); scene.add(fill); key = new THREE.DirectionalLight(); key.position.set(1.3, 3.6, 3.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.3, bottom: -.6, near: .5, far: 10 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.target.position.set(0, .8, 0); scene.add(key, key.target); rim = new THREE.DirectionalLight(); rim.position.set(-2.4, 2.6, -2.4); scene.add(rim);
    clips.idle = await (await fetch('models/idle.json')).json(); for (const k of ['dance', 'cheer']) fetch('models/' + k + '.json').then(r => r.json()).then(c => { clips[k] = c; });
    let x0 = 0, moved = 0; cv.addEventListener('pointerdown', e => { drag = e.clientX; x0 = yawTo; moved = 0; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (drag === null) return; moved = Math.max(moved, Math.abs(e.clientX - drag)); yawTo = x0 + (e.clientX - drag) * .009; }); const up = e => { if (drag !== null && moved < 6 && e.type === 'pointerup' && onTap) onTap(); drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    new ResizeObserver(size).observe(cv); size();
  },
  async show(id, wear) { const c = await loadIdol(id, wear); if (idol && idol !== c) scene.remove(idol.root); idol = c; scene.add(c.root); setPlace(wear); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
  view(v) { view = v; if (v !== 'home') yawTo = Math.atan2(Math.sin(yawTo), Math.cos(yawTo)); }, face(f) { face = f; }, wink() { winkT = performance.now() / 1000; },
  dance(b) { beat = b; face = 'happy'; play('dance'); }, stopDance() { beat = null; face = 'calm'; play('idle'); }, get dancing() { return anim.name === 'dance'; }, ready: k => !!clips[k],
  cheer() { play('cheer', { once: true, at: .6 }); }, bit() { play('dance', { once: false, at: Math.random() * 14 }); }, idle() { if (anim.name !== 'idle') play('idle'); },
  pause() { cancelAnimationFrame(raf); raf = 0; }, resume() { if (!raf && idol) { last = 0; raf = requestAnimationFrame(frame); } },
  _debug: () => ({ anim: anim.name, t: anim.t, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, view, face, faceNow }),
};
