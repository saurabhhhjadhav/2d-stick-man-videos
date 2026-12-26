// Showcase (?mod=naturedemo): BLIP's lake. Every render technique has a job, and a short directed clip.
//  t 0-5: five stills   ·   t 5-11: directed clip (BLIP jumps from the pier to a rock; crouch → leap → squash → antenna follow-through)
import * as THREE from 'three';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as N from './core/nature.js';
import * as CA from './core/cast.js';
import { jump, follow, focusLight, seg, easeInOut } from './core/direct.js';
import { noise3 } from './core/sdf.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const R = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const CLIP = { t0: 5, JUMP: 7.0 };   // the jump starts at 7.0 (crouch), takeoff 7.28, landing 7.83

export function buildShots(E) {
  const S = [], cam = camera(32); cam.near = 0.05; cam.far = 1600; cam.updateProjectionMatrix(); let BL = () => {};
  const LOOK = { aperture: 0.00035, maxblur: 0.004, bloom: 0.07, bloomThreshold: 0.92, vignette: 0.55, warm: 0.04, grain: 0.01, exposure: 1.08, sat: 1.1, con: 1.1, lift: -0.015, ao: 0.6 };
  const shoot = (pos, look, fov = 32, x = {}) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.copy(pos); cam.lookAt(look); E.render(scene, cam, { ...LOOK, focus: pos.distanceTo(look), ...x }); BL(); };
  const add = (id, at, draw) => S.push({ id, at, draw });

  // ── scene: golden-hour lake under a cliff with a waterfall ──
  const scene = new THREE.Scene(); scene.background = D.gradTex([[0, '#7FA8DE'], [0.45, '#F2C08A'], [0.7, '#F8DBA8'], [1, '#FBEBCB']]);
  scene.environment = E.envMap; scene.environmentIntensity = 0.25; scene.fog = new THREE.Fog('#E8C49A', 30, 120);
  const sunDir = V3(-7, 6, 4); const sun = N.bounceLights(scene, { sky: '#C9DAF0', ground: '#4E6E2E', water: '#3F9A94', sunCol: '#FFC98A', sunPos: [sunDir.x, sunDir.y, sunDir.z], box: 11 }); sun.intensity = 3.2;
  scene.children.filter((o) => o.isHemisphereLight).forEach((h) => (h.intensity = 0.6));    // the world stays a little dim…
  const key = focusLight(scene, { pos: [3.5, 4.5, 3.5], intensity: 60 });                       // …one warm glow on the hero
  // ground with a lake basin (displacement) + splatted grass / dirt path / moss
  const LC = V3(0, 0, -5.5), lakeR = (x, z) => { const a = Math.atan2(z - LC.z, x - LC.x); return 6.2 * (1 + 0.12 * noise3(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 3)); };
  const gGeo = new THREE.PlaneGeometry(90, 90, 220, 220); gGeo.rotateX(-Math.PI / 2); const gp = gGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), e = Math.hypot((x - LC.x) / 1.25, z - LC.z) / lakeR(x, z);
    gp.setY(i, -0.9 * (1 - Math.min(1, Math.max(0, (e - 0.75) / 0.25))) + 0.12 * noise3(x * 0.3, z * 0.3, 1) * Math.min(1, Math.max(0, e - 1))); }
  gGeo.computeVertexNormals(); const ground = new THREE.Mesh(gGeo, N.groundMat()); ground.receiveShadow = true; scene.add(ground);
  const water = N.lakeWater(30, 24, { tint: '#3E9C93', deep: '#1B5A62', flow: [0.06, 0.03] }); water.position.set(0, -0.04, -6); scene.add(water);
  // cliff + waterfall + cliff-top trees
  const rockM = N.rockMat({ stone: '#B8AE9C', moss: '#5C8A3A', mossAmt: 0.8 });
  const cliff = new THREE.Mesh(N.cliffGeo(60, 6.5, 5, 1.6), rockM); cliff.position.set(0, 2.2, -13.6); cliff.receiveShadow = cliff.castShadow = true; scene.add(cliff);
  const fall = N.waterfall(2.2, 5.3, K.softDot()); fall.group.position.set(2.6, -0.05, -11.7); scene.add(fall.group);
  // rocks along the shore (Poisson-disc), half sunk; ferns on the banks (Poisson-disc)
  const rocks = N.poisson(34, 22, 1.6, 4, (x, z) => { const X = x - 17, Z = z - 17; const e = Math.hypot(X / 1.25, Z - LC.z) / lakeR(X, Z); return e > 0.92 && e < 1.25; });
  rocks.forEach(([x, z], i) => { const r = new THREE.Mesh(N.rockGeo(0.35 + R(i) * 0.55, i + 1), rockM); r.position.set(x - 17, -0.1, z - 17); r.rotation.y = R(i + 3) * 6; r.castShadow = r.receiveShadow = true; scene.add(r); });
  const stepRock = new THREE.Mesh(N.rockGeo(0.55, 42, { rough: 0.18 }), rockM); stepRock.position.set(0.4, -0.2, -4.9); stepRock.scale.set(1.1, 0.75, 1); stepRock.castShadow = stepRock.receiveShadow = true; scene.add(stepRock);
  const ferns = N.poisson(30, 20, 0.9, 7, (x, z) => { const X = x - 15, Z = z - 12; const e = Math.hypot(X / 1.25, Z - LC.z) / lakeR(X, Z); return e > 1.05 && e < 1.9 && Math.abs(X + 1.0) > 1.0; });
  ferns.forEach(([x, z], i) => { const f = N.fern(i + 1, 0.55 + R(i) * 0.5, sunDir); f.position.set(x - 15, 0, z - 12); scene.add(f); });
  // fractal trees: two groves + the cliff top
  [[-7.5, -3], [-9.5, -7], [-6, -9.5], [7.5, -2.5], [9.5, -6.5], [6.4, -10], [-11, -1], [11.5, -1.5]].forEach(([x, z], i) => { const t = N.fractalTree(i + 3, { height: 4.2 + R(i) * 2, depth: 5, leafSize: 0.42, sun: sunDir }); t.position.set(x, 0, z); t.rotation.y = R(i + 9) * 6; scene.add(t); });
  for (let i = 0; i < 9; i++) { const t = N.fractalTree(i + 30, { height: 3.5 + R(i) * 1.5, depth: 4, sun: sunDir }); t.position.set(-16 + i * 4, 5.2, -15.2 - R(i) * 1.5); scene.add(t); }
  // the pier: planks with wood grain + edge wear, posts, side beams
  const pier = new THREE.Group(); scene.add(pier); pier.position.set(-1.0, 0, 0);
  for (let i = 0; i < 16; i++) { const half = [0.7, 0.03, 0.11], pl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.22), N.woodMat(half, { tone: ['#8A5A34', '#7E5230', '#94643C'][i % 3], seed: i * 3.1 }));
    pl.position.set((R(i) - 0.5) * 0.05, 0.34, 1.2 - i * 0.26); pl.rotation.y = (R(i + 5) - 0.5) * 0.04; pl.castShadow = pl.receiveShadow = true; pier.add(pl); }
  for (const s of [-1, 1]) { const bm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 4.3), N.woodMat([0.05, 0.06, 2.15], { tone: '#5E3E24', seed: s * 7 })); bm.position.set(s * 0.6, 0.25, -0.75); bm.castShadow = true; pier.add(bm);
    for (let j = 0; j < 4; j++) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.5, 12), N.barkMat('#5A3C24')); po.position.set(s * 0.66, -0.15, 1.1 - j * 1.35); po.castShadow = true; pier.add(po); } }
  // the cast
  const blip = CA.makeBlip(), gulp = CA.makeGulp(), peb = CA.makePebbo(); [blip, gulp, peb].forEach((c) => scene.add(c.group));
  blip.group.scale.setScalar(0.8); gulp.group.scale.setScalar(0.75); peb.group.scale.setScalar(1.3);
  gulp.group.position.set(-1.4, 0.37, -0.4); gulp.group.rotation.y = 0.6; peb.group.position.set(-1.3, 0.37, -1.7); peb.group.rotation.y = 0.5;
  // sun shafts through the left grove (thin, low strength: no milky haze)
  const shafts = N.sunShafts(5, { len: 16, strength: 0.06 }); shafts.position.set(-7, 6, -6); shafts.lookAt(sunDir.clone().multiplyScalar(-1)); shafts.rotateX(Math.PI / 2); scene.add(shafts);
  // pollen in the warm light (particles)
  const pollen = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: K.softDot(), size: 0.05, color: '#FFE9B0', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  pollen.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 3), 3)); pollen.frustumCulled = false; scene.add(pollen);
  const splash = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: K.softDot(), size: 0.09, color: '#FFFFFF', transparent: true, opacity: 0.9, depthWrite: false }));
  splash.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3)); splash.frustumCulled = false; scene.add(splash);
  const tick = (t) => { water.setTime(t); fall.update(t);
    const a = pollen.geometry.attributes.position.array; for (let i = 0; i < 160; i++) { a[i * 3] = -3 + R(i) * 6 + Math.sin(t * 0.4 + i) * 0.3; a[i * 3 + 1] = 0.4 + R(i + 1) * 2.5 + Math.sin(t * 0.6 + i * 2) * 0.15; a[i * 3 + 2] = -4 + R(i + 2) * 6; } pollen.geometry.attributes.position.needsUpdate = true; };
  const blipAt = (x, y, z, ry) => { blip.group.position.set(x, y, z); blip.group.rotation.set(0, ry, 0); key.setTarget(V3(x, y + 0.5, z)); };

  // ── five stills ──
  add('wide', 0, (lt, d, t) => { tick(2.0); blipAt(-0.95, 0.37, -2.4, 0.3); blip.pose(1, 1, 2); blip.expr(0, 0.1, 0.6); gulp.expr(0.2, 0.1, 0.4); peb.expr(0, 0, 1);
    shoot(V3(3.4, 1.9, 5.8), V3(-0.6, 1.5, -4.5), 40); });
  add('pier', 1, (lt, d, t) => { tick(3.0); blipAt(-0.95, 0.37, -2.4, 0.3); blip.pose(1, 1, 3); blip.expr(0, 0.1, 0.6);
    shoot(V3(1.9, 1.25, 2.2), V3(-1.0, 0.7, -1.4), 34, { aperture: 0.0006 }); });
  add('falls', 2, (lt, d, t) => { tick(4.0); shoot(V3(5.6, 1.4, -3.5), V3(2.4, 2.2, -11.8), 40); });
  add('mirror', 3, (lt, d, t) => { tick(5.0); blipAt(-0.95, 0.37, -2.4, 0.3); shoot(V3(1.3, 0.32, -1.2), V3(-0.6, 1.3, -11), 40); });
  add('grove', 4, (lt, d, t) => { tick(6.0); shoot(V3(-4.6, 1.2, 1.8), V3(-7.5, 2.2, -5.5), 38); });

  // ── directed clip, 6 s: BLIP walks to the end of the pier, looks, beat of silence, crouch, leap, lands on the rock ──
  const J0 = CLIP.JUMP, start = V3(-0.95, 0.37, -0.2), edge = V3(-0.95, 0.37, -2.6), rockTop = V3(0.4, 0.15, -4.9);
  add('clip', CLIP.t0, (lt, d, t) => { tick(t);
    let p, ry = 0.0, bob = 0, sq = 1, st = 1, tilt = 0;
    if (t < 6.4) { const k = easeInOut(seg(t, CLIP.t0 + 0.2, 6.4)); p = start.clone().lerp(edge, k); const ph = (t - CLIP.t0) * 9; bob = Math.abs(Math.sin(ph)) * 0.04 * (k < 1 ? 1 : 0); ry = Math.PI; }
    else if (t < J0) { p = edge.clone(); ry = Math.PI - 0.53 * easeInOut(seg(t, 6.45, 6.75)); }          // stops, turns to look at the rock
    else { const J = jump(t, { t0: J0, crouch: 0.28, air: 0.55, height: 0.9, dist: 1 }); const k = J.x; p = edge.clone().lerp(rockTop, k); p.y += J.y; sq = J.squash; st = J.stretch; tilt = J.tilt; ry = Math.PI - 0.53 - (Math.PI / 2 - 0.53) * easeInOut(seg(t, 8.45, 9.05)); }
    blipAt(p.x, p.y + bob, p.z, ry); blip.body.scale.set(sq, st, sq); blip.body.rotation.x = tilt;
    // follow-through: antenna + bulb wobble after every footstep, the takeoff and the landing
    const J = jump(t, { t0: J0 }); const [tk, tl] = J.contacts;
    const wob = follow(t, tk, { amp: 0.5, freq: 16, damp: 4 }) - follow(t, tl, { amp: 0.8, freq: 14, damp: 3.2 }) + (t < 6.4 ? 0.12 * Math.sin((t - CLIP.t0) * 18) : 0) + follow(t, 6.4, { amp: 0.3, freq: 12, damp: 4 });
    blip.ant.rotation.z = wob * 0.35; blip.ant.rotation.x = -wob * 0.2;
    blip.pose(0, t > tl + 0.15 ? 1 : 0.35 + 0.65 * seg(t, 6.4, 6.6) * (t < J0 ? 1 : 0), t); blip.expr(t > J0 && t < tl ? 0.6 : 0, t > J0 - 0.3 && t < J0 ? 0.35 : 0.1, t > tl ? 0.8 : 0.3);
    peb.expr(0, 0, t > tl ? 1 : 0.4); peb.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (t > tl ? 0.2 + 0.25 * Math.sin(t * 14) : 0.9)));
    // landing splash
    const b = t - tl; const sa = splash.geometry.attributes.position.array;
    for (let i = 0; i < 120; i++) { if (b < 0 || b > 0.8) { sa[i * 3 + 1] = -99; continue; } const an = R(i) * 6.28, v = 0.8 + R(i + 1) * 1.6; sa[i * 3] = rockTop.x + Math.cos(an) * v * b; sa[i * 3 + 1] = 0.05 + R(i + 2) * 1.8 * b - 4 * b * b; sa[i * 3 + 2] = rockTop.z + Math.sin(an) * v * b; }
    splash.geometry.attributes.position.needsUpdate = true;
    // side-on camera that follows BLIP (look target eased toward him, so the frame never loses the hero)
    const bp = blip.group.position, look = V3(lerp(-0.7, bp.x, 0.75), 0.75 + 0.5 * Math.max(0, bp.y - 0.37), lerp(-2.6, bp.z, 0.75));
    shoot(V3(3.4, 1.45, -0.6 - 0.8 * easeInOut(seg(t, 6.4, 8.4))), look, 40, { aperture: 0.0004 }); });
  function lerp(a, b, k) { return a + (b - a) * k; }
  return { shots: S.map((s) => ({ id: s.id, at: s.at, draw: (lt, d, t, blit) => { BL = blit; s.draw(lt, d, t); } })), cues: [] };
}
const lerp3 = (a, b, k) => a.clone().lerp(b, k);
