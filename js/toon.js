// 만화풍 인물 그리기: 두 단계 음영, 외곽선, 얼굴 겹치기 순서, 흔들리는 머리카락
import * as THREE from 'three';

const V = (...a) => new THREE.Vector3(...a);
const ramp = (lo, edge, soft) => { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / (n - 1), k = Math.min(1, Math.max(0, (x - edge + soft) / (2 * soft))), v = (lo + (1 - lo) * k * k * (3 - 2 * k)) * 255; d.set([v, v, v, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const SKIN = ramp(.8, .42, .1), CLOTH = ramp(.62, .5, .08), FLAT = ramp(.93, .3, .3);
const INK = { f: { line: '#5b3038', lash: '#5b3038', brow: '#c9857c' }, m: { line: '#4a2d33', lash: '#4a2d33', brow: '#8a5a50' } };
const ORDER = { white: 1, iris: 2, shine: 3, mouth: 1, line: 4, lash: 5, brow: 6 };

export function dress(root, id, tex) {   // tex: 부위 이름 → 텍스처
  const meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); }); const parts = {};
  for (const m of meshes) {
    const p = m.material.name, hair = /^hair/.test(p), eyes = p in ORDER; m.frustumCulled = false; m.castShadow = !eyes; m.receiveShadow = false; parts[p] = m;
    const mat = m.material = new THREE.MeshToonMaterial({ name: p, toneMapped: false, map: tex[p === 'hair2' ? 'hair' : p], gradientMap: p === 'face' || eyes ? FLAT : p === 'body' ? SKIN : CLOTH, side: hair || p === 'low' || p === 'tie' || p === 'top' ? THREE.DoubleSide : THREE.FrontSide });
    if (INK[id][p]) mat.color.set(INK[id][p]); if (eyes) { mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -ORDER[p]; mat.polygonOffsetUnits = -ORDER[p]; m.renderOrder = ORDER[p]; } else mat.alphaTest = .5;
    if (!eyes) { const o = new THREE.SkinnedMesh(m.geometry, line(mat.map, p === 'face' ? .0011 : hair ? .0013 : .0016, hair ? '#7a4a52' : '#6b4450', hair ? mat.color : null)); o.name = 'line'; o.bind(m.skeleton, m.bindMatrix); o.frustumCulled = false; if (m.morphTargetInfluences) { o.morphTargetInfluences = m.morphTargetInfluences; o.morphTargetDictionary = m.morphTargetDictionary; } m.userData.line = o; root.add(o); }
  }
  return parts;
}
export function swap(parts, tex) { for (const p in tex) if (parts[p]) { parts[p].material.map = tex[p]; parts[p].material.needsUpdate = true; if (parts[p].userData.line) parts[p].userData.line.material.map = tex[p]; } }
function line(map, w, col, tint) { const m = new THREE.MeshBasicMaterial({ map, color: col, side: THREE.BackSide, alphaTest: .5, toneMapped: false }); if (tint) m.color.multiply(tint); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${w.toFixed(5)};`); }; m.customProgramCacheKey = () => 'line' + w; return m; }

// 머리카락: 뼈 끝이 관성으로 따라오게 한다
export function springs(root, head) {
  const list = []; head.traverse(b => { if (!b.isBone || !/^HairJoint/.test(b.name)) return; const c = b.children.find(x => x.isBone), tail = c ? c.position.clone() : b.position.clone().normalize().multiplyScalar(.07); if (tail.lengthSq() < 1e-6 || !/^HairJoint/.test(b.parent.name) && !c) return; list.push({ b, tail, len: tail.length(), dir: tail.clone().normalize(), at: null, was: null }); });
  const P = V(), T = V(), N = V(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), C = V(); let settle = 0;
  return dt => {
    const steps = 1, k = Math.min(1.6, dt * 60); head.getWorldPosition(C); const s = root.scale.x; C.y += .09 * s;
    for (let n = 0; n < steps; n++) for (const j of list) {
      j.b.quaternion.identity(); j.b.updateWorldMatrix(false, false); P.setFromMatrixPosition(j.b.matrixWorld); j.b.parent.getWorldQuaternion(Q); T.copy(j.dir).applyQuaternion(Q); const L = j.len * s;
      if (!j.at) { j.at = P.clone().addScaledVector(T, L); j.was = j.at.clone(); }
      N.copy(j.at).addScaledVector(V().subVectors(j.at, j.was), .62).addScaledVector(T, .055 * k * L / .1 * .35).add(V(0, -.0016 * k, 0)); j.was.copy(j.at);
      N.sub(P).normalize().multiplyScalar(L).add(P); const d = N.distanceTo(C), r = .098 * s; if (d < r) { N.sub(C).multiplyScalar(r / d).add(C); N.sub(P).normalize().multiplyScalar(L).add(P); }
      if (N.distanceTo(P.clone().addScaledVector(T, L)) > L * 1.1) N.lerp(P.clone().addScaledVector(T, L), .5).sub(P).normalize().multiplyScalar(L).add(P);
      j.at.copy(N); N.sub(P).normalize(); R.setFromUnitVectors(T, N); j.b.quaternion.copy(Q.clone().invert().multiply(R).multiply(Q)); j.b.updateWorldMatrix(false, false);
    }
    settle++;
  };
}

// 무대 의상 장식: 하린은 머리 리본과 별 귀걸이, 도윤은 금빛 견장
export function jewels(id, bones) {
  const list = [], mat = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, toneMapped: false, gradientMap: CLOTH, side: THREE.DoubleSide, ...o }), ink = new THREE.MeshBasicMaterial({ color: '#8a4a55', side: THREE.BackSide, toneMapped: false });
  const add = (bone, geo, m, pos, rot = [0, 0, 0], sc = [1, 1, 1], edge = 1.05) => { const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...sc); o.castShadow = true; if (edge) { const e = new THREE.Mesh(geo, ink); e.scale.setScalar(edge); o.add(e); } bones[bone].add(o); list.push(o); return o; };
  const starShape = r => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .48 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2 }); };
  if (id === 'f') {
    const loop = new THREE.Shape(); loop.moveTo(0, 0); loop.bezierCurveTo(.02, .05, .085, .062, .09, .03); loop.bezierCurveTo(.094, 0, .094, -.012, .088, -.03); loop.bezierCurveTo(.08, -.056, .02, -.04, 0, 0); const lg = new THREE.ExtrudeGeometry(loop, { depth: .014, bevelEnabled: true, bevelSize: .005, bevelThickness: .006, bevelSegments: 3, curveSegments: 14 }), tail = new THREE.Shape(); tail.moveTo(-.012, 0); tail.lineTo(.012, 0); tail.lineTo(.03, -.12); tail.lineTo(.008, -.105); tail.lineTo(-.014, -.12); tail.closePath(); const tg = new THREE.ExtrudeGeometry(tail, { depth: .004, bevelEnabled: false });
    const pink = mat('#ff8fb8'), at = [.066, .212, -.016], tilt = .5; const g = new THREE.Group(); g.position.set(...at); g.rotation.set(-.1, .55, -tilt); g.scale.setScalar(.8); bones.Head.add(g); list.push(g); const put = (geo, m, p, r, s = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s); const e = new THREE.Mesh(geo, ink); e.scale.setScalar(1.05); e.position.set(0, 0, -.001); o.add(e); g.add(o); };
    put(lg, pink, [.006, 0, 0], [0, -.25, .1], .82); put(lg, pink, [-.006, 0, .014], [0, Math.PI + .25, -.1], .82); put(tg, pink, [.01, -.006, .004], [0, 0, .32], .8); put(tg, pink, [-.01, -.006, .004], [0, 0, -.32], .8); put(new THREE.SphereGeometry(.015, 16, 12), mat('#ffd97f'), [0, 0, .014], [0, 0, 0]);
  } else for (const [S, s] of [['Left', 1], ['Right', -1]]) {
    const J = bones[S + 'Arm'].position, gold = mat('#f2c766'), dome = new THREE.SphereGeometry(.068, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.3); add(S + 'Shoulder', dome, gold, [J.x + s * .008, J.y + .012, J.z], [0, 0, -s * .3], [.92, .62, .92], 1.03);
    const fr = new THREE.CylinderGeometry(.0036, .0044, .04, 6), n = 15; for (let i = 0; i < n; i++) { const a = -Math.PI * .62 + i / (n - 1) * Math.PI * 1.24; add(S + 'Shoulder', fr, gold, [J.x + s * (.008 + Math.cos(a) * .06), J.y + .012 - Math.cos(a) * .02, J.z + Math.sin(a) * .056], [0, 0, 0], [1, 1, 1], 0); }
  }
  return list;
}