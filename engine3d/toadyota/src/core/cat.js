// CAT-ERPILLAR cast: orange tabby cat (squashes like liquid, snake-wide jaw), the 100-leg CAT-ERPILLAR (segments along a path),
// a silk cocoon and the MEOW-TERFLY. Faces +z, feet at y = 0. Matte fur via surface().
import * as THREE from 'three';
import { mesh, ellipsoid, capsule, sphere, smin, smax, noise3, rgb } from './sdf.js';
import { eyePair } from './critters.js';
import { surface } from './surface.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const M = (geo, m, parent, shadow = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o; };
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, sheen: 0.6, sheenRoughness: 0.7, ...o });
const ORANGE = rgb('#E98C34'), STRIPE = rgb('#B0561C'), CREAM = rgb('#FBE4C2');
const furV = () => surface(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#FFD7A0'), sheenRoughness: 0.6 }), { kind: 'felt', scale: 170, bump: 0.8, rough: [0.8, 1], grain: 0.08, sss: '#FFB070', sssK: 0.25 });
const furFlat = (c = '#E98C34') => surface(mat(c, { roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#FFD7A0') }), { kind: 'felt', scale: 170, bump: 0.8, rough: [0.8, 1], grain: 0.08, sss: '#FFB070', sssK: 0.25 });
// tabby stripes run around the body; cream chest/belly; along = the body's long axis coordinate
const tabby = (along, p, bellyK) => { const s = Math.sin(along * 38 + 2.2 * noise3(p[0] * 6, p[1] * 6, p[2] * 6)); let c = mix3(ORANGE, STRIPE, clamp01((s - 0.35) * 2.2) * 0.85); return mix3(c, CREAM, bellyK); };

/** the cat head (shared by the cat, the CAT-ERPILLAR and the MEOW-TERFLY). Returns { head, jaw, ears, expr, mouth(k) } */
function catHead(parent, s = 1) {
  const head = new THREE.Group(); parent.add(head); head.scale.setScalar(s);
  const F = (p) => { let d = ellipsoid(p, [0, 0, 0], [0.17, 0.14, 0.15]); for (const k of [-1, 1]) d = smin(d, ellipsoid(p, [k * 0.08, -0.045, 0.1], [0.06, 0.05, 0.05]), 0.04); return d; };
  M(mesh(F, [[-0.22, -0.18, -0.2], [0.22, 0.18, 0.22]], 0.006, (p) => { const k = clamp01((p[2] - 0.05) * 8) * clamp01((-p[1] - 0.01) * 14); const forehead = p[1] > 0.06 && Math.abs(p[0]) < 0.06 ? Math.sin(p[0] * 120) > 0.3 : false; return mix3(forehead ? STRIPE : ORANGE, CREAM, k); }), furV(), head);
  const ears = [];
  for (const k of [-1, 1]) { const e = new THREE.Group(); e.position.set(k * 0.1, 0.1, -0.01); e.rotation.z = -k * 0.3; head.add(e);
    M(new THREE.ConeGeometry(0.06, 0.12, 4), furFlat(), e).position.y = 0.05; const inner = M(new THREE.ConeGeometry(0.035, 0.08, 4), mat('#F4A6A6'), e, false); inner.position.set(0, 0.045, 0.012);
    // antenna version (hidden until the transformation): curly stalk + fuzzy ball
    const stalk = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(k * 0.03, 0.12, 0.02), V3(k * 0.08, 0.2, 0.06), V3(k * 0.06, 0.26, 0.11)]);
    const an = new THREE.Group(); e.add(an); M(new THREE.TubeGeometry(stalk, 20, 0.008, 6), mat('#8A3E12'), an, false); const ball = M(new THREE.SphereGeometry(0.025, 12, 8), furFlat('#B0561C'), an, false); ball.position.set(k * 0.06, 0.26, 0.11); an.visible = false;
    ears.push({ e, an, cone: e.children[0], inner }); }
  const skinL = furFlat();
  const E = eyePair(head, { r: 0.05, x: 0.065, y: 0.03, z: 0.115, skinM: skinL, iris: '#7CC23A', browCol: '#8A3E12', spread: 0.25 });
  E.eyes.forEach((e) => { const pu = e.children[2]; pu.geometry = new THREE.BoxGeometry(0.012, 0.055, 0.004); });   // vertical cat slit
  const nose = M(new THREE.SphereGeometry(0.018, 10, 8), mat('#E86A7A', { roughness: 0.5 }), head, false); nose.scale.set(1.3, 0.8, 0.8); nose.position.set(0, -0.02, 0.15);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.06, 0.02); head.add(jaw);
  M(mesh((p) => smax(ellipsoid(p, [0, -0.015, 0.08], [0.08, 0.035, 0.07]), p[1] - 0.004, 0.006), [[-0.1, -0.06, 0], [0.1, 0.02, 0.17]], 0.005, () => CREAM), furV(), jaw);
  const mouthIn = M(new THREE.SphereGeometry(1, 16, 10), mat('#7A1E2A', { roughness: 0.7 }), head, false); mouthIn.scale.set(0.07, 0.03, 0.05); mouthIn.position.set(0, -0.06, 0.1);
  for (const k of [-1, 1]) { const f = M(new THREE.ConeGeometry(0.006, 0.02, 6), mat('#FFFFFF', { roughness: 0.3 }), head, false); f.rotation.x = Math.PI; f.position.set(k * 0.025, -0.068, 0.145); }
  const wm = new THREE.MeshBasicMaterial({ color: '#FFF6EA' });
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const w = M(new THREE.CylinderGeometry(0.0015, 0.0015, 0.16, 4), wm, head, false); w.rotation.z = Math.PI / 2 + k * (0.15 * (i - 1)); w.position.set(k * 0.12, -0.035 - i * 0.008, 0.13); }
  return { head, jaw, ears, mouthIn, expr: E.expr, eyes: E.eyes,
    mouth(k, wide = 0) { jaw.rotation.x = 0.6 * k + 1.4 * wide; mouthIn.scale.set(0.07 + 0.08 * wide, 0.03 + 0.08 * wide + 0.04 * k, 0.05); },
    antenna(k) { ears.forEach((o) => { o.cone.visible = o.inner.visible = k < 0.5; o.an.visible = k >= 0.5; o.an.scale.setScalar(Math.max(0.01, (k - 0.5) * 2)); }); } };
}

// ───── the CAT ─────
export function makeCat() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const F = (p) => { let d = ellipsoid(p, [0, 0.22, -0.02], [0.13, 0.12, 0.24]); d = smin(d, ellipsoid(p, [0, 0.25, 0.17], [0.12, 0.12, 0.1]), 0.07); return d; };
  M(mesh(F, [[-0.18, 0.06, -0.3], [0.18, 0.4, 0.3]], 0.006, (p) => tabby(p[2], p, clamp01((0.2 - p[1]) * 9) * clamp01((p[2] + 0.1) * 4))), furV(), body);
  const legs = [], fl = furFlat(), pawM = mat('#FFF3E2', { roughness: 0.9, sheen: 1 });
  for (const [x, z] of [[0.075, 0.16], [-0.075, 0.16], [0.08, -0.15], [-0.08, -0.15]]) { const hip = new THREE.Group(); hip.position.set(x, 0.2, z); body.add(hip);
    M(new THREE.CapsuleGeometry(0.035, 0.14, 4, 10), fl, hip).position.y = -0.09; const paw = M(new THREE.SphereGeometry(0.04, 12, 8), pawM, hip); paw.scale.set(1, 0.6, 1.25); paw.position.set(0, -0.19, 0.012); legs.push(hip); }
  const tailCurve = new THREE.CatmullRomCurve3([V3(0, 0.27, -0.24), V3(0, 0.32, -0.38), V3(0.04, 0.48, -0.44), V3(0.02, 0.6, -0.38)]);
  const tailG = new THREE.Group(); body.add(tailG); M(new THREE.TubeGeometry(tailCurve, 24, 0.028, 10), fl, tailG);
  const tip = M(new THREE.SphereGeometry(0.03, 10, 8), mat('#B0561C', { roughness: 0.9 }), tailG); tip.position.copy(tailCurve.getPoint(1));
  const neck = new THREE.Group(); neck.position.set(0, 0.33, 0.24); body.add(neck); const H = catHead(neck, 1);
  const lump = M(new THREE.SphereGeometry(0.06, 14, 10), fl, body, false); lump.visible = false;
  return { group: g, body, legs, neck, tailG, ...H,
    pose(phase = 0, amt = 0, look = [0, 0]) { legs.forEach((h, i) => (h.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 * amt)); body.position.y = 0.012 * Math.abs(Math.sin(phase)) * amt; neck.rotation.set(-look[1] * 0.5, look[0] * 0.5, 0); tailG.rotation.z = 0.15 * Math.sin(phase * 0.5); },
    gulp(k) { lump.visible = k > 0 && k < 1; lump.position.copy(V3(0, 0.27, 0.3).lerp(V3(0, 0.22, -0.1), k)); } };
}

// ───── the CAT-ERPILLAR: cat head + N fuzzy striped segments with little paws, laid along a path ─────
export function makeCaterpillar(N = 14) {
  const g = new THREE.Group();
  const segGeo = mesh((p) => ellipsoid(p, [0, 0, 0], [0.12, 0.11, 0.1]), [[-0.15, -0.14, -0.13], [0.15, 0.14, 0.13]], 0.007, (p) => tabby(p[2] * 0.0 + p[1] * 0.2, p, clamp01((-0.04 - p[1]) * 12)));
  const segM = furV(), pawM = mat('#FFF3E2', { roughness: 0.9, sheen: 1 }), segs = [];
  for (let i = 0; i < N; i++) { const s = new THREE.Group(); g.add(s); const m = M(segGeo, segM, s); m.rotation.y = i * 0.7;
    const band = M(new THREE.TorusGeometry(0.105, 0.012, 6, 20), mat(i % 2 ? '#B0561C' : '#F2B160', { roughness: 0.9 }), s, false); band.rotation.y = 0;   // tabby ring
    const legs = []; for (const k of [-1, 1]) { const l = new THREE.Group(); l.position.set(k * 0.09, -0.06, 0); s.add(l); M(new THREE.CapsuleGeometry(0.018, 0.05, 3, 6), segM, l).position.y = -0.04; const p = M(new THREE.SphereGeometry(0.024, 10, 8), pawM, l); p.scale.set(1, 0.6, 1.2); p.position.set(0, -0.08, 0.01); legs.push(l); }
    s.userData.legs = legs; segs.push(s); }
  const headG = new THREE.Group(); g.add(headG); const H = catHead(headG, 1.35); H.head.position.set(0, 0.06, 0.06);
  const tailG = new THREE.Group(); g.add(tailG); const tc = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(0, 0.06, -0.12), V3(0.03, 0.16, -0.18), V3(0.01, 0.24, -0.14)]);
  M(new THREE.TubeGeometry(tc, 16, 0.03, 8), furFlat(), tailG);
  return { group: g, segs, headG, tailG, ...H,
    /** lay the body along path(s) → Vector3 (s = arc length from the head backwards); up = surface normal fn; grow = segments shown (0..N) */
    place(path, t, { gap = 0.17, grow = N, up = () => V3(0, 1, 0), walk = 1, lift = 0.11 } = {}) {
      const at = (s) => path(s), hp = at(0), ahead = at(-0.02).sub(hp).normalize().negate().negate();
      const dirAt = (s) => at(s - 0.01).sub(at(s + 0.01)).normalize();
      const orient = (obj, pos, dir, u) => { const z = dir.clone().normalize(), x = u.clone().cross(z).normalize(), y = z.clone().cross(x); obj.position.copy(pos); obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
      const u0 = up(0); orient(headG, hp.clone().add(u0.clone().multiplyScalar(lift + 0.05)), dirAt(0.0001), u0);
      segs.forEach((sg, i) => { const s = (i + 1) * gap, k = clamp01(grow - i); sg.visible = k > 0.01; if (!sg.visible) return; const u = up(s);
        const bob = 0.025 * Math.max(0, Math.sin(t * 14 * walk - i * 0.9)) * walk; orient(sg, at(s).add(u.clone().multiplyScalar(lift + bob)), dirAt(s), u);
        sg.scale.setScalar(k < 1 ? 0.3 + 0.7 * k * (1 + 0.25 * Math.sin(k * Math.PI)) : 1 - 0.04 * (i / N));
        sg.userData.legs.forEach((l, j) => (l.rotation.x = 0.6 * Math.sin(t * 14 * walk - i * 0.9 + j * Math.PI) * walk)); });
      const sT = (Math.min(N, Math.ceil(grow)) + 0.7) * gap, uT = up(sT); orient(tailG, at(sT).add(uT.clone().multiplyScalar(lift)), dirAt(sT), uT); tailG.visible = grow > 0.5; } };
}

// ───── silk cocoon (wraps the CAT-ERPILLAR, shakes, bursts into 4 shell pieces) ─────
export function makeCocoon() {
  const g = new THREE.Group(); const silk = surface(mat('#F5EEDD', { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#FFFFFF') }), { kind: 'cloth', scale: 220, bump: 0.7, rough: [0.85, 1], grain: 0.08, sss: '#FFE9C0', sssK: 0.4 });
  const pieces = []; for (let i = 0; i < 4; i++) { const p = M(new THREE.SphereGeometry(0.42, 32, 24, (i * Math.PI) / 2, Math.PI / 2, 0, Math.PI), silk, g); p.scale.set(1, 1.55, 1); pieces.push(p); }
  const strand = M(new THREE.CylinderGeometry(0.008, 0.008, 2, 6), silk, g); strand.position.y = 1.6;
  return { group: g, pieces, strand, burst(b) { pieces.forEach((p, i) => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; p.position.set(Math.cos(a) * b * 2.2, b * 1.4 - 2.5 * b * b, Math.sin(a) * b * 2.2); p.rotation.set(b * 4 * (i % 2 ? 1 : -1), b * 3, b * 5); }); } };
}

// ───── MEOW-TERFLY: cat head on a fuzzy body with 4 tabby wings (alpha-mask texture) that flap ─────
export function makeMeowterfly() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  M(mesh((p) => capsule(p, [0, 0, -0.35], [0, 0, 0.1], 0.07, 0.1), [[-0.14, -0.14, -0.46], [0.14, 0.14, 0.22]], 0.008, (p) => tabby(p[2], p, 0)), furV(), body);
  const H = catHead(body, 1.4); H.head.position.set(0, 0.04, 0.26); H.antenna(1);
  const tex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#E98C34'; x.beginPath(); x.moveTo(20, 492); x.bezierCurveTo(60, 120, 260, 10, 470, 60); x.bezierCurveTo(520, 220, 380, 420, 20, 492); x.fill();
    x.globalCompositeOperation = 'source-atop'; x.strokeStyle = '#8A3E12'; x.lineWidth = 26; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(20, 492); x.lineTo(80 + i * 70, 40 + i * 30); x.stroke(); }
    x.fillStyle = '#FBE4C2'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(300 + 18 * Math.cos(i), 140 + i * 18, 14, 0, 7); x.fill(); }
    x.strokeStyle = '#3A1A08'; x.lineWidth = 18; x.beginPath(); x.moveTo(20, 492); x.bezierCurveTo(60, 120, 260, 10, 470, 60); x.bezierCurveTo(520, 220, 380, 420, 20, 492); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wm = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }), wings = [];
  for (const k of [-1, 1]) for (const [sz, z, r] of [[1.1, 0.0, 0.2], [0.75, -0.25, -0.5]]) { const piv = new THREE.Group(); piv.position.set(k * 0.06, 0.05, z); body.add(piv);
    const w = M(new THREE.PlaneGeometry(sz, sz), wm, piv); w.geometry.translate(sz / 2, sz / 2, 0); w.rotation.set(-Math.PI / 2, 0, r * (k > 0 ? -1 : 1)); w.scale.x = k; w.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }); wings.push({ piv, k }); }
  return { group: g, body, ...H, flap(t, speed = 16) { wings.forEach(({ piv, k }) => (piv.rotation.z = k * (0.25 + 0.9 * Math.sin(t * speed)))); } };
}

/** fluted stone pillar */
export function makePillar(rockMaterial, h = 1.2) {
  const g = new THREE.Group(); const sh = new THREE.CylinderGeometry(0.13, 0.15, h, 40, 8), p = sh.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r > 0.05) { const f = 1 - 0.06 * Math.max(0, Math.cos(a * 12)); p.setX(i, x * f); p.setZ(i, z * f); } }
  sh.computeVertexNormals(); M(sh, rockMaterial, g).position.y = h / 2 + 0.08;
  const b = M(new THREE.BoxGeometry(0.4, 0.08, 0.4), rockMaterial, g); b.position.y = 0.04; const c = M(new THREE.BoxGeometry(0.36, 0.07, 0.36), rockMaterial, g); c.position.y = h + 0.12;
  return g;
}
