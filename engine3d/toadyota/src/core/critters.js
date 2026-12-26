// Scream-meme car-pun cast: toad (TOADYOTA pickup), moose (MOOSERATI coupe), bear (BEARARI supercar), a horse,
// plus two sets (underwater lake bed, forest campsite props) and the shared cartoon-eye rig.
// Every creature faces +z with its feet at y = 0. Sculpted with SDFs + vertex colours (clay look, no seams).
import * as THREE from 'three';
import { mesh, ellipsoid, capsule, rbox, sphere, smin, smax, noise3, rgb } from './sdf.js';
import { tyre } from './goat.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, ...o });
const vmat = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.25, sheen: 0.4, ...o });
const chrome = () => new THREE.MeshPhysicalMaterial({ color: '#D9DDE3', metalness: 1, roughness: 0.18 });
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const M = (geo, m, parent, shadow = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o; };

// ───────────── cartoon eyes: white ball, iris, pupil (round or slit), highlight, skin lid, brow ─────────────
export function eyePair(parent, { r, x, y, z, skinM, iris = null, slit = false, browCol = '#2A1E14', spread = 0 }) {
  const eyes = [], lids = [], brows = [], rig = new THREE.Group(); parent.add(rig);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * x, y, z); e.rotation.y = s * spread; rig.add(e);
    M(new THREE.SphereGeometry(r, 24, 18), mat('#FFFFFF', { roughness: 0.15 }), e, false);
    if (iris) { const ir = M(new THREE.SphereGeometry(r * 0.74, 20, 14), mat(iris, { roughness: 0.2 }), e, false); ir.position.z = r * 0.6; ir.scale.z = 0.55; }
    const pu = M(slit ? new THREE.BoxGeometry(r * 0.95, r * 0.34, r * 0.1) : new THREE.SphereGeometry(r * (iris ? 0.4 : 0.6), 16, 12), mat('#0E0A08', { roughness: 0.05, clearcoat: 1 }), e, false);
    pu.position.z = r * (slit ? 0.9 : iris ? 0.93 : 0.72); if (!slit) pu.scale.z = 0.5;
    const hl = M(new THREE.SphereGeometry(r * 0.17, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), e, false); hl.position.set(r * 0.3, r * 0.34, r * 0.92); eyes.push(e);
    const lid = M(new THREE.SphereGeometry(r * 1.07, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), skinM, rig, false); lid.position.copy(e.position); lids.push(lid);
    const b = M(new THREE.CapsuleGeometry(r * 0.17, r * 0.95, 4, 8), mat(browCol, { roughness: 0.5 }), rig, false); b.rotation.z = Math.PI / 2; b.position.set(s * x, y + r * 1.25, z + r * 0.5); b.userData.y0 = y + r * 1.25; brows.push(b);
  }
  return { rig, eyes, lids, brows,
    /** angry 0..1 (brows slant in), lid 0..1 (1 = shut), surprise 0..1 (brows up) */
    expr(angry = 0, lid = 0.15, surprise = 0) {
      brows.forEach((b, i) => { const sd = i ? 1 : -1; b.rotation.z = Math.PI / 2 + sd * (0.55 * angry - 0.25 * surprise); b.position.y = b.userData.y0 + r * (0.4 * surprise - 0.25 * angry); });
      lids.forEach((l) => { l.rotation.x = -1.45 + 1.3 * clamp01(lid); });
    } };
}

// ───────────── generic cartoon car body (pickup / coupe / super). z forward, wheels on the ground. ─────────────
export function makeCar({ style, color, len = 1.8, wid = 0.82 }) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.4, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0E1620', metalness: 0.2, roughness: 0.05, clearcoat: 1 });
  const L = len / 2, Wd = wid / 2, wr = style === 'pickup' ? 0.2 : 0.17;
  const wheelX = Wd - 0.02, wheelZ = L * 0.66;
  const arch = (p) => Math.min(...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => { const dx = Math.abs(p[0]) - (wheelX + 0.05); const dz = p[2] - sz * wheelZ, dy = p[1] - wr; return Math.max(Math.hypot(dz, dy) - (wr + 0.035), -dx - 0.2); })));
  let shell, cabin, belt;
  if (style === 'pickup') {
    belt = 0.62;
    shell = (p) => { let d = rbox(p, [0, 0.42, 0], [Wd, 0.2, L], 0.1); d = smin(d, rbox(p, [0, 0.62, 0.05], [Wd * 0.94, 0.24, L * 0.3], 0.1), 0.06);
      const bed = rbox(p, [0, 0.6, -L * 0.62], [Wd - 0.05, 0.14, L * 0.38], 0.03); d = smax(d, -bed, 0.02); return smax(d, -arch(p), 0.02); };
    cabin = (p) => smax(rbox(p, [0, 0.66, 0.05], [Wd * 0.95, 0.25, L * 0.31], 0.1), belt - p[1], 0.01);
  } else if (style === 'coupe') {
    belt = 0.42;
    shell = (p) => { let d = rbox(p, [0, 0.3, 0], [Wd, 0.14, L], 0.12); d = smin(d, ellipsoid(p, [0, 0.38, -0.12], [Wd * 0.88, 0.22, L * 0.48]), 0.08); return smax(smax(d, 0.06 - p[1], 0.02), -arch(p), 0.02); };
    cabin = (p) => smax(ellipsoid(p, [0, 0.4, -0.14], [Wd * 0.86, 0.22, L * 0.44]), belt - p[1], 0.01);
  } else {
    belt = 0.36;
    shell = (p) => { let d = ellipsoid(p, [0, 0.26, 0], [Wd, 0.2, L]); d = smax(d, 0.07 - p[1], 0.02); d = smin(d, rbox(p, [0, 0.22, 0], [Wd, 0.1, L * 0.92], 0.08), 0.06);
      d = smin(d, ellipsoid(p, [0, 0.34, -0.1], [Wd * 0.8, 0.16, L * 0.42]), 0.08); const scoop = ellipsoid([Math.abs(p[0]), p[1], p[2]], [Wd + 0.04, 0.26, -0.1], [0.1, 0.08, 0.34]); d = smax(d, -scoop, 0.03); return smax(d, -arch(p), 0.02); };
    cabin = (p) => smax(ellipsoid(p, [0, 0.36, -0.1], [Wd * 0.74, 0.16, L * 0.38]), belt - p[1], 0.01);
  }
  const B = [[-Wd - 0.05, 0.02, -L - 0.05], [Wd + 0.05, 0.95, L + 0.05]];
  M(mesh((p) => smax(shell(p), p[1] - belt, 0.015), B, 0.016), paint, g);
  M(mesh((p) => smin(smax(shell(p), belt - p[1], 0.015), cabin(p), 0.02), B, 0.016), glass, g);
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = tyre(wr); w.rotation.y = Math.PI / 2; const wg = new THREE.Group(); wg.position.set(sx * wheelX, wr, sz * wheelZ); wg.add(w); g.add(wg); wheels.push(wg); }
  const lightM = new THREE.MeshBasicMaterial({ color: '#FFF6D2' }), tailM = new THREE.MeshBasicMaterial({ color: '#FF2A2A' });
  const hy = style === 'pickup' ? 0.45 : 0.27;
  for (const s of [-1, 1]) { const h = M(new THREE.SphereGeometry(0.06, 14, 10), lightM, g, false); h.scale.set(1.3, 0.7, 0.4); h.position.set(s * Wd * 0.7, hy, L + 0.01);
    const t = M(new THREE.BoxGeometry(0.16, 0.04, 0.02), tailM, g, false); t.position.set(s * Wd * 0.68, hy + 0.05, -L - 0.005); }
  const pipe = M(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 14, 1, true), new THREE.MeshPhysicalMaterial({ color: '#C9CCD2', metalness: 1, roughness: 0.22, side: THREE.DoubleSide }), g, false); pipe.rotation.x = Math.PI / 2; pipe.position.set(Wd * 0.45, 0.16, -L - 0.03);
  const flame = M(new THREE.ConeGeometry(0.06, 0.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A1E', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), g, false);
  flame.rotation.x = -Math.PI / 2; flame.position.set(Wd * 0.45, 0.16, -L - 0.25); flame.visible = false;
  return { group: g, paint, wheels, flame, L, Wd, belt, hy,
    spin(a) { wheels.forEach((w) => (w.children[0].rotation.x = a)); },
    burn(on, t = 0) { flame.visible = on; flame.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(t * 40)), 1); } };
}

// ───────────── TOAD (≈0.36 tall, 0.55 long) ─────────────
export function makeToad() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const BACK = rgb('#7E9A3E'), SPOT = rgb('#55702A'), BELLY = rgb('#EADCA4'), WART = rgb('#9DB552');
  const colr = (p) => { let c = BACK; const n = noise3(p[0] * 22, p[1] * 22, p[2] * 22); if (n > 0.38) c = mix3(c, SPOT, clamp01((n - 0.38) * 5)); if (n < -0.55) c = WART;
    const bel = clamp01((0.13 - p[1]) * 18) * clamp01((p[2] + 0.12) * 6); return mix3(c, BELLY, bel); };
  const skinM = vmat({ roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const flatM = mat('#7E9A3E', { roughness: 0.55, clearcoat: 0.5 });          // lids (one colour)
  const upperF = (p) => {
    let d = ellipsoid(p, [0, 0.16, -0.06], [0.23, 0.15, 0.23]);
    d = smin(d, smax(ellipsoid(p, [0, 0.2, 0.1], [0.21, 0.105, 0.17]), 0.155 - p[1], 0.012), 0.06);
    for (const s of [-1, 1]) {
      d = smin(d, sphere(p, [s * 0.105, 0.265, 0.13], 0.058), 0.035);
      d = smin(d, ellipsoid(p, [s * 0.19, 0.09, -0.12], [0.08, 0.075, 0.14]), 0.04);
      d = smin(d, capsule(p, [s * 0.14, 0.12, 0.08], [s * 0.17, 0.015, 0.17], 0.035, 0.026), 0.03);
      d = smin(d, ellipsoid(p, [s * 0.185, 0.012, 0.205], [0.05, 0.014, 0.042]), 0.012);
      d = smin(d, ellipsoid(p, [s * 0.245, 0.012, -0.02], [0.065, 0.014, 0.095]), 0.02);
      d = smin(d, sphere(p, [s * 0.16, 0.235, -0.02], 0.03), 0.02);       // parotoid gland bumps
    }
    return smax(d, -p[1], 0.004);
  };
  M(mesh(upperF, [[-0.33, -0.01, -0.33], [0.33, 0.34, 0.3]], 0.0075, colr), skinM, body);
  const mouthIn = M(new THREE.SphereGeometry(1, 24, 14), mat('#8A2A32', { roughness: 0.6 }), body, false); mouthIn.scale.set(0.175, 0.045, 0.13); mouthIn.position.set(0, 0.15, 0.12);
  const jaw = new THREE.Group(); jaw.position.set(0, 0.155, -0.02); body.add(jaw);
  const jawF = (p) => smax(ellipsoid(p, [0, -0.02, 0.13], [0.2, 0.056, 0.165]), p[1] - 0.003, 0.01);
  M(mesh(jawF, [[-0.22, -0.09, -0.06], [0.22, 0.02, 0.32]], 0.0075, (p) => mix3(BACK, BELLY, clamp01((-0.025 - p[1]) * 40))), skinM, jaw);
  const tongueG = new THREE.Group(); tongueG.position.set(0, 0.145, 0.16); body.add(tongueG);
  const tM = mat('#F06A8A', { roughness: 0.3, clearcoat: 0.8 });
  const tongueRod = M(new THREE.CylinderGeometry(0.018, 0.022, 1, 12), tM, tongueG, false); tongueRod.geometry.translate(0, 0.5, 0); tongueRod.rotation.x = Math.PI / 2;
  const tongueTip = M(new THREE.SphereGeometry(0.035, 14, 10), tM, tongueG, false); tongueTip.scale.set(1.2, 0.8, 1);
  const sacM = vmat({ roughness: 0.5, clearcoat: 0.6 });
  const sac = M(new THREE.SphereGeometry(1, 20, 14), mat('#EADCA4', { roughness: 0.45, clearcoat: 0.5 }), body, false); sac.position.set(0, 0.09, 0.15);
  const E = eyePair(body, { r: 0.048, x: 0.105, y: 0.285, z: 0.15, skinM: flatM, iris: '#E2A82E', slit: true, browCol: '#3E5220', spread: 0.25 });
  const lump = M(new THREE.SphereGeometry(0.07, 18, 12), flatM, body, false); lump.visible = false;
  const api = {
    group: g, body, jaw, tongueG, eyes: E.eyes, eyeRig: E.rig, skinM, flatM, lump, sac, mouthIn,
    expr: E.expr,
    mouth(k) { jaw.rotation.x = 0.75 * k; },
    /** tongue length in metres (0 = in) */
    tongue(len) { tongueG.visible = len > 0.01; tongueRod.scale.y = Math.max(0.001, len); tongueTip.position.z = len; },
    /** eyes sink into the head (the swallow trick) */
    sink(k) { E.rig.position.y = -0.07 * k; E.rig.position.z = -0.01 * k; E.eyes.forEach((e) => e.scale.set(1, 1 - 0.25 * k, 1)); },
    sacK(k) { const s = 0.04 + 0.07 * k; sac.scale.set(s * 1.2, s, s); sac.visible = k > 0.02; },
    gulp(k) { lump.visible = k > 0 && k < 1; lump.position.copy(V3(0, 0.15, 0.16).lerp(V3(0, 0.14, -0.08), k)); },
  };
  api.mouth(0); api.tongue(0); api.sink(0); api.sacK(0); api.expr(0, 0.15, 0); return api;
}

/** TOADYOTA: green pickup with the toad's face (bulging eyes on the hood, smile grille) */
export function makeToadyota() {
  const car = makeCar({ style: 'pickup', color: '#5E8F2E', len: 1.75, wid: 0.84 }); const g = car.group;
  const skin = mat('#5E8F2E', { roughness: 0.2, clearcoat: 1, metalness: 0.4 });
  const domeF = (p) => { let d = 1e9; for (const s of [-1, 1]) d = smin(d, sphere(p, [s * 0.22, 0.66, 0.6], 0.13), 0.04); return smax(d, 0.58 - p[1], 0.03); };
  M(mesh(domeF, [[-0.4, 0.5, 0.4], [0.4, 0.82, 0.78]], 0.01), skin, g);
  const E = eyePair(g, { r: 0.1, x: 0.22, y: 0.7, z: 0.66, skinM: skin, iris: '#E2A82E', slit: true, browCol: '#22300F', spread: 0.2 });
  const grin = M(new THREE.TorusGeometry(0.3, 0.035, 10, 32, Math.PI), mat('#1A120E', { roughness: 0.4 }), g, false); grin.rotation.z = Math.PI; grin.scale.set(1.15, 0.45, 1); grin.position.set(0, 0.42, car.L + 0.015);
  const bar = M(new THREE.BoxGeometry(0.86, 0.06, 0.08), chrome(), g); bar.position.set(0, 0.24, car.L + 0.02);
  return { ...car, expr: E.expr, eyes: E.eyes };
}

// ───────────── MOOSE (≈2.3 tall at the antlers) / HORSE ─────────────
export function makeMoose({ horse = false } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const FUR = rgb(horse ? '#B4733C' : '#5B3A22'), FUR2 = rgb(horse ? '#9A5E2E' : '#4A2E1A'), LEG = rgb(horse ? '#5A3A22' : '#B79268'), MUZ = rgb(horse ? '#7A4E2C' : '#6E4A30');
  const furC = (p) => { const n = noise3(p[0] * 9, p[1] * 9, p[2] * 9); return mix3(FUR, FUR2, clamp01(n * 0.8 + 0.3)); };
  const furM = vmat({ roughness: 0.75, clearcoat: 0.1, sheen: 0.8, sheenColor: new THREE.Color(horse ? '#E0A060' : '#8A6040') });
  const flat = mat(horse ? '#B4733C' : '#5B3A22', { roughness: 0.75 });
  const torsoF = (p) => { let d = ellipsoid(p, [0, 1.32, -0.05], horse ? [0.3, 0.3, 0.68] : [0.36, 0.36, 0.72]);
    d = smin(d, ellipsoid(p, [0, 1.3, 0.42], horse ? [0.27, 0.32, 0.3] : [0.33, 0.4, 0.33]), 0.14);
    if (!horse) d = smin(d, ellipsoid(p, [0, 1.62, 0.32], [0.26, 0.22, 0.34]), 0.16); return d; };
  M(mesh(torsoF, [[-0.42, 0.85, -0.85], [0.42, 1.9, 0.82]], 0.02, furC), furM, body);
  const tail = M(new THREE.ConeGeometry(horse ? 0.07 : 0.05, horse ? 0.6 : 0.14, 10), horse ? mat('#3A2414', { roughness: 0.9 }) : flat, body); tail.position.set(0, horse ? 1.2 : 1.42, -0.8); tail.rotation.x = horse ? -2.8 : -2.3;
  const legGeo = mesh((p) => capsule(p, [0, 0, 0], [0, -1.15, 0.02], 0.11, 0.055), [[-0.13, -1.22, -0.13], [0.13, 0.13, 0.15]], 0.016, (p) => mix3(FUR, LEG, clamp01(-p[1] * 2.2 - 0.25)));
  const legs = [], hoofM = mat('#1E1612', { roughness: 0.4 });
  for (const [x, z] of [[0.2, 0.42], [-0.2, 0.42], [0.2, -0.52], [-0.2, -0.52]]) { const hip = new THREE.Group(); hip.position.set(x, 1.2, z); body.add(hip); M(legGeo, furM, hip);
    const hf = M(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 12), hoofM, hip); hf.position.y = -1.16; legs.push(hip); }
  const neck = new THREE.Group(); neck.position.set(0, 1.55, 0.6); body.add(neck);
  const headF = (p) => { let d = capsule(p, [0, -0.05, -0.05], [0, 0.2, 0.3], 0.2, 0.14); d = smin(d, ellipsoid(p, [0, 0.24, 0.42], [0.15, 0.15, 0.18]), 0.08);
    d = smin(d, capsule(p, [0, 0.2, 0.46], [0, 0.04, 0.82], horse ? 0.11 : 0.12, horse ? 0.09 : 0.11), 0.06);
    if (!horse) { d = smin(d, ellipsoid(p, [0, 0.03, 0.84], [0.14, 0.12, 0.14]), 0.05); d = smin(d, capsule(p, [0, 0.0, 0.4], [0, -0.24, 0.37], 0.05, 0.03), 0.04); }
    return d; };
  const head = new THREE.Group(); neck.add(head);
  M(mesh(headF, [[-0.25, -0.32, -0.3], [0.25, 0.45, 1.02]], 0.012, (p) => mix3(furC(p), MUZ, clamp01((p[2] - 0.55) * 5))), furM, head);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.02, 0.5); head.add(jaw);
  M(mesh((p) => smax(capsule(p, [0, -0.02, 0], [0, -0.03, horse ? 0.3 : 0.33], 0.085, 0.08), p[1] + 0.005, 0.01), [[-0.12, -0.13, -0.1], [0.12, 0.02, 0.44]], 0.01, () => MUZ), furM, jaw);
  const mouthIn = M(new THREE.SphereGeometry(1, 16, 10), mat('#7A2026', { roughness: 0.6 }), head, false); mouthIn.scale.set(0.08, 0.04, 0.2); mouthIn.position.set(0, -0.03, 0.66);
  const nostM = mat('#1A120E', { roughness: 0.4 }), nostrils = [];
  for (const s of [-1, 1]) { const n = M(new THREE.SphereGeometry(0.03, 12, 8), nostM, head, false); n.scale.set(0.7, 1, 0.5); n.position.set(s * 0.06, horse ? 0.06 : 0.06, horse ? 0.9 : 0.97); n.rotation.z = s * 0.4; nostrils.push(n); }
  for (const s of [-1, 1]) { const ear = M(new THREE.SphereGeometry(0.1, 14, 10), flat, head); ear.scale.set(0.45, 1.3, 0.35); ear.position.set(s * 0.15, 0.42, 0.3); ear.rotation.z = s * -0.6; }
  if (horse) { const maneM = mat('#2E1C10', { roughness: 0.9 }); for (let i = 0; i < 8; i++) { const m = M(new THREE.ConeGeometry(0.05, 0.16, 8), maneM, head); m.position.set(0, 0.32 - i * 0.05, 0.28 - i * 0.07); m.rotation.x = -0.9; } }
  const antlers = [];
  if (!horse) {
    const aM = mat('#D8C397', { roughness: 0.55 });
    const antF = (p) => { let d = capsule(p, [0, 0, 0], [0.22, 0.08, 0], 0.035, 0.03); d = smin(d, smax(ellipsoid(p, [0.42, 0.12, 0], [0.24, 0.17, 0.035]), -(p[1] - 0.0), 0.02), 0.06);
      for (let i = 0; i < 6; i++) { const a = 0.15 + i * 0.5, bx = 0.42 + Math.cos(a) * 0.22, by = 0.12 + Math.sin(a) * 0.15; d = smin(d, capsule(p, [bx, by, 0], [bx + Math.cos(a) * 0.11, by + Math.sin(a) * 0.11 + 0.02, 0], 0.025, 0.01), 0.02); }
      d = smin(d, capsule(p, [0.24, 0.07, 0], [0.33, -0.08, 0.06], 0.025, 0.01), 0.02); return d; };
    const aGeo = mesh(antF, [[-0.05, -0.12, -0.08], [0.82, 0.45, 0.1]], 0.009);
    for (const s of [-1, 1]) { const a = M(aGeo, aM, head); a.position.set(s * 0.09, 0.36, 0.36); a.scale.set(s, 1, 1); a.rotation.set(-0.15, 0, s * 0.35); antlers.push(a); }
  }
  const E = eyePair(head, { r: 0.052, x: 0.12, y: 0.28, z: 0.53, skinM: flat, iris: horse ? '#4A2A14' : '#6A3E1E', browCol: '#1E120A', spread: 0.45 });
  const lump = M(new THREE.SphereGeometry(0.13, 16, 12), flat, body, false); lump.visible = false;
  const api = { group: g, body, neck, head, jaw, legs, antlers, nostrils, furM, flat, lump, eyes: E.eyes, expr: E.expr,
    /** walk phase + amount, head look [x (left/right), y (down -/up +)] */
    pose(phase = 0, amt = 0, look = [0, 0]) { legs.forEach((h, i) => (h.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * amt)); body.position.y = 0.03 * Math.abs(Math.sin(phase)) * amt;
      neck.rotation.set(-look[1] * 0.5, look[0] * 0.5, 0); },
    mouth(k) { jaw.rotation.x = 0.7 * k; },
    gulp(k) { lump.visible = k > 0 && k < 1; lump.position.copy(V3(0, 1.85, 1.0).lerp(V3(0, 1.35, 0.3), k)); },
  };
  api.pose(); api.mouth(0); api.expr(0, 0.15, 0); return api;
}

/** MOOSERATI: long bronze luxury coupe, moose nose on the front, antlers on the roof */
export function makeMooserati() {
  const car = makeCar({ style: 'coupe', color: '#6B3E1E', len: 1.95, wid: 0.84 }); const g = car.group;
  const furM = mat('#5B3A22', { roughness: 0.6, sheen: 0.6 });
  const nose = M(mesh((p) => smin(ellipsoid(p, [0, 0.33, 0.98], [0.26, 0.14, 0.12]), ellipsoid(p, [0, 0.27, 1.05], [0.2, 0.1, 0.07]), 0.05), [[-0.3, 0.15, 0.82], [0.3, 0.5, 1.15]], 0.01), furM, g);
  for (const s of [-1, 1]) { const n = M(new THREE.SphereGeometry(0.035, 12, 8), mat('#120C08'), g, false); n.scale.set(0.8, 1, 0.5); n.position.set(s * 0.08, 0.3, 1.11); }
  const E = eyePair(g, { r: 0.075, x: 0.2, y: 0.47, z: 0.62, skinM: mat('#6B3E1E', { roughness: 0.2, clearcoat: 1 }), iris: '#6A3E1E', browCol: '#1E120A', spread: 0.15 });
  const m = makeMoose(); const ant = m.antlers.map((a) => { const c = a.clone(); c.scale.set(a.scale.x * 0.62, 0.62, 0.62); c.position.set(Math.sign(a.scale.x) * 0.1, 0.55, -0.12); c.rotation.set(-0.1, 0, Math.sign(a.scale.x) * 0.3); g.add(c); return c; });
  return { ...car, expr: E.expr, eyes: E.eyes, antlers: ant };
}

// ───────────── GRIZZLY BEAR (≈1.15 tall on all fours) ─────────────
export function makeBear() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const FUR = rgb('#7A4E2C'), TIP = rgb('#A87A48'), DARK = rgb('#4E301A'), MUZ = rgb('#C9A26E');
  const furC = (p) => { const n = noise3(p[0] * 14, p[1] * 14, p[2] * 14), hump = clamp01((p[1] - 0.95) * 6); return mix3(mix3(FUR, DARK, clamp01(-n * 1.2) * 0.6), TIP, hump * 0.7 + clamp01(n - 0.4) * 0.5); };
  const furM = vmat({ roughness: 0.8, clearcoat: 0.05, sheen: 1, sheenColor: new THREE.Color('#C08850') });
  const flat = mat('#7A4E2C', { roughness: 0.8, sheen: 1 });
  const torsoF = (p) => { let d = ellipsoid(p, [0, 0.74, -0.06], [0.42, 0.4, 0.66]); d = smin(d, ellipsoid(p, [0, 0.96, 0.28], [0.32, 0.22, 0.3]), 0.16); d = smin(d, ellipsoid(p, [0, 0.72, 0.36], [0.38, 0.38, 0.32]), 0.12); return d; };
  M(mesh(torsoF, [[-0.46, 0.3, -0.76], [0.46, 1.22, 0.72]], 0.016, furC), furM, body);
  const legGeo = mesh((p) => smin(capsule(p, [0, 0, 0], [0, -0.6, 0.03], 0.15, 0.12), ellipsoid(p, [0, -0.64, 0.07], [0.13, 0.06, 0.16]), 0.05), [[-0.18, -0.72, -0.18], [0.18, 0.17, 0.26]], 0.014, (p) => mix3(FUR, DARK, clamp01(-p[1] * 2 - 0.4)));
  const legs = [], clawM = mat('#E9DCC4', { roughness: 0.4 });
  for (const [x, z] of [[0.24, 0.4], [-0.24, 0.4], [0.25, -0.45], [-0.25, -0.45]]) { const hip = new THREE.Group(); hip.position.set(x, 0.66, z); body.add(hip); M(legGeo, furM, hip);
    for (let i = 0; i < 4; i++) { const c = M(new THREE.ConeGeometry(0.012, 0.06, 6), clawM, hip, false); c.rotation.x = Math.PI / 2 + 0.6; c.position.set(-0.06 + i * 0.04, -0.68, 0.22); } legs.push(hip); }
  const tail = M(new THREE.SphereGeometry(0.06, 10, 8), flat, body); tail.position.set(0, 0.86, -0.72);
  const neck = new THREE.Group(); neck.position.set(0, 0.92, 0.62); body.add(neck);
  const head = new THREE.Group(); neck.add(head);
  const headF = (p) => { let d = capsule(p, [0, -0.02, -0.1], [0, 0.0, 0.18], 0.25, 0.24); d = smin(d, ellipsoid(p, [0, 0.02, 0.3], [0.25, 0.22, 0.23]), 0.08);
    d = smin(d, smax(ellipsoid(p, [0, -0.06, 0.52], [0.13, 0.11, 0.14]), -(p[1] + 0.08), 0.02), 0.06); for (const s of [-1, 1]) d = smin(d, sphere(p, [s * 0.16, 0.2, 0.25], 0.075), 0.04); return d; };
  M(mesh(headF, [[-0.3, -0.3, -0.38], [0.3, 0.32, 0.7]], 0.01, (p) => { if (p[2] > 0.42 && p[1] < 0.05) return MUZ; if (p[1] > 0.2 && p[2] > 0.27 && p[2] < 0.33) return DARK; return furC([p[0], p[1] + 0.9, p[2]]); }), furM, head);
  const nose = M(new THREE.SphereGeometry(0.06, 16, 12), mat('#141010', { roughness: 0.2, clearcoat: 1 }), head, false); nose.scale.set(1.2, 0.8, 0.8); nose.position.set(0, -0.01, 0.65);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.09, 0.38); head.add(jaw);
  M(mesh((p) => smax(ellipsoid(p, [0, -0.02, 0.14], [0.12, 0.06, 0.16]), p[1] - 0.005, 0.01), [[-0.14, -0.1, -0.05], [0.14, 0.02, 0.32]], 0.008, () => MUZ), furM, jaw);
  const mouthIn = M(new THREE.SphereGeometry(1, 16, 10), mat('#7A2026', { roughness: 0.6 }), head, false); mouthIn.scale.set(0.1, 0.04, 0.12); mouthIn.position.set(0, -0.09, 0.5);
  const teethM = mat('#FFFFFF', { roughness: 0.2 }); for (const s of [-1, 1]) { const t = M(new THREE.ConeGeometry(0.014, 0.04, 8), teethM, head, false); t.rotation.x = Math.PI; t.position.set(s * 0.06, -0.11, 0.6); }
  const E = eyePair(head, { r: 0.042, x: 0.105, y: 0.08, z: 0.48, skinM: flat, browCol: '#2A180C', spread: 0.3 });
  const lump = M(new THREE.SphereGeometry(0.12, 16, 12), flat, body, false); lump.visible = false;
  const api = { group: g, body, neck, head, jaw, legs, furM, flat, lump, eyes: E.eyes, expr: E.expr,
    pose(phase = 0, amt = 0, look = [0, 0], gallop = false) { legs.forEach((h, i) => (h.rotation.x = Math.sin(phase + (gallop ? (i < 2 ? 0 : Math.PI) + (i % 2) * 0.4 : (i === 0 || i === 3 ? 0 : Math.PI))) * (gallop ? 0.8 : 0.45) * amt));
      body.position.y = (gallop ? 0.08 : 0.025) * Math.abs(Math.sin(phase)) * amt; body.rotation.x = gallop ? 0.08 * Math.sin(phase) * amt : 0; neck.rotation.set(-look[1] * 0.5, look[0] * 0.5, 0); },
    mouth(k) { jaw.rotation.x = 0.8 * k; },
    gulp(k) { lump.visible = k > 0 && k < 1; lump.position.copy(V3(0, 0.95, 0.95).lerp(V3(0, 0.75, 0.2), k)); },
  };
  api.pose(); api.mouth(0); api.expr(0, 0.15, 0); return api;
}

/** BEARARI: low red supercar, bear ears on the roof, bear muzzle + black nose on the front */
export function makeBearari() {
  const car = makeCar({ style: 'super', color: '#D3121B', len: 1.95, wid: 0.9 }); const g = car.group;
  const paint = car.paint, furM = mat('#7A4E2C', { roughness: 0.7, sheen: 1 });
  for (const s of [-1, 1]) { const e = M(new THREE.SphereGeometry(0.11, 18, 12), paint, g); e.scale.set(1, 1, 0.55); e.position.set(s * 0.22, 0.52, -0.05);
    const ein = M(new THREE.SphereGeometry(0.065, 14, 10), mat('#3A2214'), g, false); ein.scale.set(1, 1, 0.4); ein.position.set(s * 0.22, 0.52, -0.005); }
  M(mesh((p) => ellipsoid(p, [0, 0.24, 0.96], [0.24, 0.1, 0.1]), [[-0.28, 0.1, 0.82], [0.28, 0.38, 1.1]], 0.009), mat('#C9A26E', { roughness: 0.5 }), g);
  const nose = M(new THREE.SphereGeometry(0.07, 16, 12), mat('#141010', { roughness: 0.2, clearcoat: 1 }), g, false); nose.scale.set(1.2, 0.75, 0.7); nose.position.set(0, 0.29, 1.05);
  const E = eyePair(g, { r: 0.075, x: 0.24, y: 0.37, z: 0.7, skinM: paint, browCol: '#2A0A0A', spread: 0.15 });
  return { ...car, expr: E.expr, eyes: E.eyes };
}

// ───────────── props + sets ─────────────
export function makeTent() {
  const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(-0.7, 0); sh.lineTo(0, 0.95); sh.lineTo(0.7, 0); sh.closePath();
  const t = M(new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false }), mat('#F28C28', { roughness: 0.7, side: THREE.DoubleSide }), g); t.position.z = -0.65;
  const door = M(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.25, 0); s.lineTo(0, 0.55); s.lineTo(0.25, 0); s.closePath(); return s; })()), mat('#5A3A1A'), g, false); door.position.z = 0.66; return g;
}
export function makeCampfire() {
  const g = new THREE.Group(), lm = mat('#6B4426', { roughness: 0.9 });
  for (let i = 0; i < 4; i++) { const l = M(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 8), lm, g); l.rotation.set(Math.PI / 2 - 0.35, i * Math.PI / 2, 0); l.position.y = 0.1; }
  const fm = new THREE.MeshBasicMaterial({ color: '#FFB23A', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), flames = [];
  for (let i = 0; i < 3; i++) { const f = M(new THREE.ConeGeometry(0.1 - i * 0.02, 0.4 - i * 0.08, 10, 1, true), fm, g, false); f.position.set((i - 1) * 0.05, 0.3, 0); flames.push(f); }
  const glow = new THREE.PointLight('#FF9A40', 2.5, 4); glow.position.y = 0.4; g.add(glow);
  for (let i = 0; i < 9; i++) { const st = M(new THREE.DodecahedronGeometry(0.06, 0), mat('#8A8780', { flatShading: true }), g); const a = i / 9 * Math.PI * 2; st.position.set(Math.cos(a) * 0.3, 0.03, Math.sin(a) * 0.3); }
  return { group: g, flicker(t) { flames.forEach((f, i) => f.scale.set(1, 0.8 + 0.3 * Math.abs(Math.sin(t * 13 + i * 2)), 1)); glow.intensity = 2.2 + 0.6 * Math.sin(t * 17); } };
}
export function makeBerryBush() {
  const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = M(new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.06, 1), mat(['#3C8A34', '#4C9A40', '#2F7A2C'][i % 3], { flatShading: true }), g); b.position.set(Math.cos(i * 0.9) * 0.3, 0.3 + (i % 2) * 0.15, Math.sin(i * 0.9) * 0.25); }
  const bm = mat('#C3122E', { roughness: 0.25, clearcoat: 1 }); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.48; const b = M(new THREE.SphereGeometry(0.035, 10, 8), bm, g, false); b.position.set(Math.cos(a) * r * (0.7 + 0.3 * Math.sin(i)), 0.25 + (i % 7) * 0.06, Math.sin(a) * r * 0.8); }
  return g;
}
export function underwater(E, gradTex) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#3FA9C9'], [0.5, '#1C6F95'], [1, '#0C3B57']]); scene.fog = new THREE.Fog('#17607F', 4, 22);
  scene.add(new THREE.HemisphereLight('#BFEFFF', '#2A4A40', 0.9)); const sun = new THREE.DirectionalLight('#DDF6FF', 2.2); sun.position.set(2, 8, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 }); scene.add(sun);
  const floor = M(new THREE.CircleGeometry(40, 48), mat('#C7B48A', { roughness: 1 }), scene, false); floor.rotation.x = -Math.PI / 2;
  const rockM = mat('#6E7A72', { roughness: 0.9, flatShading: true }), weedM = [mat('#3F8A3A', { roughness: 0.7 }), mat('#5BA04A', { roughness: 0.7 })], weeds = [];
  for (let i = 0; i < 26; i++) { const a = i * 2.1, r = 1.6 + (i % 5) * 0.9; const x = Math.cos(a) * r, z = -Math.abs(Math.sin(a)) * r - 0.5;
    if (i % 3 === 0) { const rk = M(new THREE.DodecahedronGeometry(0.2 + (i % 4) * 0.1, 0), rockM, scene); rk.position.set(x, 0.1, z); }
    const w = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = M(new THREE.CapsuleGeometry(0.03, 0.5, 4, 6), weedM[k % 2], w, false); s.position.set(0, 0.3 + k * 0.5, 0); s.rotation.z = 0.15 * Math.sin(k + i); } w.position.set(x + 0.3, 0, z); w.scale.setScalar(0.8 + (i % 3) * 0.4); scene.add(w); weeds.push(w); }
  const rayM = new THREE.MeshBasicMaterial({ color: '#CFF4FF', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const r = M(new THREE.PlaneGeometry(0.7, 12), rayM, scene, false); r.position.set(-3 + i * 1.1, 5, -3 + (i % 2)); r.rotation.set(0, 0.3 * i, 0.25); }
  const surf = M(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#8FE0F0', transparent: true, opacity: 0.35, side: THREE.DoubleSide }), scene, false); surf.rotation.x = Math.PI / 2; surf.position.y = 6;
  const bubbleM = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.45, roughness: 0, clearcoat: 1 }), bubbles = [];
  for (let i = 0; i < 40; i++) { const b = M(new THREE.SphereGeometry(0.02 + (i % 4) * 0.012, 8, 6), bubbleM, scene, false); bubbles.push(b); }
  return { scene, bubbles, weeds, update(t, at = V3(0, 1, 0)) { bubbles.forEach((b, i) => { const ph = (t * 0.35 + i * 0.137) % 1; b.position.set(at.x + Math.sin(i * 7.1) * 0.5 + Math.sin(t * 2 + i) * 0.05, at.y + ph * 3, at.z + Math.cos(i * 3.3) * 0.4); });
    weeds.forEach((w, i) => (w.rotation.z = 0.08 * Math.sin(t * 1.3 + i))); } };
}
