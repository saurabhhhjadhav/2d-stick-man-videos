// what__the_fact original cast (v1). Sculpted with SDFs + vertex colours, same clay look as critters.js.
// BLIP (mascot, fact-bulb antenna) · DR. ZAP (scientist) · GULP (swallows anything) · PEBBO (tiny screamer)
// Every character faces +z with its feet at y = 0 and exposes pose/expression controls.
import * as THREE from 'three';
import { mesh, ellipsoid, capsule, sphere, rbox, smin, smax, noise3, rgb } from './sdf.js';
import { eyePair } from './critters.js';
import { surface, bakeAO } from './surface.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.78, clearcoat: 0, sheen: 0.4, sheenRoughness: 0.8, ...o });
const vmat = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8, clearcoat: 0, sheen: 0.6, sheenRoughness: 0.8, ...o });
// surface detail sculpted into the SDF: fine fuzz/pits (n1) + broad lumps (n2)
const detail = (F, a1, f1, a2 = 0, f2 = 8) => (p) => F(p) + a1 * noise3(p[0] * f1, p[1] * f1, p[2] * f1) + a2 * noise3(p[0] * f2 + 7, p[1] * f2 + 3, p[2] * f2 + 1);
const ridge = (p, f) => 1 - Math.abs(noise3(p[0] * f + 11, p[1] * f + 5, p[2] * f + 2));
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const M = (geo, m, parent, shadow = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o; };
function smile(parent, { w, y, z, open = 0, col = '#2A1414' }) {
  const g = new THREE.Group(); g.position.set(0, y, z); parent.add(g);
  const lip = M(new THREE.TorusGeometry(w, w * 0.12, 8, 24, Math.PI), mat(col, { roughness: 0.4 }), g, false); lip.rotation.z = Math.PI;
  const inner = M(new THREE.SphereGeometry(w, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#6A1A22', { roughness: 0.6 }), g, false); inner.scale.set(1, 0.9 * open + 0.01, 0.35);
  const tongue = M(new THREE.SphereGeometry(w * 0.55, 14, 10), mat('#F0708A', { roughness: 0.4 }), g, false); tongue.scale.set(1, 0.45, 0.5); tongue.position.set(0, -w * 0.6 * open, w * 0.1); tongue.visible = open > 0.2;
  return g;
}
function limb(parent, a, b, r0, r1, m) { const g = mesh((p) => capsule(p, a, b, r0, r1), [[Math.min(a[0], b[0]) - r0 - 0.02, Math.min(a[1], b[1]) - r0 - 0.02, Math.min(a[2], b[2]) - r0 - 0.02], [Math.max(a[0], b[0]) + r0 + 0.02, Math.max(a[1], b[1]) + r0 + 0.02, Math.max(a[2], b[2]) + r0 + 0.02]], 0.008); return M(g, m, parent); }

// ───── BLIP: the channel mascot. Gumdrop body, big curious eyes, antenna with a fact-bulb that lights up ─────
export function makeBlip() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const TEAL = rgb('#22B8A8'), DEEP = rgb('#13897E'), BELLY = rgb('#C9F5EC'), SPOT = rgb('#5FD8C9');
  const skin = vmat({ roughness: 0.92, sheen: 1, sheenColor: new THREE.Color('#BFFFF4'), sheenRoughness: 0.6 });
  const F0 = (p) => { let d = ellipsoid(p, [0, 0.42, 0], [0.33, 0.4, 0.3]); d = smin(d, ellipsoid(p, [0, 0.7, 0.02], [0.3, 0.26, 0.28]), 0.12);
    for (const s of [-1, 1]) d = smin(d, sphere(p, [s * 0.2, 0.92, 0], 0.07), 0.07); return smax(d, 0.05 - p[1], 0.02); };
  const F = F0;
  const colr = (p) => { let c = mix3(TEAL, DEEP, clamp01((0.35 - p[1]) * 1.5)); const n = noise3(p[0] * 7, p[1] * 7, p[2] * 7); if (n > 0.5) c = mix3(c, SPOT, 0.7);
    const fz = noise3(p[0] * 18, p[1] * 18, p[2] * 18); c = mix3(c, DEEP, clamp01(-fz) * 0.18); if (Math.abs(p[0]) < 0.006 && p[2] > 0 && p[1] > 0.15 && p[1] < 0.55) c = DEEP;
    return mix3(c, BELLY, clamp01((p[2] - 0.12) * 6) * clamp01((0.6 - p[1]) * 5) * clamp01(p[1] * 6)); };
  surface(skin, { kind: 'felt', scale: 150, bump: 0.9, rough: [0.78, 1.0], grain: 0.1, sss: '#9FFFEF', sssK: 0.3 });
  M(mesh(F, [[-0.4, 0.0, -0.36], [0.4, 1.02, 0.36]], 0.006, bakeAO(F, colr)), skin, body);
  const flat = surface(mat('#22B8A8', { roughness: 0.92, sheen: 1, sheenColor: new THREE.Color('#BFFFF4') }), { kind: 'felt', scale: 150, bump: 0.9, rough: [0.78, 1], grain: 0.1, sss: '#9FFFEF', sssK: 0.3 });
  // felt tufts on top + stitches down the belly seam
  for (let i = 0; i < 7; i++) { const tf = M(new THREE.ConeGeometry(0.025, 0.09, 6), flat, body); tf.position.set(-0.06 + i * 0.02, 0.95 + Math.sin(i) * 0.01, 0.02 - Math.abs(i - 3) * 0.01); tf.rotation.z = (i - 3) * 0.25; }
  for (let i = 0; i < 9; i++) { const st = M(new THREE.CapsuleGeometry(0.004, 0.02, 2, 4), mat('#0E5A52'), body, false); st.rotation.z = Math.PI / 2; st.position.set(0, 0.18 + i * 0.042, 0.3 - Math.abs(i - 4) * 0.004 - (i < 2 || i > 7 ? 0.02 : 0)); }
  const E = eyePair(body, { r: 0.1, x: 0.12, y: 0.74, z: 0.24, skinM: flat, iris: '#3A2A8A', browCol: '#0E5A52', spread: 0.18 });
  for (const s of [-1, 1]) { const b = M(new THREE.SphereGeometry(0.05, 12, 8), mat('#FF8FA8', { roughness: 0.6, transparent: true, opacity: 0.75 }), body, false); b.scale.set(1, 0.6, 0.3); b.position.set(s * 0.21, 0.6, 0.25); }
  const mouth = smile(body, { w: 0.07, y: 0.58, z: 0.29, open: 0.6 });
  const shoeM = mat('#FF7A1A', { roughness: 0.85, sheen: 0.8 }), soleM = mat('#EDE6DA', { roughness: 0.95 });
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.13, 0.12, 0); body.add(hip); limb(hip, [0, 0, 0], [0, -0.06, 0.01], 0.06, 0.055, flat);
    const sh = M(new THREE.SphereGeometry(0.09, 16, 12), shoeM, hip); sh.scale.set(0.85, 0.55, 1.25); sh.position.set(0, -0.08, 0.04); const so = M(new THREE.CylinderGeometry(0.075, 0.08, 0.02, 16), soleM, hip); so.position.set(0, -0.11, 0.04); so.scale.z = 1.4; legs.push(hip);
    const sho = new THREE.Group(); sho.position.set(s * 0.3, 0.45, 0.02); body.add(sho); limb(sho, [0, 0, 0], [s * 0.16, -0.12, 0.04], 0.045, 0.04, flat);
    const hand = M(new THREE.SphereGeometry(0.055, 14, 10), mat('#F4F1EA', { roughness: 0.95, sheen: 1 }), sho); hand.position.set(s * 0.18, -0.14, 0.05); arms.push(sho);
  }
  // antenna: curly stalk + the fact-bulb
  const curve = new THREE.CatmullRomCurve3([V3(0, 0.98, -0.02), V3(0.03, 1.12, -0.04), V3(-0.05, 1.22, -0.01), V3(0.02, 1.32, 0)]);
  const ant = new THREE.Group(); ant.position.set(0, 0.98, -0.02); body.add(ant);
  const tg = new THREE.TubeGeometry(curve, 30, 0.014, 8); tg.translate(0, -0.98, 0.02); M(tg, mat('#13897E'), ant);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#FFE36A', emissive: '#FFC21E', emissiveIntensity: 1.4, roughness: 0.2 });
  const bulb = M(new THREE.SphereGeometry(0.06, 20, 14), bulbM, ant, false); bulb.position.set(0.02, 0.4, 0.02);
  const halo = M(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFE36A', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), ant, false); halo.position.copy(bulb.position);
  const glow = new THREE.PointLight('#FFD84A', 0.8, 2.5); glow.position.copy(bulb.position); ant.add(glow);
  return { group: g, body, arms, legs, ant, eyes: E.eyes, expr: E.expr, bulb, halo,
    /** wave 0..1 raises the right arm; bulb 0..1 lights the fact-bulb */
    pose(wave = 0, bulbK = 1, t = 0) { arms[1].rotation.z = 2.2 * wave + 0.15 * Math.sin(t * 9) * wave; arms[0].rotation.z = -0.2; bulbM.emissiveIntensity = 0.2 + 1.4 * bulbK; halo.visible = bulbK > 0.2; glow.intensity = 0.9 * bulbK; } };
}

// ───── DR. ZAP: lanky inventor. Wild electric hair, big goggles, lab coat, glowing test tube ─────
export function makeDrZap() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const SKIN = '#F2B98A', coatM = vmat({ roughness: 0.95, sheen: 0.5 }), skinM = mat(SKIN, { roughness: 0.62, sheen: 0.3 }), pantsM = mat('#3A3F5C', { roughness: 0.95, sheen: 0.8 }), shoeM = mat('#3A2A20', { roughness: 0.55 });
  const fold = (p) => Math.sin(Math.atan2(p[0], p[2]) * 13 + 2.5 * noise3(p[0] * 3, p[1] * 3, p[2] * 3)) * clamp01((1.05 - p[1]) * 1.6);
  const coatC = (p) => mix3(rgb('#F4F2EC'), rgb('#CFCBC2'), clamp01(-fold(p)) * 0.7);
  // coat: a long tapered capsule, open at the front with a teal shirt and red tie
  const coatF = (p) => smin(capsule(p, [0, 0.62, 0], [0, 1.2, 0], 0.24, 0.2), ellipsoid(p, [0, 0.62, 0], [0.27, 0.22, 0.22]), 0.08) - 0.004 * fold(p);
  surface(coatM, { kind: 'cloth', scale: 420, bump: 0.18, rough: [0.85, 1], grain: 0.025 });
  M(mesh(coatF, [[-0.32, 0.36, -0.3], [0.32, 1.45, 0.3]], 0.007, bakeAO(coatF, coatC)), coatM, body);
  for (const [x, y] of [[-0.13, 0.7], [0.13, 0.7]]) { const pk = M(new THREE.BoxGeometry(0.11, 0.1, 0.012), mat('#E8E5DD', { roughness: 0.95 }), body); pk.position.set(x, y, 0.235); pk.rotation.y = x > 0 ? 0.4 : -0.4; }
  const coatFlat = surface(mat('#F2F0EA', { roughness: 0.95, sheen: 0.5 }), { kind: 'cloth', scale: 420, bump: 0.18, rough: [0.85, 1], grain: 0.025 });
  surface(pantsM, { kind: 'cloth', scale: 300, bump: 0.6, rough: [0.8, 1], grain: 0.08 });
  const shirt = M(new THREE.CylinderGeometry(0.08, 0.13, 0.5, 16, 1, false, -0.6, 1.2), mat('#2EC4B6', { roughness: 0.5 }), body, false); shirt.position.set(0, 1.05, 0.09); shirt.scale.z = 1.6;
  const tie = M(new THREE.ConeGeometry(0.035, 0.26, 4), mat('#E8443A', { roughness: 0.4 }), body, false); tie.rotation.x = Math.PI; tie.position.set(0, 1.12, 0.215);
  for (let i = 0; i < 3; i++) { const b = M(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10), mat('#B8BCC8', { metalness: 0.8 }), body, false); b.rotation.x = Math.PI / 2; b.position.set(0.13, 0.95 - i * 0.12, 0.2); }
  const pen = M(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), mat('#2F6FC9'), body, false); pen.position.set(-0.12, 1.2, 0.2);
  // legs + shoes
  for (const s of [-1, 1]) { limb(body, [s * 0.09, 0.42, 0], [s * 0.1, 0.06, 0.01], 0.05, 0.045, pantsM); const sh = M(new THREE.SphereGeometry(0.08, 16, 12), shoeM, body); sh.scale.set(0.8, 0.5, 1.5); sh.position.set(s * 0.1, 0.04, 0.05); }
  // arms (noodle) + gloves, right hand holds a glowing test tube
  const arms = [];
  for (const s of [-1, 1]) { const sho = new THREE.Group(); sho.position.set(s * 0.22, 1.22, 0); body.add(sho); limb(sho, [0, 0, 0], [s * 0.1, -0.5, 0.05], 0.05, 0.045, coatFlat); const cuff = M(new THREE.TorusGeometry(0.045, 0.012, 8, 16), coatFlat, sho, false); cuff.position.set(s * 0.098, -0.49, 0.05); cuff.rotation.x = Math.PI / 2;
    const gl = M(new THREE.SphereGeometry(0.06, 14, 10), mat('#7FD8FF', { roughness: 0.7, sheen: 0.6 }), sho); gl.position.set(s * 0.1, -0.54, 0.06); arms.push(sho); }
  const tube = new THREE.Group(); arms[1].add(tube); tube.position.set(0.1, -0.5, 0.12);
  M(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 14, 1, true), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transmission: 0.6, transparent: true, opacity: 0.45, roughness: 0.05, side: THREE.DoubleSide }), tube, false);
  const goo = M(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 14), new THREE.MeshStandardMaterial({ color: '#7CFF5A', emissive: '#3FD02A', emissiveIntensity: 1.2 }), tube, false); goo.position.y = -0.04;
  // head: round, big nose, ears, goggles on the forehead, wild white spiky hair, bushy brows
  const head = new THREE.Group(); head.position.set(0, 1.55, 0.02); body.add(head);
  const skinV = surface(vmat({ roughness: 0.62, sheen: 0.3 }), { kind: 'skin', scale: 220, bump: 0.35, rough: [0.5, 0.75], grain: 0.05, sss: '#FF7A5A', sssK: 0.45 });
  surface(skinM, { kind: 'skin', scale: 220, bump: 0.35, rough: [0.5, 0.75], grain: 0.05, sss: '#FF7A5A', sssK: 0.45 });
  M(mesh(detail((p) => { let d = ellipsoid(p, [0, 0, 0], [0.2, 0.22, 0.19]); d = smin(d, ellipsoid(p, [0, -0.04, 0.18], [0.06, 0.05, 0.07]), 0.04); for (const s of [-1, 1]) d = smin(d, sphere(p, [s * 0.2, 0, 0], 0.045), 0.02); return d; }, 0, 90), [[-0.27, -0.25, -0.22], [0.27, 0.25, 0.28]], 0.006,
    (p) => { let c = rgb(SKIN); const n = noise3(p[0] * 10, p[1] * 10, p[2] * 10); c = mix3(c, rgb('#D8946A'), clamp01(n) * 0.3); if (p[2] > 0.17 && p[1] < 0) c = mix3(c, rgb('#E88A7A'), 0.35); return c; }), skinV, head);
  const E = eyePair(head, { r: 0.055, x: 0.08, y: 0.03, z: 0.16, skinM, iris: '#3A6A2A', browCol: '#F4F4F4', spread: 0.2 });
  smile(head, { w: 0.06, y: -0.11, z: 0.165, open: 0.35 });
  const mus = M(new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), mat('#F4F4F4', { roughness: 0.9 }), head, false); mus.rotation.z = Math.PI / 2; mus.position.set(0, -0.075, 0.2);
  const gogM = mat('#8A5A2A', { roughness: 0.5 }), lensM = new THREE.MeshPhysicalMaterial({ color: '#8FE0FF', metalness: 0.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
  for (const s of [-1, 1]) { const r = M(new THREE.TorusGeometry(0.055, 0.014, 10, 24), mat('#C9A24A', { metalness: 0.8, roughness: 0.25 }), head, false); r.position.set(s * 0.07, 0.15, 0.15); r.rotation.x = -0.5;
    const l = M(new THREE.CircleGeometry(0.05, 20), lensM, head, false); l.position.copy(r.position); l.rotation.x = -0.5; l.position.z += 0.003; }
  const strap = M(new THREE.TorusGeometry(0.205, 0.012, 8, 40), gogM, head, false); strap.rotation.x = Math.PI / 2 - 0.5; strap.position.y = 0.11;
  const hairM = surface(mat('#ECEEF2', { roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFFFFF') }), { kind: 'felt', scale: 300, bump: 1, rough: [0.85, 1], grain: 0.12 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, up = 0.4 + 0.6 * ((i * 7) % 5) / 5; const c = M(new THREE.ConeGeometry(0.045, 0.16 + 0.08 * up, 6), hairM, head, false);
    const dir = V3(Math.cos(a) * 0.9, 0.5 + up * 0.6, Math.sin(a) * 0.9).normalize(); c.position.copy(dir.clone().multiplyScalar(0.19)).add(V3(0, 0.04, -0.02)); c.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); if (Math.sin(a) > 0.55 && dir.y < 0.8) c.visible = false; }
  return { group: g, body, head, arms, tube, eyes: E.eyes, expr: E.expr,
    pose(raise = 0, t = 0) { arms[1].rotation.z = 1.9 * raise; arms[1].rotation.x = -0.3 * raise; arms[0].rotation.z = -0.25 - 0.1 * Math.sin(t * 3); head.rotation.z = 0.08 * Math.sin(t * 2); } };
}

// ───── GULP: round hungry blob that swallows anything. Huge mouth, two buck teeth, tiny horns, stubby feet ─────
export function makeGulp() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const PUR = rgb('#9B4DFF'), DEEP = rgb('#6A2AD0'), SPOT = rgb('#C49BFF'), BELLY = rgb('#E9D8FF');
  const skin = vmat({ roughness: 0.72, clearcoat: 0.08, sheen: 0.4 }), flat = mat('#9B4DFF', { roughness: 0.72, sheen: 0.4 });
  const mouthC = [0, 0.4, 0.33];
  const F0 = (p) => { let d = ellipsoid(p, [0, 0.42, 0], [0.42, 0.4, 0.38]); const m = ellipsoid(p, mouthC, [0.26, 0.15, 0.2]); d = smax(d, -m, 0.03); return smax(d, 0.03 - p[1], 0.02); };
  const wart = (p) => Math.max(0, noise3(p[0] * 22, p[1] * 22, p[2] * 22) - 0.35);
  const F = F0;
  const colr = (p) => { let c = mix3(PUR, DEEP, clamp01((0.3 - p[1]) * 2)); const n = noise3(p[0] * 6, p[1] * 6, p[2] * 6); if (n > 0.55) c = mix3(c, SPOT, 0.5); c = mix3(c, rgb('#B98AF0'), clamp01(wart(p) * 3) * 0.25);
    const fr = noise3(p[0] * 14, p[1] * 14, p[2] * 14); if (fr > 0.6) c = mix3(c, rgb('#7A3AD8'), 0.4); return mix3(c, BELLY, clamp01((p[2] - 0.2) * 5) * clamp01((0.28 - p[1]) * 6)); };
  surface(skin, { kind: 'rubber', scale: 170, bump: 0.45, rough: [0.45, 0.8], grain: 0.06, sss: '#FF6AD8', sssK: 0.35 }); surface(flat, { kind: 'rubber', scale: 170, bump: 0.45, rough: [0.45, 0.8], grain: 0.06, sss: '#FF6AD8', sssK: 0.35 });
  M(mesh(F, [[-0.46, 0.0, -0.42], [0.46, 0.86, 0.44]], 0.006, bakeAO(F, colr)), skin, body);
  const inside = M(new THREE.SphereGeometry(1, 24, 16), mat('#5A0F2A', { roughness: 0.85 }), body, false); inside.scale.set(0.24, 0.13, 0.12); inside.position.set(0, 0.4, 0.26);
  const tongue = M(new THREE.SphereGeometry(1, 28, 16), mat('#F0607F', { roughness: 0.55, clearcoat: 0.2 }), body, false); tongue.scale.set(0.15, 0.05, 0.12); tongue.position.set(0, 0.31, 0.32);
  for (const s of [-1, 1]) { const tooth = M(new THREE.BoxGeometry(0.075, 0.08, 0.025), mat('#F6EFDC', { roughness: 0.4, clearcoat: 0.3 }), body, false); tooth.position.set(s * 0.045, 0.505, 0.49); tooth.rotation.x = 0.25; }
  const E = eyePair(body, { r: 0.09, x: 0.15, y: 0.7, z: 0.28, skinM: flat, iris: '#FFB01E', browCol: '#3A0F7A', spread: 0.3 });
  for (const s of [-1, 1]) { const h = M(new THREE.ConeGeometry(0.045, 0.14, 12, 4), mat('#E8C25A', { roughness: 0.85 }), body); h.position.set(s * 0.2, 0.86, -0.02); h.rotation.z = -s * 0.4;
    const f = M(new THREE.SphereGeometry(0.1, 16, 12), mat('#6A2AD0', { roughness: 0.75 }), body); f.scale.set(0.9, 0.45, 1.3); f.position.set(s * 0.18, 0.035, 0.12);
    for (let k = 0; k < 3; k++) { const toe = M(new THREE.SphereGeometry(0.025, 10, 8), mat('#E9D8FF'), body, false); toe.position.set(s * 0.18 + (k - 1) * 0.045, 0.03, 0.24); }
    const arm = M(new THREE.CapsuleGeometry(0.04, 0.12, 4, 10), flat, body); arm.position.set(s * 0.43, 0.38, 0.05); arm.rotation.z = s * 0.9; }
  return { group: g, body, eyes: E.eyes, expr: E.expr };
}

// ───── PEBBO: a tiny blue pebble who screams at everything (the voice of the chants) ─────
export function makePebbo() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const S1 = rgb('#7FA8D9'), S2 = rgb('#5E86B8'), SPECK = rgb('#C9DDF5');
  const skin = surface(vmat({ roughness: 0.95, sheen: 0.1 }), { kind: 'stone', scale: 110, bump: 1.1, rough: [0.75, 1], grain: 0.14 }), flat = surface(mat('#7FA8D9', { roughness: 0.95 }), { kind: 'stone', scale: 110, bump: 1.1, rough: [0.75, 1], grain: 0.14 });
  const mc = [0, 0.15, 0.17];
  const crack = (p) => clamp01((ridge(p, 7) - 0.93) * 14);
  const F = (p) => { let d = ellipsoid(p, [0, 0.17, 0], [0.2, 0.16, 0.18]); d += 0.006 * noise3(p[0] * 6, p[1] * 6, p[2] * 6); d = smax(d, -ellipsoid(p, mc, [0.08, 0.065, 0.06]), 0.015); return smax(d, 0.03 - p[1], 0.01); };
  M(mesh(F, [[-0.24, 0, -0.22], [0.24, 0.36, 0.22]], 0.004, bakeAO(F, (p) => { const n = noise3(p[0] * 30, p[1] * 30, p[2] * 30); let c = n > 0.55 ? SPECK : mix3(S1, S2, clamp01((0.15 - p[1]) * 4)); c = mix3(c, rgb('#5A76A0'), crack(p) * 0.3);
    const g = noise3(p[0] * 20, p[1] * 20, p[2] * 20); return mix3(c, g > 0 ? rgb('#A8C4E6') : rgb('#5E7EA8'), Math.abs(g) * 0.25); }, { step: 0.006 })), skin, body);
  const inside = M(new THREE.SphereGeometry(1, 16, 12), mat('#4A0F1A', { roughness: 0.7 }), body, false); inside.scale.set(0.07, 0.06, 0.04); inside.position.set(0, 0.15, 0.15);
  const uv = M(new THREE.SphereGeometry(0.025, 10, 8), mat('#FF5A6A'), body, false); uv.position.set(0, 0.2, 0.17); uv.scale.set(1, 1.3, 0.6);
  const E = eyePair(body, { r: 0.05, x: 0.075, y: 0.27, z: 0.13, skinM: flat, browCol: '#1A2A44', spread: 0.25 });
  const sweatM = new THREE.MeshPhysicalMaterial({ color: '#BFE9FF', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
  for (const [x, y] of [[0.2, 0.3], [-0.21, 0.27], [0.24, 0.22]]) { const s = M(new THREE.SphereGeometry(0.018, 10, 8), sweatM, body, false); s.scale.y = 1.5; s.position.set(x, y, 0.08); }
  const arms = [];
  for (const s of [-1, 1]) { limb(body, [s * 0.06, 0.04, 0.02], [s * 0.07, 0.0, 0.04], 0.022, 0.02, flat); const f = M(new THREE.SphereGeometry(0.035, 12, 8), mat('#E8B838', { roughness: 0.85, sheen: 0.8 }), body); f.scale.set(0.9, 0.5, 1.3); f.position.set(s * 0.07, 0.015, 0.06);
    const sho = new THREE.Group(); sho.position.set(s * 0.19, 0.18, 0.02); body.add(sho); limb(sho, [0, 0, 0], [s * 0.12, 0.12, 0.02], 0.018, 0.016, flat); const h = M(new THREE.SphereGeometry(0.025, 10, 8), mat('#FFFFFF'), sho); h.position.set(s * 0.13, 0.13, 0.02); arms.push(sho); }
  return { group: g, body, arms, eyes: E.eyes, expr: E.expr };
}
