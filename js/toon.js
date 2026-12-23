// 만화풍 인물 그리기: 두 단계 음영, 외곽선, 얼굴 겹치기 순서, 흔들리는 머리카락
import * as THREE from 'three';

const V = (...a) => new THREE.Vector3(...a);
const ramp = (lo, edge, soft) => { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / (n - 1), k = Math.min(1, Math.max(0, (x - edge + soft) / (2 * soft))), v = (lo + (1 - lo) * k * k * (3 - 2 * k)) * 255; d.set([v, v, v, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const SKIN = ramp(.8, .42, .1); export const CLOTH = ramp(.62, .5, .08); const FLAT = ramp(.93, .3, .3);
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
export function line(map, w, col, tint) { const m = new THREE.MeshBasicMaterial({ map, color: col, side: THREE.BackSide, alphaTest: .5, toneMapped: false }); if (tint) m.color.multiply(tint); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${w.toFixed(5)};`); }; m.customProgramCacheKey = () => 'line' + w; return m; }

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
