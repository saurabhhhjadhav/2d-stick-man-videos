// Shrimp battle cast: PISTOL shrimp (one giant snapping claw), MANTIS shrimp (rainbow, folded club arms, striped stalk eyes),
// the CRAB (the winner), plus the reef set. All face +z, sit on y = 0, matte surfaces via surface().
import * as THREE from 'three';
import { surface } from './surface.js';
import * as N from './nature.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (geo, m, parent, shadow = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o; };
const shell = (c, o = {}) => surface(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, ...o }), { kind: 'rubber', scale: 60, bump: 0.35, rough: [0.45, 0.7], grain: 0.06, sss: '#FFB08A', sssK: 0.35 });
const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const ell = (r, sx, sy, sz, m, parent) => { const o = M(new THREE.SphereGeometry(r, 28, 20), m, parent); o.scale.set(sx, sy, sz); return o; };

/** stalk eye: white ball + iris + pupil + a lid; striped = mantis band */
function stalkEye(parent, { len = 0.12, r = 0.05, iris = '#2A2A2A', stalkM, striped = false, side = 1 }) {
  const g = new THREE.Group(); parent.add(g);
  const st = M(new THREE.CylinderGeometry(0.012, 0.016, len, 8), stalkM, g); st.position.y = len / 2;
  const ball = new THREE.Group(); ball.position.y = len + r * 0.6; g.add(ball);
  M(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.2, clearcoat: 1 }), ball);
  const ir = M(new THREE.SphereGeometry(r * 0.55, 16, 12), flat(iris, { roughness: 0.3 }), ball, false); ir.scale.z = 0.35; ir.position.z = r * 0.82;
  const pu = M(new THREE.SphereGeometry(r * 0.3, 12, 10), flat('#08080A', { roughness: 0.2 }), ball, false); pu.scale.z = 0.3; pu.position.z = r * 0.95;
  if (striped) { pu.scale.set(1.6, 0.35, 0.3); const b = M(new THREE.TorusGeometry(r * 1.0, r * 0.12, 6, 24), flat('#F2C23A'), ball, false); b.rotation.x = 0; }
  const lid = M(new THREE.SphereGeometry(r * 1.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), stalkM, ball, false); lid.rotation.x = -1.2;
  const brow = M(new THREE.CapsuleGeometry(r * 0.18, r * 1.1, 4, 8), flat('#2A1A12'), ball, false); brow.rotation.z = Math.PI / 2; brow.position.set(0, r * 1.25, r * 0.4);
  g.rotation.z = -side * 0.25;
  return { g, ball, lid, brow, pupil: pu, set(angry = 0, lidK = 0.2, look = [0, 0]) { lid.rotation.x = -1.6 + 1.3 * lidK; brow.rotation.z = Math.PI / 2 + side * 0.5 * angry; brow.position.y = r * (1.25 - 0.2 * angry); ball.rotation.set(-look[1], look[0], 0); } };
}

/** segmented shrimp body: carapace + abdomen segments + tail fan + walking legs + antennae. Returns parts and a pose(t, walk) */
function shrimpBody(g, { cara, segCols, legCol, fanCol, len = 1, antCol = '#C24A2A', antLen = 0.7 }) {
  const body = new THREE.Group(); g.add(body); body.position.y = 0.16;
  ell(0.16, 1, 0.85, 1.35, shell(cara), body).position.set(0, 0.02, 0.12);            // carapace
  const segs = []; let z = -0.05;
  for (let i = 0; i < 6; i++) { const r = 0.14 - i * 0.012; const s = new THREE.Group(); s.position.set(0, 0, z); body.add(s); ell(r, 1, 0.9, 0.75, shell(segCols[i % segCols.length]), s); segs.push(s); z -= r * 1.25; }
  const fan = new THREE.Group(); segs[5].add(fan); fan.position.z = -0.07;
  for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) { const f = ell(0.07, 0.55, 0.15, 1.2, shell(fanCol), fan); f.position.set(Math.sin(a) * 0.07, 0, -0.07 * Math.cos(a)); f.rotation.y = a; }
  const legs = []; const legM = shell(legCol);
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const l = new THREE.Group(); l.position.set(k * 0.09, -0.06, 0.12 - i * 0.07); body.add(l);
    const a = M(new THREE.CapsuleGeometry(0.012, 0.1, 3, 6), legM, l); a.rotation.z = k * 0.9; a.position.set(k * 0.04, -0.03, 0); const b = M(new THREE.CapsuleGeometry(0.01, 0.1, 3, 6), legM, l); b.position.set(k * 0.09, -0.08, 0); legs.push(l); }
  const antM = flat(antCol);
  for (const k of [-1, 1]) for (const L of [antLen, antLen * 0.6]) { const c = new THREE.CatmullRomCurve3([V3(k * 0.04, 0.05, 0.3), V3(k * 0.1, 0.18, 0.5), V3(k * 0.22, 0.32, 0.5 + L * 0.4), V3(k * 0.35, 0.25, 0.45 + L * 0.8)]);
    M(new THREE.TubeGeometry(c, 20, 0.006, 5), antM, body, false); }
  return { body, segs, fan, legs, pose(t, walk = 0, curl = 0) { legs.forEach((l, i) => (l.rotation.x = 0.5 * walk * Math.sin(t * 14 + i * 1.3)));
    segs.forEach((s, i) => (s.rotation.x = 0.06 * Math.sin(t * 2.2 - i * 0.6) + curl * 0.22)); body.position.y = 0.16 + 0.01 * Math.sin(t * 3); } };
}

// ───── PISTOL SHRIMP ─────
export function makePistolShrimp() {
  const g = new THREE.Group();
  const B = shrimpBody(g, { cara: '#E2503A', segCols: ['#E85C42', '#F4E6D8'], legCol: '#F07A5A', fanCol: '#F08A62', antCol: '#C23A22' });
  const eyes = [-1, 1].map((k) => { const e = stalkEye(B.body, { len: 0.07, r: 0.042, iris: '#1E6FD9', stalkM: shell('#E2503A'), side: k }); e.g.position.set(k * 0.06, 0.1, 0.28); return e; });
  // the big snapping claw (right) and a tiny one (left)
  const arm = new THREE.Group(); arm.position.set(0.12, -0.02, 0.24); B.body.add(arm);
  const clawM = shell('#D8402C'), tipM = shell('#F7D9C8');
  M(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), clawM, arm).rotation.x = Math.PI / 2.4;
  const palm = new THREE.Group(); palm.position.set(0.05, 0.03, 0.2); arm.add(palm);
  ell(0.12, 0.85, 0.75, 1.35, clawM, palm);                                                // the hammer-shaped claw
  const fixed = ell(0.05, 0.6, 0.5, 1.5, tipM, palm); fixed.position.set(0, -0.04, 0.17);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.05, 0.1); palm.add(hinge);       // the dactyl that cocks open and snaps shut
  const dactyl = ell(0.05, 0.6, 0.45, 1.6, tipM, hinge); dactyl.position.set(0, 0, 0.08);
  const small = ell(0.04, 0.7, 0.6, 1.4, clawM, B.body); small.position.set(-0.12, -0.04, 0.36);
  return { group: g, ...B, eyes, palm, hinge, tip: () => palm.localToWorld(V3(0, 0, 0.3)),
    expr(angry, lid, look) { eyes.forEach((e) => e.set(angry, lid, look)); },
    cock(k) { hinge.rotation.x = -1.3 * k; } };
}

// ───── MANTIS SHRIMP ─────
export function makeMantisShrimp() {
  const g = new THREE.Group();
  const B = shrimpBody(g, { cara: '#2FA65A', segCols: ['#3DBA62', '#1F9C8E', '#58C44C'], legCol: '#F04A2A', fanCol: '#2E7FD9', antCol: '#F28A2A', antLen: 0.5 });
  B.segs.forEach((s, i) => { const rim = M(new THREE.TorusGeometry(0.12 - i * 0.012, 0.012, 6, 24), flat(i % 2 ? '#F05A2A' : '#2F8FE8'), s, false); rim.rotation.x = 0; });
  const eyes = [-1, 1].map((k) => { const e = stalkEye(B.body, { len: 0.12, r: 0.055, iris: '#3A8A3A', stalkM: shell('#2FA65A'), striped: true, side: k }); e.g.position.set(k * 0.05, 0.1, 0.3); return e; });
  // two folded raptorial clubs under the head: shoulder → forearm → club
  const clubs = [-1, 1].map((k) => { const sh = new THREE.Group(); sh.position.set(k * 0.07, -0.06, 0.32); B.body.add(sh);
    const up = M(new THREE.CapsuleGeometry(0.025, 0.12, 4, 8), shell('#F25C3A'), sh); up.rotation.x = 0.5; up.position.set(0, -0.04, 0.03);
    const elbow = new THREE.Group(); elbow.position.set(0, -0.09, 0.07); sh.add(elbow);
    const fore = M(new THREE.CapsuleGeometry(0.022, 0.1, 4, 8), shell('#F57A3A'), elbow); fore.position.z = 0.06; fore.rotation.x = Math.PI / 2;
    const club = ell(0.045, 0.9, 1, 1.2, shell('#F23A62', { clearcoat: 0.7 }), elbow); club.position.z = 0.13;
    return { sh, elbow, club }; });
  return { group: g, ...B, eyes, clubs, fist: () => clubs[1].club.getWorldPosition(V3(0, 0, 0)),
    expr(angry, lid, look) { eyes.forEach((e) => e.set(angry, lid, look)); },
    /** k = 0 folded → 1 fully extended forward */
    punch(k, which = 2) { clubs.forEach((c, i) => { if (which !== 2 && which !== i) k = 0; c.sh.rotation.x = 0.9 - 1.2 * k; c.elbow.rotation.x = -2.2 + 2.3 * k; }); } };
}

// ───── CRAB ─────
export function makeCrab() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); body.position.y = 0.22;
  const red = shell('#D9452E'), pale = shell('#F6C9A8');
  ell(0.26, 1.25, 0.55, 0.95, red, body);
  const eyes = [-1, 1].map((k) => { const e = stalkEye(body, { len: 0.1, r: 0.05, iris: '#2A2A2A', stalkM: red, side: k }); e.g.position.set(k * 0.09, 0.1, 0.18); return e; });
  const mouth = M(new THREE.TorusGeometry(0.05, 0.012, 6, 16, Math.PI), flat('#5A1A10'), body, false); mouth.rotation.z = Math.PI; mouth.position.set(0, 0.02, 0.245);
  const claws = [-1, 1].map((k) => { const a = new THREE.Group(); a.position.set(k * 0.27, 0, 0.12); body.add(a);
    M(new THREE.CapsuleGeometry(0.035, 0.14, 4, 8), red, a).rotation.z = k * 1.1;
    const hand = new THREE.Group(); hand.position.set(k * 0.14, 0.08, 0.1); a.add(hand); ell(0.09, 1, 0.8, 1.2, red, hand);
    const top = new THREE.Group(); top.position.set(0, 0.04, 0.06); hand.add(top); ell(0.04, 0.7, 0.5, 1.6, pale, top).position.z = 0.07;
    const bot = ell(0.035, 0.7, 0.45, 1.5, pale, hand); bot.position.set(0, -0.03, 0.12);
    return { a, hand, top }; });
  const legs = [];
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { const l = new THREE.Group(); l.position.set(k * 0.24, -0.04, -0.02 - i * 0.09); body.add(l);
    const s1 = M(new THREE.CapsuleGeometry(0.02, 0.14, 3, 6), red, l); s1.rotation.z = k * 1.2; s1.position.set(k * 0.07, 0.03, 0);
    const s2 = M(new THREE.CapsuleGeometry(0.017, 0.16, 3, 6), red, l); s2.rotation.z = k * 0.35; s2.position.set(k * 0.17, -0.08, 0); legs.push(l); }
  return { group: g, body, eyes, claws, legs, mouth,
    expr(angry, lid, look) { eyes.forEach((e) => e.set(angry, lid, look)); },
    pose(t, walk = 0, open = 0) { legs.forEach((l, i) => (l.rotation.z = 0.35 * walk * Math.sin(t * 16 + i * 1.7))); body.position.y = 0.22 + 0.015 * walk * Math.abs(Math.sin(t * 16));
      claws.forEach((c) => (c.top.rotation.x = -0.7 * open)); } };
}

// ───── REEF set: sand floor, rocks, coral tubes, brain corals, sea fans, anemones, light shafts, drifting particles ─────
export function makeReef(E, gradTex, { seed = 1 } = {}) {
  const scene = new THREE.Scene(); scene.background = gradTex([[0, '#46B4D6'], [0.55, '#1E79A2'], [1, '#0E4565']]); scene.fog = new THREE.Fog('#1A6C93', 11, 38);
  scene.environment = E.envMap; scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight('#C8F2FF', '#4A6A58', 0.9)); const sun = new THREE.DirectionalLight('#E6FAFF', 2.6); sun.position.set(3, 10, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 40 }); scene.add(sun, sun.target);
  const sandM = surface(new THREE.MeshPhysicalMaterial({ color: '#CDB283', roughness: 1 }), { kind: 'stone', scale: 9, bump: 0.6, rough: [0.85, 1], grain: 0.12 });
  const fg = new THREE.PlaneGeometry(80, 80, 120, 120); fg.rotateX(-Math.PI / 2); const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.05 * Math.sin(x * 2.1 + z * 0.7) + 0.03 * Math.sin(z * 3.3) + Math.max(0, -z - 6) * 0.12); }
  fg.computeVertexNormals(); const floor = M(fg, sandM, scene, false); floor.receiveShadow = true;
  const rockM = N.rockMat({ stone: '#7E6E62', moss: '#D2577E', mossAmt: 0.6 });
  const rnd = (i) => { const x = Math.sin(i * 127.1 + seed * 31.7) * 43758.5453; return x - Math.floor(x); };
  const coralCols = ['#F2665A', '#F29B38', '#B55AE0', '#F2D14A', '#4FC6B8', '#E8508F'];
  const sway = [];
  const corals = (x, z, i) => { const t = (i * 7) % 5, c = coralCols[i % coralCols.length], m = shell(c);
    if (t === 0) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const h = 0.25 + rnd(i + k) * 0.35; const tb = M(new THREE.CylinderGeometry(0.05, 0.06, h, 12, 1, true), m, g); tb.position.set(Math.cos(k * 1.3) * 0.08, h / 2, Math.sin(k * 1.3) * 0.08); tb.material.side = THREE.DoubleSide; } return g; }
    if (t === 1) { const b = ell(0.25, 1, 0.65, 1, shell(c), null); b.position.y = 0.1; const g = new THREE.Group(); g.add(b); return g; }
    if (t === 2) { const g = new THREE.Group(); const fan = M(new THREE.CircleGeometry(0.45, 24, 0, Math.PI), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide }), g); fan.position.y = 0.05; sway.push(fan); return g; }
    if (t === 3) { const g = new THREE.Group(); ell(0.08, 1, 0.6, 1, shell('#F2E6D8'), g).position.y = 0.04; for (let k = 0; k < 14; k++) { const tn = M(new THREE.CapsuleGeometry(0.012, 0.16, 3, 6), shell(c), g, false); const a = k / 14 * 6.28; tn.position.set(Math.cos(a) * 0.06, 0.12, Math.sin(a) * 0.06); tn.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); sway.push(tn); } return g; }
    const g = new THREE.Group(); const br = (o, d, s) => { if (d > 3) return; for (let k = 0; k < 2; k++) { const h = 0.18 * s; const b = M(new THREE.CylinderGeometry(0.02 * s, 0.03 * s, h, 6), m, o); const piv = new THREE.Group(); piv.position.y = h; o.add(piv); b.position.y = h / 2; piv.rotation.z = (k ? 1 : -1) * 0.5; br(piv, d + 1, s * 0.8); } }; br(g, 0, 1.2); return g; };
  const placed = [];
  N.poisson(18, 12, 0.75, seed + 4).forEach(([x, z], i) => { const X = x - 9, Z = -z + 2.5; if (Math.abs(X) < 2.2 && Z > -2.2) return; const c = corals(X, Z, i); c.position.set(X, 0, Z); c.rotation.y = rnd(i) * 6; c.scale.setScalar(0.8 + rnd(i + 3) * 0.7); scene.add(c); placed.push(c); });
  const rocks = [[-3.1, -0.9, 0.45], [3.1, -1.0, 0.5], [-4.4, -3.4, 0.8], [4.2, -3.8, 0.85], [0.6, -6.5, 1.0], [-2.0, -7.5, 0.7]].map(([x, z, r], i) => { const k = M(N.rockGeo(r, i + 2 + seed), rockM, scene); k.position.set(x, r * 0.25, z); return k; });
  const shafts = N.sunShafts(6, { len: 18, color: '#DFF8FF', strength: 0.06, seed: 3 }); shafts.position.set(1, 8, -2); scene.add(shafts);
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#E8FBFF', size: 0.025, transparent: true, opacity: 0.6, depthWrite: false })); const n = 400, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = (rnd(i) - 0.5) * 14; a[i * 3 + 1] = rnd(i + 1) * 5; a[i * 3 + 2] = (rnd(i + 2) - 0.5) * 12; } dots.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3)); scene.add(dots);
  // small fish school
  const fishM = [shell('#F2C23A'), shell('#4FA8F2')], fish = [];
  for (let i = 0; i < 9; i++) { const f = new THREE.Group(); ell(0.07, 0.5, 0.8, 1.4, fishM[i % 2], f); const tl = M(new THREE.ConeGeometry(0.05, 0.08, 3), fishM[i % 2], f); tl.rotation.x = -Math.PI / 2; tl.position.z = -0.12; tl.scale.x = 0.3;
    const ey = M(new THREE.SphereGeometry(0.014, 8, 6), flat('#101010'), f, false); ey.position.set(0.03, 0.015, 0.06); const ey2 = ey.clone(); ey2.position.x = -0.03; f.add(ey2); scene.add(f); fish.push(f); }
  return { scene, sun, rocks, fish, placed,
    update(t, scatter = -1) { sway.forEach((s, i) => (s.rotation.z = (s.userData.r0 ??= s.rotation.z) + 0.12 * Math.sin(t * 1.6 + i)));
      shafts.update?.(t); dots.position.y = Math.sin(t * 0.3) * 0.1; dots.position.x = t * 0.03;
      fish.forEach((f, i) => { const sc = scatter >= 0 ? Math.min(1, Math.max(0, t - scatter)) : 0; const a = t * 0.5 + i * 0.7, r = 2.5 + (i % 3) * 0.3;
        f.position.set(Math.cos(a) * r + sc * Math.cos(i) * 6, 1.4 + 0.3 * Math.sin(i) + Math.sin(t * 2 + i) * 0.05 + sc * 2, -2.5 + Math.sin(a) * 1.2);
        f.rotation.set(sc * 3 * (i % 2 ? 1 : -1), -a + (sc > 0 ? 2 : 0), 0); }); } };
}
