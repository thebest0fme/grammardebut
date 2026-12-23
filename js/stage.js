// 3D 무대와 인물. 화면 코드는 Stage 의 함수만 쓴다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dress, swap, springs, jewels } from './toon.js';

const V = (...a) => new THREE.Vector3(...a), lerp = (a, b, k) => a + (b - a) * k, Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
let renderer, scene, cam, cv, raf = 0, last = 0, idol = null, sets = {}, key, rim, fill, spots = [], view = 'home', drag = null, yaw = 0, yawTo = 0, lookK = 1, beat = null, clips = {}, sticks;
const AX = V(0, 0, 1), FACES = { calm: { fun: .3 }, happy: { fun: .6, aa: .4 }, sad: { sorrow: .5 } };
let face = 'calm', faceNow = {}, blinkAt = 2, winkT = -9;
const VIEWS = { home: { y: .95, d: 4.7, look: .97, fov: 27 }, study: { y: 1.46, d: 1.9, look: 1.42, fov: 27 }, dance: { y: 1.05, d: 5.1, look: .94, fov: 27 }, close: { y: 1.55, d: 1.35, look: 1.53, fov: 27 } }, camNow = { ...VIEWS.home };

const tl = new THREE.TextureLoader(), tex = async f => { const t = await tl.loadAsync('models/' + f + '.webp'); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const texes = async (pre, l) => Object.fromEntries(await Promise.all(l.map(async p => [p, await tex(pre + p)])));
const FIXED = ['face', 'iris', 'shine', 'white', 'line', 'lash', 'brow', 'mouth', 'hair', 'hairback'], CLOTHES = ['top', 'low', 'body', 'shoes', 'tie'], SCALE = { f: 1.06, m: .96 }, cache = {};
async function loadIdol(id, wear) {
  if (!cache[id]) cache[id] = (async () => {
    const [g, fixed, first] = await Promise.all([new GLTFLoader().loadAsync(`models/${id}.glb`), texes(id + '_', FIXED), texes(`${id}_${wear}_`, CLOTHES)]), root = g.scene, bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
    const parts = dress(root, id, { ...fixed, ...first }), morphs = Object.values(parts).filter(m => m.morphTargetDictionary); root.scale.setScalar(SCALE[id]);
    return { id, root, bones, parts, morphs, hips: bones.Hips.position.clone(), wears: { [wear]: first }, jewels: jewels(id, bones), sway: springs(root, bones.Head) };
  })().catch(e => { delete cache[id]; throw e; });
  const c = await cache[id]; c.wears[wear] = c.wears[wear] || await texes(`${id}_${wear}_`, CLOTHES); swap(c.parts, c.wears[wear]); c.jewels.forEach(j => { j.visible = wear === 'stage'; }); return c;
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

// ───────── 배경: 연습실과 무대 ─────────
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o }), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
function practiceRoom() {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { let y = -((i * 173) % 200); while (y < 512) { const h = 170 + (i * 67 + y) % 90, k = ((i * 37 + y * 13) % 17) / 17; x.fillStyle = `hsl(${26 + k * 5},${34 + k * 8}%,${54 + k * 8}%)`; x.fillRect(i * 64, y, 63, h - 1); y += h; } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
  g.add(box(14, 4.2, .1, mat('#e9e2da'), 0, 2.1, -3)); const mir = mat('#a9bdc9', { roughness: .16, metalness: .55, emissive: '#5d7482', emissiveIntensity: .35 }); for (let i = -3; i <= 3; i++) g.add(box(1.62, 2.5, .04, mir, i * 1.66, 1.5, -2.92));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 11.4, 12), mat('#c79a68', { roughness: .45 })); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.02, -2.72); g.add(bar); g.add(box(14, .16, .06, mat('#fffaf2'), 0, .08, -2.9));
  for (const s of [-1, 1]) { g.add(box(.46, .8, .4, mat('#26242b', { roughness: .6 }), s * 2.55, .4, -2.4)); for (const [y, r] of [[.3, .15], [.6, .08]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat('#56525f', { roughness: .4 })); d.position.set(s * 2.55, y, -2.195); g.add(d); } } return g;
}
function concert() {
  const g = new THREE.Group(), floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), mat('#23202e', { roughness: .28, metalness: .5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, .025, 8, 96), new THREE.MeshBasicMaterial({ color: '#ff9fb0' })); ring.rotation.x = Math.PI / 2; ring.position.y = .02; g.add(ring);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; g.led = { c, x: c.getContext('2d'), t: new THREE.CanvasTexture(c) }; g.led.t.colorSpace = THREE.SRGBColorSpace; const w = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.3), new THREE.MeshBasicMaterial({ map: g.led.t, toneMapped: false })); w.position.set(0, 1.75, -2.9); g.add(w);
  const fc = document.createElement('canvas'); fc.width = 4; fc.height = 128; const fx = fc.getContext('2d'), fg = fx.createLinearGradient(0, 0, 0, 128); fg.addColorStop(0, '#fff'); fg.addColorStop(.45, '#555'); fg.addColorStop(.85, '#000'); fx.fillStyle = fg; fx.fillRect(0, 0, 4, 128); const fade = new THREE.CanvasTexture(fc);
  g.beams = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.62, 5.4, 28, 1, true), new THREE.MeshBasicMaterial({ color: ['#ff8fa3', '#ffd9a0', '#9fe8dc'][i % 3], transparent: true, opacity: .16, alphaMap: fade, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), p = new THREE.Group(); m.position.y = -2.7; p.add(m); p.position.set((i - 2.5) * 1.35, 4.6, -2.5); g.add(p); g.beams.push(p); }
  const n = 340, geo = new THREE.CapsuleGeometry(.022, .15, 2, 6); sticks = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), n); sticks.data = Array.from({ length: n }, (_, i) => { const a = (i * .618 % 1) * Math.PI * 1.5 - Math.PI * .75 + Math.PI, r = 4.7 + (i * .7548 % 1) * 3.4; if (i >= 250) return { x: (i * .618 % 1) * 5.2 - 2.6, z: 2.3 + (i * .7548 % 1) * .5, y: .1 + (i * .37 % 1) * .13, p: i * 1.7, s: .7 }; return { x: Math.sin(a) * r, z: Math.cos(a) * r, y: .25 + (r - 4.7) * .16 + (i * .37 % 1) * .3, p: i * 1.7 }; }); sticks.data.forEach((_, i) => sticks.setColorAt(i, new THREE.Color(i % 7 ? '#ff9db0' : '#fff2c9'))); g.add(sticks); return g;
}
function drawLed(t) {
  const { c, x, t: tx } = sets.stage.led, W = c.width, H = c.height, pulse = beat ? Math.pow(1 - (t * beat.bps % 1), 2) : .25; x.fillStyle = '#17121d'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 48; i++) { const h = 40 + (Math.sin(t * (beat ? 5 : 1) + i * .7) * .5 + .5) * (beat ? 210 : 70) + pulse * 60; x.fillStyle = i % 3 ? '#ff8095' : '#ffd6a1'; x.globalAlpha = .28; x.fillRect(i * W / 48 + 3, H - h, W / 48 - 6, h); }
  x.globalAlpha = 1; x.fillStyle = '#fff4ee'; x.font = `800 ${112 + pulse * 10}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('문법', W * .31, H * .38); x.fillText('데뷔', W * .69, H * .38); tx.needsUpdate = true;
}
const M4 = new THREE.Matrix4(), E = new THREE.Euler(), P = V(), ONE = V(1, 1, 1), SMALL = V(.7, .7, .7); let ledT = 0;
function moveSet(t) {
  if (!sets.stage.visible) return; sets.stage.beams.forEach((b, i) => { b.rotation.z = Math.sin(t * (beat ? 1.7 : .4) + i * 1.1) * .38; b.rotation.x = -.18 + Math.cos(t * .8 + i) * .1; });
  const sp = beat ? beat.bps * Math.PI : 1.6; sticks.data.forEach((d, i) => { Q1.setFromEuler(E.set(0, 0, Math.sin(t * sp + d.p * .15) * .45)); P.set(d.x, d.y + Math.abs(Math.sin(t * sp * .5 + d.p)) * (beat ? .12 : .02), d.z); sticks.setMatrixAt(i, M4.compose(P, Q1, d.s ? SMALL : ONE)); }); sticks.instanceMatrix.needsUpdate = true;
  if (t - ledT > .05) { ledT = t; drawLed(t); }
}
function setPlace(p) {
  const st = p === 'stage'; sets.stage.visible = st; sets.practice.visible = !st; scene.background = new THREE.Color(st ? '#0f0c14' : '#d9d0c6'); scene.fog = new THREE.Fog(scene.background, 7, st ? 13 : 16);
  fill.intensity = st ? 1.45 : 1.6; fill.color.set('#ffffff'); fill.groundColor.set(st ? '#dcd4f2' : '#ffe3da'); key.intensity = st ? 1.9 : 1.85; key.color.set(st ? '#ffffff' : '#fffaf2'); rim.intensity = st ? .9 : .3; rim.color.set(st ? '#ff9fb4' : '#ffffff');
}

// ───────── 그리기 ─────────
function size() { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; }
function frame(ms) {
  raf = requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t; if (!idol) return; step(dt); faces(t, dt); moveSet(t);
  yaw = lerp(yaw, yawTo, Math.min(1, dt * 9)); if (!drag && view !== 'home') yawTo *= 1 - Math.min(1, dt * 1.5); idol.root.rotation.y = yaw; idol.root.updateMatrixWorld(true); idol.sway(dt);
  const v = VIEWS[view], k = Math.min(1, dt * 4), tall = cam.aspect < .62 ? .62 / cam.aspect : 1; for (const x of ['y', 'look', 'fov']) camNow[x] = lerp(camNow[x], v[x], k); const act = view === 'study' && anim.name !== 'idle'; camNow.d = lerp(camNow.d, v.d * (view === 'study' ? (act ? 1.65 : 1) : Math.min(1.5, tall)), k);
  const sway = view === 'dance' ? Math.sin(t * .35) * .5 : Math.sin(t * .22) * .06, follow = idol.bones.Hips.position, fx = follow.x * (view === 'study' ? 1 : .6); cam.fov = camNow.fov; cam.position.set(Math.sin(sway) * camNow.d + fx, camNow.y, Math.cos(sway) * camNow.d); cam.lookAt(fx, camNow.look - (view === 'home' ? .12 : 0), 0); cam.updateProjectionMatrix(); renderer.render(scene, cam);
}
export const Stage = {
  async init(canvas, onTap) {
    cv = canvas; renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(27, 1, .1, 40); fill = new THREE.HemisphereLight(); scene.add(fill); key = new THREE.DirectionalLight(); key.position.set(1.3, 3.6, 3.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.3, bottom: -.6, near: .5, far: 10 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.target.position.set(0, .8, 0); scene.add(key, key.target); rim = new THREE.DirectionalLight(); rim.position.set(-2.4, 2.6, -2.4); scene.add(rim);
    sets = { practice: practiceRoom(), stage: concert() }; scene.add(sets.practice, sets.stage); clips.idle = await (await fetch('models/idle.json')).json(); for (const k of ['dance', 'cheer']) fetch('models/' + k + '.json').then(r => r.json()).then(c => { clips[k] = c; });
    let x0 = 0, moved = 0; cv.addEventListener('pointerdown', e => { drag = e.clientX; x0 = yawTo; moved = 0; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (drag === null) return; moved = Math.max(moved, Math.abs(e.clientX - drag)); yawTo = x0 + (e.clientX - drag) * .009; }); const up = e => { if (drag !== null && moved < 6 && e.type === 'pointerup' && onTap) onTap(); drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    new ResizeObserver(size).observe(cv); size();
  },
  async show(id, wear) { const c = await loadIdol(id, wear); if (idol && idol !== c) scene.remove(idol.root); idol = c; scene.add(c.root); setPlace(wear === 'stage' ? 'stage' : 'practice'); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
  view(v) { view = v; if (v !== 'home') yawTo = Math.atan2(Math.sin(yawTo), Math.cos(yawTo)); }, face(f) { face = f; }, wink() { winkT = performance.now() / 1000; },
  dance(b) { beat = b; face = 'happy'; play('dance'); }, stopDance() { beat = null; face = 'calm'; play('idle'); }, get dancing() { return anim.name === 'dance'; }, ready: k => !!clips[k],
  cheer() { play('cheer', { once: true, at: .6 }); }, bit() { play('dance', { once: false, at: Math.random() * 14 }); }, idle() { if (anim.name !== 'idle') play('idle'); },
  pause() { cancelAnimationFrame(raf); raf = 0; }, resume() { if (!raf && idol) { last = 0; raf = requestAnimationFrame(frame); } },
  _debug: () => ({ anim: anim.name, t: anim.t, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, view, face, faceNow }),
};
