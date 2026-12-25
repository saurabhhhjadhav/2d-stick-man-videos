// DUCKATI kit: a cute yellow cartoon duck that gulps a motorbike engine and morphs into a red sport bike
// (feet → wheels, wings → fairings, tail → exhaust, beak keeps the face up front with a headlight),
// a motorbike engine prop, cartoon people (mouth opens for the scream, hair can fly off), and the sets:
// garage interior, garage front (roll-up door that bursts), city street, highway with trucks + toll booth + ramp, space.
import * as THREE from 'three';
import { mesh, ellipsoid, smax, smin } from './sdf.js';
import { tyre } from './goat.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, ...o });
const chrome = () => new THREE.MeshPhysicalMaterial({ color: '#D9DDE3', metalness: 1, roughness: 0.18 });
export const YELLOW = new THREE.Color('#FFD23F'), RED = new THREE.Color('#D3121B');
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (parent) parent.add(b); return b; };

export function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sunLight = (scene, pos = [4, 7, 5], ext = 6, I = 2.9) => {
  const sun = new THREE.DirectionalLight('#FFF1D6', I); sun.position.set(...pos); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun); scene.add(sun.target); return sun;
};

// ───────────── the duck ─────────────
export function makeDuck() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const furM = new THREE.MeshPhysicalMaterial({ color: YELLOW.clone(), roughness: 0.5, clearcoat: 0.25, sheen: 0.7, sheenColor: new THREE.Color('#FFF6C8') });
  const beakM = mat('#FF8A1E', { roughness: 0.35, clearcoat: 0.6 }), dark = mat('#1C1410', { roughness: 0.3 });
  const torsoF = (p) => { let d = ellipsoid(p, [0, 0.3, -0.02], [0.24, 0.2, 0.3]); d = smin(d, ellipsoid(p, [0, 0.34, 0.12], [0.2, 0.18, 0.16]), 0.08); return d; };
  const torso = new THREE.Mesh(mesh(torsoF, [[-0.27, 0.08, -0.34], [0.27, 0.52, 0.3]], 0.011), furM); torso.castShadow = true; body.add(torso);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 12), furM); tail.position.set(0, 0.42, -0.3); tail.rotation.x = -2.2; body.add(tail);
  const neck = new THREE.Group(); neck.position.set(0, 0.48, 0.15); body.add(neck);
  const neckM = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.1, 6, 14), furM); neckM.position.y = 0.06; neck.add(neckM);
  const head = new THREE.Group(); head.position.set(0, 0.17, 0.03); neck.add(head);
  const headM = furM.clone(); const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), headM); skull.castShadow = true; head.add(skull);
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 8), headM); tuft.position.set(0, 0.16, -0.01); tuft.rotation.x = -0.4; head.add(tuft);
  const upper = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0, 0.06], [0.085, 0.035, 0.1]), -p[1] - 0.004, 0.01), [[-0.09, -0.01, -0.05], [0.09, 0.04, 0.17]], 0.006), beakM); upper.position.set(0, -0.02, 0.11); head.add(upper);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.03, 0.11); head.add(jaw);
  const lower = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0, 0.05], [0.075, 0.03, 0.09]), p[1] - 0.004, 0.01), [[-0.08, -0.035, -0.05], [0.08, 0.01, 0.15]], 0.006), beakM); jaw.add(lower);
  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat('#7A1E22', { roughness: 0.6 })); throat.scale.set(1, 0.5, 1); throat.position.set(0, -0.03, 0.1); head.add(throat);
  const eyes = [], pupils = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.068, 0.045, 0.11); head.add(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 22, 16), mat('#FFFFFF', { roughness: 0.15 })));
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 18, 12), mat('#120C0A', { roughness: 0.05, clearcoat: 1 })); pu.position.z = 0.03; pu.scale.z = 0.6; e.add(pu); pupils.push(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(0.012, 0.016, 0.05); e.add(hl); eyes.push(e);
  }
  // expressive brows + upper eyelids + cheek blush
  const browM = mat('#3A2A1A', { roughness: 0.5 }), brows = [], lids = [];
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.05, 4, 8), browM); b.rotation.z = Math.PI / 2; b.position.set(s * 0.068, 0.106, 0.138); head.add(b); brows.push(b);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.053, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), headM); lid.position.copy(eyes[s < 0 ? 0 : 1].position); lid.rotation.x = -1.4; head.add(lid); lids.push(lid);
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), new THREE.MeshBasicMaterial({ color: '#FF8A8A', transparent: true, opacity: 0.55 })); blush.position.set(s * 0.1, -0.02, 0.118); blush.rotation.y = s * 0.7; head.add(blush); }
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.22, 0.34, 0.0); body.add(w);
    const wm = new THREE.Mesh(mesh((p) => ellipsoid(p, [0, 0, -0.05], [0.05, 0.12, 0.2]), [[-0.06, -0.13, -0.26], [0.06, 0.13, 0.16]], 0.009), furM); wm.rotation.x = 0.35; w.add(wm); wings.push(w); }
  const feet = [], legs = [];
  for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.09, 0.13, 0.03); body.add(hip);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), beakM); leg.position.y = -0.06; hip.add(leg);
    const ft = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0, 0.04], [0.06, 0.018, 0.08]), -p[1], 0.005), [[-0.07, -0.01, -0.05], [0.07, 0.02, 0.13]], 0.006), beakM); ft.position.y = -0.12; hip.add(ft);
    legs.push(hip); feet.push(ft); }
  // the swallowed engine: a lump that slides down the neck into the belly
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 12), furM); lump.visible = false; body.add(lump);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), furM); belly.position.set(0, 0.28, 0.06); belly.scale.setScalar(0.001); body.add(belly);
  // ── the sport bike (hidden until the transformation). Length runs along +z (face at the front).
  const bike = new THREE.Group(); body.add(bike);
  const paintM = new THREE.MeshPhysicalMaterial({ color: RED.clone(), metalness: 0.35, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }), blackM = mat('#111114', { roughness: 0.25, clearcoat: 0.8 });
  const frame = new THREE.Group(); bike.add(frame);
  const fairF = (p) => { let d = ellipsoid(p, [0, 0.42, 0.05], [0.16, 0.15, 0.48]); d = smin(d, ellipsoid(p, [0, 0.52, 0.22], [0.14, 0.1, 0.22]), 0.06); d = smax(d, 0.3 - p[1], 0.04); return d; };
  const fair = new THREE.Mesh(mesh(fairF, [[-0.18, 0.26, -0.45], [0.18, 0.64, 0.56]], 0.011), paintM); fair.castShadow = true; frame.add(fair);
  const stripe = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0.43, 0.05], [0.165, 0.152, 0.485]), Math.abs(p[1] - 0.47) - 0.018, 0.005), [[-0.18, 0.44, -0.45], [0.18, 0.5, 0.56]], 0.008), mat('#FFFFFF', { roughness: 0.2, clearcoat: 1 })); frame.add(stripe);
  const seat = new THREE.Mesh(mesh((p) => ellipsoid(p, [0, 0.55, -0.25], [0.1, 0.05, 0.2]), [[-0.11, 0.49, -0.46], [0.11, 0.61, -0.04]], 0.008), blackM); frame.add(seat);
  const tailHump = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0.52, -0.42], [0.11, 0.08, 0.14]), 0.46 - p[1], 0.02), [[-0.12, 0.44, -0.57], [0.12, 0.61, -0.27]], 0.008), paintM); frame.add(tailHump);
  const motor = box(0.2, 0.16, 0.26, mat('#3A3D44', { metalness: 0.6, roughness: 0.35 }), 0, 0.27, 0.02, frame);
  for (let i = 0; i < 5; i++) box(0.22, 0.012, 0.2, chrome(), 0, 0.22 + i * 0.03, 0.02, frame);
  const forkM = chrome(); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), forkM); f.position.set(s * 0.07, 0.38, 0.46); f.rotation.x = -0.42; frame.add(f); }
  const swing = box(0.06, 0.04, 0.42, chrome(), 0.08, 0.2, -0.3, frame); swing.rotation.x = 0.12;
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), new THREE.MeshBasicMaterial({ color: '#FFF8D8' })); headlight.scale.set(1.4, 0.8, 0.5); headlight.position.set(0, 0.46, 0.55); frame.add(headlight);
  const tailLight = box(0.12, 0.025, 0.02, new THREE.MeshBasicMaterial({ color: '#FF2A2A' }), 0, 0.53, -0.56, frame);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.34, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: '#C9CCD2', metalness: 1, roughness: 0.22, side: THREE.DoubleSide })); pipe.rotation.x = Math.PI / 2 - 0.25; pipe.position.set(0.13, 0.33, -0.46); frame.add(pipe);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A1E', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  flame.rotation.x = -Math.PI / 2 - 0.25; flame.position.set(0.13, 0.29, -0.72); frame.add(flame);
  frame.scale.setScalar(0.001);
  const wheels = [], WPOS = [[0, 0.42], [0, -0.42]];
  for (const [x, z] of WPOS) { const w = tyre(0.15); w.rotation.y = Math.PI / 2; const wg = new THREE.Group(); wg.position.set(x, 0.2, z); wg.add(w); bike.add(wg); wg.scale.setScalar(0.001); wheels.push(wg); }
  const api = {
    group: g, body, neck, head, eyes, pupils, furM, headM, paintM, jaw, wings, lump, headlight, flame,
    /** waddle phase + amount, look [x,y] */
    pose(phase = 0, amt = 0, look = [0, 0]) {
      legs.forEach((h, i) => { h.rotation.x = Math.sin(phase + i * Math.PI) * 0.6 * amt; });
      body.rotation.z = 0.12 * Math.sin(phase) * amt; body.position.y = 0.015 * Math.abs(Math.sin(phase)) * amt;
      head.rotation.set(-look[1] * 0.3, look[0] * 0.5, 0); wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * 0.08 * Math.sin(phase * 2) * amt)); tail.rotation.z = 0.3 * Math.sin(phase * 2) * amt;
    },
    beak(k) { jaw.rotation.x = 0.9 * k; throat.visible = k > 0.05; },
    /** angry 0..1 (brows slant down to the centre), lid 0..1 (0 = wide open, 1 = closed), surprise 0..1 (brows up) */
    expr(angry = 0, lid = 0.15, surprise = 0) { brows.forEach((b, i) => { const sd = i ? 1 : -1; b.rotation.z = Math.PI / 2 + sd * (0.55 * angry - 0.25 * surprise); b.position.y = 0.106 + 0.02 * surprise - 0.01 * angry; });
      lids.forEach((l) => { l.rotation.x = -1.4 + 1.25 * lid; }); },
    /** swallow progress 0..1: lump slides down the neck into the belly, belly bulges */
    gulp(k) { lump.visible = k > 0 && k < 1; const p = V3(0, 0.7, 0.2).lerp(V3(0, 0.3, 0.05), k); lump.position.copy(p); neckM.scale.set(1 + 0.6 * Math.sin(Math.PI * clamp01(k * 1.6)), 1, 1 + 0.6 * Math.sin(Math.PI * clamp01(k * 1.6)));
      belly.scale.setScalar(Math.max(0.001, k >= 0.6 ? 1 + 0.12 * Math.sin((k - 0.6) * 25) * (1 - k) : 0.001)); belly.position.y = 0.28; },
    /** bike 0..1 : feet → wheels, wings → fairings, body morphs red, the head moves forward onto the front of the bike */
    setBike(k, t = 0, spin = 0) {
      const m = clamp01((k - 0.05) / 0.6), mm = m * m * (3 - 2 * m);
      frame.scale.setScalar(Math.max(0.001, mm)); torso.visible = tail.visible = mm < 0.97; torso.scale.setScalar(1 - 0.5 * mm); belly.visible = k < 0.15;
      wheels.forEach((w, i) => { const s = clamp01(k * 3 - i * 0.15), e = clamp01((k - 0.3) / 0.5); const ft = legs[i ? 0 : 1].position;
        w.position.set(ft.x * (1 - e), 0.06 + 0.14 * Math.min(1, s * 1.3), ft.z + (WPOS[i][1] - ft.z) * e); w.scale.setScalar(Math.max(0.001, s < 1 ? s * (1 + 0.25 * Math.sin(s * Math.PI)) : 1)); w.children[0].rotation.x = spin + s * 10; });
      legs.forEach((h) => h.scale.setScalar(Math.max(0.001, 1 - clamp01(k * 3))));
      wings.forEach((w, i) => { const s = i ? -1 : 1; w.position.set(s * (0.22 - 0.06 * mm), 0.34 + 0.08 * mm, 0.0 + 0.15 * mm); w.scale.setScalar(Math.max(0.001, 1 - mm)); });
      furM.color.copy(YELLOW).lerp(RED, clamp01(k * 1.6));
      neck.position.set(0, 0.48 + 0.0 * mm, 0.15 + 0.36 * mm); neckM.visible = mm < 0.8; head.scale.setScalar(1 + 0.55 * mm);
      flame.visible = k > 0.9; flame.scale.set(1, 0.6 + 0.6 * Math.abs(Math.sin(t * 40)), 1); body.position.y = 0;
    },
  };
  api.pose(); api.beak(0); api.gulp(0); api.setBike(0); api.expr(0, 0.15, 0); return api;
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function makeEngine() {
  const g = new THREE.Group(), gm = mat('#4A4E57', { metalness: 0.7, roughness: 0.32 }), cm = chrome();
  box(0.24, 0.14, 0.2, gm, 0, 0.07, 0, g);
  for (const s of [-1, 1]) { const cyl = new THREE.Group(); cyl.position.set(s * 0.07, 0.2, 0); cyl.rotation.z = -s * 0.45; g.add(cyl);
    cyl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.16, 16), gm)); for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 18), cm); f.position.y = -0.06 + i * 0.03; cyl.add(f); } }
  const pp = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 20, Math.PI), cm); pp.position.set(0, 0.06, 0.12); g.add(pp);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}

// cartoon person: shirt colour, optional coffee cup. mouth(k) opens wide for the scream, hair can be lifted off.
export function makePerson(shirt = '#3A7BD5', skin = '#E8B08E', hairCol = '#2B1E16') {
  const g = new THREE.Group(), sk = mat(skin, { roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffd6c2') }), sh = mat(shirt, { roughness: 0.7, clearcoat: 0 }), pants = mat('#28324A', { roughness: 0.8, clearcoat: 0 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16), sh); torso.position.y = 1.0; g.add(torso);
  const head = new THREE.Group(); head.position.y = 1.55; g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), sk); head.add(skull);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), sk); ear.position.set(s * 0.2, 0, 0); head.add(ear); }
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.075, 0.04, 0.17); head.add(e); e.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), mat('#fff', { roughness: 0.15 })));
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), mat('#111')); p.position.z = 0.035; e.add(p); eyes.push(e); }
  const brows = []; for (const s of [-1, 1]) { const b = box(0.08, 0.018, 0.02, mat(hairCol), s * 0.075, 0.11, 0.19, head); brows.push(b); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), sk); nose.position.set(0, 0.0, 0.2); head.add(nose);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 12), mat('#5A1616', { roughness: 0.6 })); mouth.position.set(0, -0.09, 0.18); mouth.scale.set(1, 0.25, 0.4); head.add(mouth);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.205, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(hairCol, { roughness: 0.8, clearcoat: 0 })); hair.scale.set(1.04, 1.1, 1.04); head.add(hair);
  const arms = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.25, 1.25, 0); g.add(a); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.42, 4, 10), sh); m.position.y = -0.26; a.add(m);
    const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), sk); hnd.position.y = -0.52; a.add(hnd); a.rotation.z = s * 0.12; arms.push(a); }
  const legs = []; for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.1, 0.62, 0); g.add(l); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.46, 4, 10), pants); m.position.y = -0.3; l.add(m);
    const shoe = box(0.12, 0.07, 0.2, mat('#222'), 0, -0.6, 0.04, l); legs.push(l); }
  const cup = new THREE.Group(); const cupM = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.13, 14), mat('#F4EDE2')); cup.add(cupM); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 14), mat('#5A3A26')); lid.position.y = 0.07; cup.add(lid);
  cup.visible = false; g.add(cup);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, head, mouth, hair, arms, legs, eyes, brows, cup,
    scream(k) { mouth.scale.set(1 + 1.4 * k, 0.25 + 1.0 * k, 0.4 + 0.2 * k); mouth.position.y = -0.09 - 0.02 * k; mouth.position.z = 0.18 + 0.01 * k; eyes.forEach((e) => e.scale.setScalar(1 + 0.5 * k)); brows.forEach((b, i) => { b.position.y = 0.11 + 0.05 * k; b.rotation.z = (i ? -1 : 1) * 0.3 * k; }); head.scale.set(1, 1 + 0.18 * k, 1); },
    walk(ph, amt) { legs.forEach((l, i) => (l.rotation.x = Math.sin(ph + i * Math.PI) * 0.5 * amt)); arms.forEach((a, i) => (a.rotation.x = -Math.sin(ph + i * Math.PI) * 0.4 * amt)); } };
}

// ───────────── sets ─────────────
export function garageInside(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2A2F38'); scene.environment = E.envMap; scene.environmentIntensity = 0.5;
  const floor = box(12, 0.1, 8, mat('#8D9096', { roughness: 0.85, clearcoat: 0.1 }), 0, -0.05, 0, scene);
  const wallM = mat('#C9C2B5', { roughness: 0.9, clearcoat: 0 });
  box(12, 4, 0.1, wallM, 0, 2, -2.2, scene); box(0.1, 4, 8, wallM, -3.6, 2, 1.5, scene);
  // pegboard with tools, workbench, red toolbox, tyre stack, oil drum
  const peg = box(2.6, 1.2, 0.04, mat('#B98E5F', { roughness: 0.8 }), -1.6, 1.7, -2.13, scene);
  const toolM = mat('#5E636C', { metalness: 0.8, roughness: 0.3 });
  for (let i = 0; i < 7; i++) box(0.05, 0.32 + (i % 3) * 0.08, 0.03, toolM, -2.6 + i * 0.32, 1.7, -2.09, scene);
  box(2.6, 0.08, 0.7, mat('#7A5434', { roughness: 0.7 }), -1.6, 0.9, -1.8, scene); for (const x of [-2.8, -0.4]) box(0.08, 0.9, 0.6, mat('#555'), x, 0.45, -1.8, scene);
  box(0.6, 0.5, 0.4, mat('#D3121B', { roughness: 0.3, clearcoat: 0.8 }), -2.2, 1.19, -1.8, scene);
  for (let i = 0; i < 3; i++) { const ty = tyre(0.28); ty.rotation.x = Math.PI / 2; ty.position.set(2.6, 0.12 + i * 0.24, -1.5); scene.add(ty); }
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.85, 22), mat('#2F6FC9', { roughness: 0.4 })); drum.position.set(1.9, 0.43, -1.7); drum.castShadow = true; scene.add(drum);
  // roll-up door on the right wall (x = +3.4), faces -x
  const door = new THREE.Group(); door.position.set(3.4, 0, 0.3); scene.add(door); const slats = [];
  for (let i = 0; i < 12; i++) { const s = box(0.08, 0.24, 2.6, mat(i % 2 ? '#E7E9EE' : '#D6D9DF', { roughness: 0.5 }), 0, 0.12 + i * 0.25, 0, door); slats.push(s); }
  box(0.1, 3.2, 0.2, mat('#8A8F99'), 3.42, 1.6, -1.05, scene); box(0.1, 3.2, 0.2, mat('#8A8F99'), 3.42, 1.6, 1.65, scene);
  const lamp = new THREE.PointLight('#FFE2B0', 18, 12, 1.6); lamp.position.set(0, 3.3, 0.5); scene.add(lamp);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFF2D0' })); bulb.position.copy(lamp.position); scene.add(bulb);
  scene.add(new THREE.HemisphereLight('#E8EEFF', '#5A5048', 0.9));
  const key = sunLight(scene, [2, 6, 6], 4, 1.8);
  return { scene, door, slats, lamp };
}

export function garageFront(E) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#2F86F0'], [0.55, '#6DBDF7'], [1, '#B9E2FA']]); scene.environment = E.envMap; scene.environmentIntensity = 0.4;
  box(60, 0.1, 60, mat('#6FBF45', { roughness: 0.95, clearcoat: 0 }), 0, -0.06, 0, scene);
  box(3.2, 0.02, 30, mat('#9A9DA3', { roughness: 0.9 }), 0, 0, 14, scene);                    // driveway
  const bld = box(5, 3.6, 4, mat('#F2D8B5', { roughness: 0.8 }), 0, 1.8, -2, scene);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.7, 1.2, 4, 1), mat('#B5523B', { roughness: 0.6 })); roof.rotation.y = Math.PI / 4; roof.position.set(0, 4.2, -2); roof.scale.set(1, 1, 0.8); scene.add(roof);
  const door = new THREE.Group(); door.position.set(0, 0, 0.02); scene.add(door); const slats = [];
  for (let i = 0; i < 12; i++) { const s = box(2.6, 0.24, 0.08, mat(i % 2 ? '#E7E9EE' : '#D6D9DF', { roughness: 0.5 }), 0, 0.12 + i * 0.25, 0, door); slats.push(s); }
  for (const x of [-1.4, 1.4]) box(0.2, 3.1, 0.12, mat('#FFFFFF'), x, 1.55, 0.04, scene);
  const bushM = mat('#3F9A3A', { roughness: 0.8 }); for (const [x, z] of [[-2.2, 0.6], [2.3, 0.5], [-3.2, 0.2]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), bushM); b.position.set(x, 0.3, z); b.castShadow = true; scene.add(b); }
  scene.add(new THREE.HemisphereLight('#CFE8FF', '#4E7A30', 0.55)); sunLight(scene, [5, 8, 7], 8);
  const mailbox = new THREE.Group(); box(0.08, 1, 0.08, mat('#6B4A2E'), 0, 0.5, 0, mailbox); box(0.25, 0.2, 0.4, mat('#1F4FA8'), 0, 1.05, 0, mailbox); mailbox.position.set(2.0, 0, 3); scene.add(mailbox);
  return { scene, door, slats, mailbox };
}

export function cityStreet(E) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#2F86F0'], [0.6, '#79C2F6'], [1, '#CDEBFB']]); scene.environment = E.envMap; scene.environmentIntensity = 0.45;
  box(200, 0.1, 7, mat('#3B3E44', { roughness: 0.9 }), 0, -0.05, 0, scene);                     // road along x
  for (let i = -40; i < 40; i++) box(1.2, 0.012, 0.12, mat('#F3F1E8'), i * 2.6, 0.005, 0, scene);   // centre dashes
  for (const z of [-4.2, 4.2]) box(200, 0.18, 1.6, mat('#B9B6AE', { roughness: 0.9 }), 0, 0.09, z, scene);
  for (let i = 0; i < 8; i++) box(0.5, 0.012, 3, mat('#F3F1E8'), 6 + i * 0.9, 0.006, 0, scene);   // zebra crossing at x ≈ 9
  const cols = ['#F7C6D0', '#BDE7E2', '#FFE6A7', '#C9D7FF', '#FFD1B8', '#D8F0C2'];
  for (let i = -14; i < 16; i++) { const h = 4 + ((i * 37) % 5), w = 3.6, b = box(w, h, 3, mat(cols[(i + 20) % cols.length], { roughness: 0.75, clearcoat: 0 }), i * 4, h / 2, -6.8, scene);
    for (let r = 0; r < Math.floor(h / 1.3); r++) for (const dx of [-0.9, 0, 0.9]) box(0.55, 0.7, 0.05, mat('#9FD3F5', { roughness: 0.1, metalness: 0.2 }), i * 4 + dx, 1.1 + r * 1.3, -5.28, scene); }
  for (let i = -10; i < 12; i++) { const p = new THREE.Group(); box(0.08, 3.2, 0.08, mat('#555A62', { metalness: 0.6 }), 0, 1.6, 0, p); box(0.7, 0.06, 0.12, mat('#555A62'), 0.3, 3.2, 0, p); p.position.set(i * 6 + 1, 0.18, 3.7); scene.add(p); }
  const cars = []; for (const [x, c] of [[-14, '#2F6FC9'], [14, '#F2B134'], [26, '#3FBF7A']]) { const car = new THREE.Group(); box(1.7, 0.5, 0.9, mat(c, { roughness: 0.2, clearcoat: 1 }), 0, 0.45, 0, car); box(1.0, 0.4, 0.8, mat('#1A2330', { roughness: 0.1 }), -0.1, 0.85, 0, car);
    for (const [wx, wz] of [[0.55, 0.45], [-0.55, 0.45], [0.55, -0.45], [-0.55, -0.45]]) { const w = tyre(0.18); w.position.set(wx, 0.2, wz); car.add(w); } car.position.set(x, 0, 1.7); scene.add(car); cars.push(car); }
  scene.add(new THREE.HemisphereLight('#CFE8FF', '#6A6A60', 0.6)); const sun = sunLight(scene, [6, 9, 6], 9);
  return { scene, sun, cars };
}

export function highway(E) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#1F6FE0'], [0.6, '#6DB8F5'], [1, '#F4D9B0']]); scene.environment = E.envMap; scene.environmentIntensity = 0.45;
  box(400, 0.1, 400, mat('#D8B57A', { roughness: 1, clearcoat: 0 }), 0, -0.08, 0, scene);          // desert
  box(9, 0.1, 400, mat('#34373D', { roughness: 0.9 }), 0, -0.03, 0, scene);                          // road along -z
  for (let i = -80; i < 80; i++) for (const x of [-1.5, 1.5]) box(0.12, 0.012, 1.6, mat('#F3F1E8'), x, 0.02, i * 4, scene);
  for (const x of [-4.6, 4.6]) { box(0.06, 0.3, 400, mat('#C9CCD2', { metalness: 0.8, roughness: 0.3 }), x, 0.45, 0, scene); for (let i = -60; i < 60; i++) box(0.08, 0.5, 0.08, mat('#888'), x, 0.25, i * 6, scene); }
  const mtnM = mat('#C98A5A', { roughness: 1, clearcoat: 0 }), mtnM2 = mat('#B37750', { roughness: 1, clearcoat: 0 });
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(8 + (i % 4) * 3, 7 + (i % 3) * 4, 6), i % 2 ? mtnM : mtnM2); m.position.set((i % 2 ? -1 : 1) * (22 + (i % 5) * 6), 3, -40 - i * 14); scene.add(m); }
  const trucks = [];
  for (let i = 0; i < 3; i++) { const tr = new THREE.Group(); box(2.3, 2.5, 7, mat(['#F4F4F2', '#2F6FC9', '#E0A030'][i], { roughness: 0.4 }), 0, 1.75, 0, tr); box(2.2, 1.9, 1.8, mat('#C0392B', { roughness: 0.3, clearcoat: 1 }), 0, 1.35, 4.5, tr);
    box(2.0, 0.8, 0.05, mat('#1A2330', { roughness: 0.05 }), 0, 1.8, 5.42, tr);
    for (const z of [-2.6, -1.6, 3, 4.6]) for (const x of [-1.05, 1.05]) { const w = tyre(0.42); w.rotation.y = Math.PI / 2; w.position.set(x, 0.42, z); tr.add(w); }
    tr.position.set(i % 2 ? -3 : 0, 0, -12 - i * 14); scene.add(tr); trucks.push(tr); }
  // toll booth + barrier at z = -70, ramp + cliff at z = -110
  const booth = new THREE.Group(), bw = mat('#F2F2EE', { roughness: 0.5 }); box(0.08, 2.6, 1.8, bw, -0.9, 1.3, 0, booth); for (const z of [-0.9, 0.9]) box(1.8, 2.6, 0.08, bw, 0, 1.3, z, booth);
  box(0.08, 1.05, 1.8, bw, 0.9, 0.52, 0, booth); box(0.08, 0.4, 1.8, bw, 0.9, 2.4, 0, booth); box(2.4, 0.2, 2.4, mat('#D3121B'), 0, 2.7, 0, booth); box(1.8, 0.05, 1.8, mat('#777'), 0, 0.02, 0, booth);
  booth.position.set(-3.6, 0, -70); scene.add(booth);
  const arm = new THREE.Group(); box(3.4, 0.12, 0.12, mat('#FFFFFF'), 1.7, 0, 0, arm); for (let i = 0; i < 4; i++) box(0.4, 0.13, 0.13, mat('#D3121B'), 0.4 + i * 0.85, 0, 0, arm); arm.position.set(-2.6, 1.1, -70); scene.add(arm);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 6), mat('#E8A33A', { roughness: 0.6 })); ramp.position.set(0, 1.0, -112); ramp.rotation.x = 0.35; ramp.castShadow = true; scene.add(ramp);
  for (let i = 0; i < 5; i++) box(0.6, 0.6, 0.05, mat(i % 2 ? '#111' : '#F2C230'), -1.2 + i * 0.6, 0.3, -108.9, scene);
  scene.add(new THREE.HemisphereLight('#CFE8FF', '#B08A5A', 0.6)); const sun = sunLight(scene, [6, 10, 4], 10);
  return { scene, sun, trucks, booth, arm, ramp };
}

export function space(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#03040A');
  const N = 1500, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), r = 300; pos.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#FFFFFF', size: 1.2, sizeAttenuation: false })));
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#BDBDBD'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 160; i++) { const x = Math.random() * 512, y = Math.random() * 256, r = 3 + Math.random() * 18; { const v = 120 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.55)`; } g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 48, 32), new THREE.MeshStandardMaterial({ map: tx, roughness: 1 })); moon.position.set(-3, 0, -30); scene.add(moon);
  const sun = new THREE.DirectionalLight('#FFFFFF', 3); sun.position.set(10, 4, 6); scene.add(sun); scene.add(new THREE.AmbientLight('#334', 0.4));
  return { scene, moon };
}
