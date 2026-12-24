// "If a goat ate only grass…" kit: a cute white cartoon goat (horns, beard, bell collar, rectangular pupils) that turns green,
// gulps four car tyres and morphs into a two-tone hypercar (horns become the wing, tongue flaps out); farm props (tractor,
// chickens, flowers, butterflies, tyre stack); and a studio human figure + vision cones for the 120° vs 320° comparison.
import * as THREE from 'three';
import { mesh, ellipsoid, smax, smin } from './sdf.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, ...o });
export const WHITE = new THREE.Color('#F3EFE6'), GREEN = new THREE.Color('#5CC93A');

export function tyre(r = 0.16) {
  const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.42, 16, 36), mat('#1A1A1C', { roughness: 0.75, clearcoat: 0 })); g.add(t);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 0.5, 24), new THREE.MeshPhysicalMaterial({ color: '#D8D8DE', metalness: 1, roughness: 0.25 })); hub.rotation.x = Math.PI / 2; g.add(hub); return g;
}

export function farm(scene) {
  // red tractor
  const tr = new THREE.Group(); tr.position.set(-1.7, 0, -4.3); tr.rotation.y = 0.6; scene.add(tr);
  const red = mat('#D7332B', { roughness: 0.35, clearcoat: 0.8 });
  const bodyT = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 1.3), red); bodyT.position.set(0, 0.62, 0.1); bodyT.castShadow = true; tr.add(bodyT);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.6, 0.55), mat('#B8E2FF', { roughness: 0.05, transmission: 0.2 })); cab.position.set(0, 1.12, -0.25); tr.add(cab);
  const roofT = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.65), red); roofT.position.set(0, 1.45, -0.25); tr.add(roofT);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 12), mat('#333')); stack.position.set(0.2, 1.05, 0.45); tr.add(stack);
  for (const [x, z, r] of [[0.45, -0.35, 0.42], [-0.45, -0.35, 0.42], [0.42, 0.55, 0.24], [-0.42, 0.55, 0.24]]) { const w = tyre(r * 0.72); w.rotation.y = Math.PI / 2; w.position.set(x, r, z); tr.add(w); }
  // tyre stack (4) that the goat eats
  const tyres = []; for (let i = 0; i < 4; i++) { const t = tyre(0.17); t.rotation.x = Math.PI / 2; t.position.set(0.85, 0.075 + i * 0.15, 0.9); t.castShadow = true; scene.add(t); tyres.push(t); }
  // chickens
  const chickens = []; for (let i = 0; i < 3; i++) {
    const c = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), mat('#FFFFFF', { roughness: 0.6 })); b.scale.set(1, 0.9, 1.25); b.position.y = 0.13; c.add(b);
    const hd = new THREE.Group(); hd.position.set(0, 0.24, 0.09); c.add(hd); hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), mat('#FFFFFF', { roughness: 0.6 })));
    const comb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), mat('#E3262B')); comb.scale.set(0.5, 1.2, 1.4); comb.position.set(0, 0.055, 0); hd.add(comb);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 8), mat('#F5A623')); bk.rotation.x = Math.PI / 2; bk.position.set(0, -0.005, 0.06); hd.add(bk);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), mat('#111')); e.position.set(s * 0.03, 0.012, 0.04); hd.add(e); }
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), mat('#F5A623')); l.position.set(s * 0.035, 0.035, 0); c.add(l); }
    c.position.set([-1.3, 1.2, -0.6][i], 0, [0.4, -0.3, 1.9][i]); c.rotation.y = [0.8, -2.2, 2.6][i]; c.castShadow = true; scene.add(c); chickens.push({ g: c, hd, home: c.position.clone(), rot: c.rotation.y });
  }
  // flowers
  const fl = new THREE.Group(); scene.add(fl); const cols = ['#FF5A8A', '#FFD43B', '#FFFFFF', '#B07CFF', '#FF8A3D'];
  for (let i = 0; i < 70; i++) { const r = 1.2 + 4.5 * ((i * 0.618) % 1), a = i * 2.399; const x = Math.cos(a) * r, z = Math.sin(a) * r - 0.5; if (Math.abs(x) < 0.9 && Math.abs(z - 0.6) < 0.9) continue;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4), mat('#3E8E2A')); st.position.set(x, 0.06, z); fl.add(st);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), mat(cols[i % 5], { roughness: 0.6 })); h.scale.y = 0.6; h.position.set(x, 0.125, z); fl.add(h); }
  // butterflies
  const bfs = []; for (let i = 0; i < 3; i++) { const b = new THREE.Group(); const wm = mat(['#FFB020', '#62C3FF', '#FF6FB5'][i], { side: THREE.DoubleSide, roughness: 0.5 });
    const L = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), wm), R = L.clone(); L.position.x = -0.045; R.position.x = 0.045; b.add(L, R); scene.add(b); bfs.push({ b, L, R, i }); }
  return { tractor: tr, tyres, chickens, flowers: fl, butterflies: bfs };
}
export function flyButterflies(bfs, t) { bfs.forEach(({ b, L, R, i }) => { const a = t * 0.6 + i * 2.1; b.position.set(Math.cos(a) * (1.4 + i * 0.5) - 0.3, 0.6 + 0.25 * Math.sin(t * 2 + i), Math.sin(a) * 1.1 - 0.4); const f = Math.sin(t * 22 + i) * 1.1; L.rotation.y = f; R.rotation.y = -f; b.rotation.y = -a; }); }

/** a simple grey studio human (for the 120° comparison) */
export function makeHuman() {
  const g = new THREE.Group(), m = mat('#C9CED8', { roughness: 0.4 });
  const tor = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.45, 6, 16), m); tor.position.y = 0.95; g.add(tor);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), m); hd.position.y = 1.42; g.add(hd);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mat('#222')); e.position.set(s * 0.05, 1.45, 0.125); g.add(e); }
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 4, 10), m); l.position.set(s * 0.08, 0.35, 0); g.add(l); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.4, 4, 10), m); a.position.set(s * 0.22, 0.95, 0); a.rotation.z = s * 0.15; g.add(a); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
/** a flat vision fan on the floor: angle in degrees, radius, colour */
export function visionFan(deg, r, color) {
  const geo = new THREE.CircleGeometry(r, 64, Math.PI / 2 - (deg / 2) * Math.PI / 180, (deg * Math.PI) / 180); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  const edge = new THREE.Mesh(new THREE.RingGeometry(r * 0.97, r, 64, 1, Math.PI / 2 - (deg / 2) * Math.PI / 180, (deg * Math.PI) / 180), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.002;
  const g = new THREE.Group(); g.add(m, edge); return g;
}

export function makeGoat() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const furM = new THREE.MeshPhysicalMaterial({ color: WHITE.clone(), roughness: 0.55, clearcoat: 0.25, sheen: 0.8, sheenColor: new THREE.Color('#FFFFFF') });
  const dark = mat('#2A2420', { roughness: 0.35, clearcoat: 0.5 }), hornM = mat('#CDB58A', { roughness: 0.4, clearcoat: 0.4 }), noseM = mat('#4A3A36', { roughness: 0.35 });
  const torsoF = (p) => { let d = ellipsoid(p, [0, 0.55, -0.02], [0.28, 0.25, 0.48]); d = smin(d, ellipsoid(p, [0, 0.5, -0.08], [0.27, 0.24, 0.42]), 0.05); return d; };
  const torso = new THREE.Mesh(mesh(torsoF, [[-0.32, 0.25, -0.53], [0.32, 0.84, 0.5]], 0.012), furM); torso.castShadow = true; body.add(torso);
  const neck = new THREE.Group(); neck.position.set(0, 0.68, 0.38); body.add(neck);                      // pivot for grazing
  const head = new THREE.Group(); head.position.set(0, 0.2, 0.12); neck.add(head);
  const neckM = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 6, 14), furM); neckM.rotation.x = 0.6; neckM.position.set(0, 0.08, 0.04); neck.add(neckM);
  const headF = (p) => smin(ellipsoid(p, [0, 0, 0], [0.16, 0.16, 0.17]), ellipsoid(p, [0, -0.06, 0.15], [0.11, 0.1, 0.14]), 0.07);
  const skull = new THREE.Mesh(mesh(headF, [[-0.2, -0.2, -0.2], [0.2, 0.2, 0.33]], 0.009), furM); skull.castShadow = true; head.add(skull);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), noseM); nose.scale.set(1.3, 0.7, 0.5); nose.position.set(0, -0.05, 0.28); head.add(nose);
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), dark); n.position.set(s * 0.025, -0.045, 0.315); head.add(n); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 8, 20, Math.PI), dark); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.12, 0.24); head.add(mouth);
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 10), mat('#F26A86', { roughness: 0.35, clearcoat: 0.6 })); tongue.position.set(0.02, -0.15, 0.27); tongue.rotation.x = 1.2; head.add(tongue);
  const eyes = [], pupils = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.085, 0.06, 0.125); head.add(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(0.066, 22, 16), mat('#FFFFFF', { roughness: 0.15 })));
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 12), mat('#E0A331', { roughness: 0.2 })); iris.position.z = 0.038; iris.scale.z = 0.6; e.add(iris);
    const pu = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.01), mat('#0E0A08', { roughness: 0.05 })); pu.position.z = 0.066; e.add(pu); pupils.push(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(0.016, 0.022, 0.068); e.add(hl); eyes.push(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), furM); ear.scale.set(1.5, 0.45, 0.7); ear.position.set(s * 0.19, 0.04, -0.03); ear.rotation.z = s * -0.3; head.add(ear);
  }
  const horns = [];
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V3(s * 0.06, 0.12, 0.0), V3(s * 0.09, 0.24, -0.05), V3(s * 0.1, 0.3, -0.15), V3(s * 0.09, 0.28, -0.24)]);
    const h = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.022, 10), hornM); head.add(h); horns.push(h); }
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 10), furM); beard.rotation.x = Math.PI; beard.position.set(0, -0.19, 0.2); head.add(beard);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 28), mat('#D7332B', { roughness: 0.4 })); collar.rotation.x = 1.0; collar.position.set(0, 0.05, 0.03); neck.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#F4BE3A', metalness: 1, roughness: 0.2 })); bell.position.set(0, -0.06, 0.11); neck.add(bell);
  const legs = [];
  for (const [x, z] of [[0.15, 0.3], [-0.15, 0.3], [0.15, -0.32], [-0.15, -0.32]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.42, z); body.add(hip);
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.3, 4, 10), furM); l.position.y = -0.18; hip.add(l);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 12), dark); hoof.position.y = -0.38; hip.add(hoof); legs.push(hip);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 10), furM); tail.position.set(0, 0.72, -0.5); tail.rotation.x = -2.4; body.add(tail);
  // the hypercar (hidden until the transformation): long, low, two-tone green / gloss black, canopy, side scoops, LEDs, wing
  const car = new THREE.Group(); body.add(car);
  const paintM = new THREE.MeshPhysicalMaterial({ color: '#3FBF4A', metalness: 0.5, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }), blackM = mat('#0D0D10', { roughness: 0.18, clearcoat: 1, metalness: 0.3 });
  const hyper = new THREE.Group(); car.add(hyper);
  const lowerF = (p) => { let d = ellipsoid(p, [0, 0.27, -0.02], [0.52, 0.17, 0.92]); d = smax(d, 0.11 - p[1], 0.03); d = smax(d, p[1] - 0.33, 0.03); return d; };
  const lower = new THREE.Mesh(mesh(lowerF, [[-0.56, 0.08, -0.98], [0.56, 0.38, 0.98]], 0.012), blackM); lower.castShadow = true; hyper.add(lower);
  const upperF = (p) => { let d = ellipsoid(p, [0, 0.3, -0.04], [0.51, 0.2, 0.9]); d = smax(d, 0.21 - p[1], 0.03); d = smin(d, ellipsoid(p, [0, 0.36, -0.55], [0.44, 0.13, 0.35]), 0.08);
    const scoop = ellipsoid([Math.abs(p[0]), p[1], p[2]], [0.56, 0.27, -0.1], [0.1, 0.08, 0.38]); return smax(d, -scoop, 0.04); };
  const upper = new THREE.Mesh(mesh(upperF, [[-0.55, 0.17, -0.98], [0.55, 0.56, 0.96]], 0.012), paintM); upper.castShadow = true; hyper.add(upper);
  const canopy = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0.44, -0.1], [0.3, 0.16, 0.46]), 0.4 - p[1], 0.02), [[-0.33, 0.38, -0.6], [0.33, 0.62, 0.4]], 0.01), new THREE.MeshPhysicalMaterial({ color: '#0A0C12', metalness: 0.4, roughness: 0.04, clearcoat: 1 })); hyper.add(canopy);
  const ledM = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.02), ledM); b.position.set(sx * (0.2 + i * 0.055), 0.3, 0.9 - i * 0.025); b.rotation.y = -sx * 0.35; hyper.add(b); }
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.022, 0.02), new THREE.MeshBasicMaterial({ color: '#FF2A2A' })); tailL.position.set(0, 0.36, -0.93); hyper.add(tailL);
  const diff = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.08), blackM); diff.position.set(0, 0.15, -0.9); hyper.add(diff);
  // horn wing: two big curled horns become the rear wing
  const wing = new THREE.Group(); wing.position.set(0, 0.5, -0.78); hyper.add(wing);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.18), blackM); blade.position.y = 0.16; wing.add(blade);
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V3(s * 0.25, 0, 0.02), V3(s * 0.3, 0.1, -0.05), V3(s * 0.28, 0.16, -0.02)]); wing.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.03, 10), hornM)); }
  hyper.scale.setScalar(0.001);
  const wheels = [], WPOS = [[0.47, 0.55], [-0.47, 0.55], [0.48, -0.58], [-0.48, -0.58]];
  for (const [x, z] of WPOS) { const w = tyre(0.13); w.rotation.y = Math.PI / 2; const wg = new THREE.Group(); wg.position.set(x, 0.18, z); wg.add(w); car.add(wg); wheels.push(wg); }
  const flames = [], pipes = [];
  for (const x of [-0.14, 0.14]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: '#BBBBBB', metalness: 1, roughness: 0.25, side: THREE.DoubleSide })); pipe.rotation.x = Math.PI / 2; pipe.position.set(x, 0.18, -0.97); car.add(pipe); pipes.push(pipe);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A1E', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(x, 0.18, -1.17); car.add(fl); flames.push(fl);
  }
  // tummy bulge for each tyre swallowed
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), furM); belly.position.set(0, 0.45, -0.05); belly.scale.setScalar(0.001); body.add(belly);
  const api = {
    group: g, body, neck, head, eyes, pupils, furM, tongue, bell,
    /** walk phase, amount; graze 0..1 (neck down); chew 0..1; look [x, y] */
    pose(phase = 0, amt = 0, graze = 0, chew = 0, look = [0, 0]) {
      legs.forEach((h, i) => { h.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * amt; });
      body.position.y = 0.02 * Math.abs(Math.sin(phase)) * amt; neck.rotation.x = 0.95 * graze; head.rotation.set(-look[1] * 0.3 + 0.12 * Math.max(0, Math.sin(chew * 16)) * (chew > 0 ? 1 : 0), look[0] * 0.5, 0);
      eyes.forEach((e) => e.rotation.set(-look[1] * 0.3, look[0] * 0.4, 0)); pupils.forEach((p) => (p.rotation.z = 0)); tail.rotation.z = 0.4 * Math.sin(phase * 2);
    },
    /** keep pupils level with the ground while the head pitches (rotation about the eye's view axis) */
    levelPupils(k = 1) { const a = -(neck.rotation.x + head.rotation.x) * 0.6 * k; pupils.forEach((p, i) => (p.rotation.z = (i ? -1 : 1) * a * 0)); },
    green(k) { furM.color.copy(WHITE).lerp(GREEN, k); furM.sheen = 0.8 * (1 - k); },
    swallowed(n) { belly.scale.setScalar(Math.max(0.001, n * 0.28)); belly.position.y = 0.45 - 0.02 * n; },
    tongueOut(k, t = 0) { tongue.visible = k > 0.02; tongue.rotation.x = 1.2 + 0.4 * k + 0.25 * Math.sin(t * 30) * k; tongue.scale.set(1, 1 + 1.4 * k, 1); tongue.position.set(0.02, -0.15 - 0.02 * k, 0.27 + 0.05 * k); },
    /** car 0..1 (wheels pop, legs tuck, body morphs, horns → wing) */
    setCar(k, t = 0, spin = 0) {
      const pop = (i) => Math.max(0, Math.min(1, k * 5 - i * 0.6));
      // legs → wheels: each leg shrinks into its hoof, the hoof spins up into a wheel where the leg was, then slides out to the car's corner
      wheels.forEach((w, i) => { const s = Math.max(0, Math.min(1, k * 3.2 - i * 0.12)), mv = Math.max(0, Math.min(1, (k - 0.35 - i * 0.03) / 0.4)), e = mv * mv * (3 - 2 * mv);
        const lp = legs[i].position, ws = WPOS[i]; w.position.set(lp.x + (ws[0] - lp.x) * e, 0.06 + (0.18 - 0.06) * Math.min(1, s * 1.3), lp.z + (ws[1] - lp.z) * e);
        w.scale.setScalar(Math.max(0.001, s < 1 ? s * (1 + 0.25 * Math.sin(s * Math.PI)) : 1)); w.children[0].rotation.x = spin + s * 12; });
      pipes.forEach((q) => q.scale.setScalar(Math.max(0.001, pop(4))));
      flames.forEach((f, i) => { const on = pop(4.5); f.visible = on > 0; f.scale.set(1, (0.6 + 0.5 * Math.abs(Math.sin(t * 40 + i))) * on, 1); });
      legs.forEach((h, i) => { const q = Math.max(0, Math.min(1, k * 3.2 - i * 0.12)); h.scale.set(Math.max(0.001, 1 - q), Math.max(0.001, 1 - q), Math.max(0.001, 1 - q)); h.rotation.x = q * 4; }); belly.visible = k < 0.2;
      const m = Math.max(0, Math.min(1, (k - 0.08) / 0.45)), mm = m * m * (3 - 2 * m);
      hyper.scale.setScalar(Math.max(0.001, mm)); torso.visible = tail.visible = mm < 0.98; torso.scale.setScalar(1 - 0.45 * mm);
      horns.forEach((h) => (h.visible = mm < 0.6)); neckM.visible = mm < 0.9;
      neck.position.set(0, 0.68 - 0.36 * mm, 0.38 + 0.48 * mm); neck.rotation.x = 0; head.scale.setScalar(1 - 0.25 * mm);
      body.position.y = 0.05 * Math.min(1, k * 3);
    },
  };
  api.pose(0, 0); api.green(0); api.swallowed(0); api.tongueOut(0); api.setCar(0); return api;
}
