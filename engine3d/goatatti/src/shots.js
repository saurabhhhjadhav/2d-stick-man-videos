// "If a goat ate only grass all day…" → GOATATTI. 18.2 s, timed to the fast voice mix. Wide/medium shots only.
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { pill } from './core/look2d.js';
import * as K from './core/bug.js';
import * as Gt from './core/goat.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const SCREAM = 12.6, STU = 14.55, SHARE = 16.9;

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o);
  const cam = camera(30);
  const SLOOK = { exposure: 0.86, sat: 1.1, con: 1.1, lift: -0.015 };
  const LOOK = { aperture: 0.0008, maxblur: 0.004, bloom: 0.08, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.92, sat: 1.1, con: 1.1, lift: -0.015 };
  const G = K.garden(E), ST = K.studio(E), F = Gt.farm(G.scene);
  const gt = Gt.makeGoat(); G.scene.add(gt.group);
  const gs = Gt.makeGoat(); gs.group.scale.setScalar(1.15); gs.group.position.y = ST.TOP; ST.scene.add(gs.group);
  const human = Gt.makeHuman(); human.position.set(0.15, 0, 2.0); ST.scene.add(human);
  const fanH = Gt.visionFan(120, 1.0, '#5AA9FF'); fanH.rotation.y = Math.PI; fanH.position.set(0.15, 1.3, 2.05); ST.scene.add(fanH);
  const fanG = Gt.visionFan(320, 1.75, '#FFD43B'); fanG.rotation.y = Math.PI; fanG.position.set(0, ST.TOP + 0.1, -0.9); ST.scene.add(fanG);
  const tuft = new THREE.Group(); for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.16, 4), new THREE.MeshStandardMaterial({ color: '#4FA82E' })); c.position.set((rnd(i) - 0.5) * 0.18, ST.TOP + 0.08 + 0.08, 0.62 + (rnd(i + 3) - 0.5) * 0.12); c.rotation.z = (rnd(i + 5) - 0.5) * 0.6; tuft.add(c); } ST.scene.add(tuft);
  const dot = K.softDot();
  const mkPts = (n, size, color, scene, blend = THREE.NormalBlending) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: 0.9, depthWrite: false, blending: blend })); p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; scene.add(p); return p; };
  const bits = mkPts(60, 0.05, '#5DBB34', G.scene), sparkG = mkPts(80, 0.07, '#C9FF8A', G.scene, THREE.AdditiveBlending), feathers = mkPts(40, 0.09, '#FFFFFF', G.scene);
  const fire = mkPts(120, 0.16, '#FF9A2E', G.scene, THREE.AdditiveBlending), smoke = mkPts(240, 1.1, '#D6D6D6', G.scene), dirt = mkPts(120, 0.09, '#6E4A2C', G.scene);
  const kidT = Gt.makeGoat(); kidT.pose(0, 0); kidT.tongueOut(0);
  const crowd = [0.07, 0.16].map((sv, i) => { const g = kidT.group.clone(true); g.scale.setScalar(0.38); g.visible = false; G.scene.add(g); return { g, sv, side: i % 2 ? 1 : -1, off: 0.75 + 0.2 * rnd(i + 30) }; });
  const g3 = (o) => { o.updateMatrixWorld(true); return o; };
  const burst = (pts, c, t0, t, n = 80, sp = 1.2, up = 0.9, grav = 1.2) => { const a = pts.geometry.attributes.position.array, dt = t - t0; pts.visible = dt > 0 && dt < 1.4; for (let i = 0; i < n; i++) { const d = V3(rnd(i) - 0.5, rnd(i + 3) * up, rnd(i + 7) - 0.5).normalize(); const r = sp * eo(clamp(dt / 1.0)) * (0.5 + rnd(i + 9)); a[i * 3] = c.x + d.x * r; a[i * 3 + 1] = Math.max(0.02, c.y + d.y * r - grav * dt * dt); a[i * 3 + 2] = c.z + d.z * r; } pts.geometry.attributes.position.needsUpdate = true; pts.material.opacity = 0.95 * (1 - clamp((dt - 0.7) / 0.6)); };
  const GP = V3(0, 0, 0.45);                                     // goat's spot on the farm
  const resetG = () => { gt.group.position.copy(GP); gt.group.rotation.set(0, 0, 0); gt.body.rotation.set(0, 0, 0); gt.body.position.set(0, 0, 0); gt.group.visible = true;
    gt.pose(0, 0); gt.green(1); gt.swallowed(0); gt.tongueOut(0); gt.setCar(0); gt.furM.emissive.set('#000'); gt.eyes.forEach((e) => e.scale.setScalar(1));
    F.tyres.forEach((t, i) => { t.visible = true; t.position.set(0.85, 0.075 + i * 0.15, 0.9); t.scale.setScalar(1); t.rotation.set(Math.PI / 2, 0, 0); });
    F.chickens.forEach((c) => { c.g.position.copy(c.home); c.g.rotation.set(0, c.rot, 0); c.hd.rotation.set(0, 0, 0); c.g.visible = true; }); F.tractor.rotation.set(0, 0.6, 0);
    bits.visible = sparkG.visible = feathers.visible = fire.visible = smoke.visible = dirt.visible = false; crowd.forEach((c) => (c.g.visible = false)); };
  const resetS = () => { gs.group.position.set(0, ST.TOP, 0); gs.group.rotation.set(0, 0, 0); gs.pose(0, 0); gs.green(0); human.visible = fanH.visible = fanG.visible = false; tuft.visible = false; };
  const peck = (t) => F.chickens.forEach((c, i) => { c.hd.rotation.x = 0.7 * Math.max(0, Math.sin(t * 5 + i * 2)) ** 4; });
  const render = (scene, f, x = {}) => E.render(scene, cam, { ...LOOK, focus: cam.position.distanceTo(f), ...x });
  const toScreen = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * 1080, (1 - p.y) / 2 * 1920]; };
  /** magnifier bubble with a goat eye: the eye socket tilts with the head (tilt), the rectangular pupil stays level */
  const bubble = (cx, cy, k, tilt, target, levelLabel = false) => {
    if (k <= 0) return; const r = 175 * eob(clamp(k));
    if (target) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(target[0], target[1]); ctx.lineTo(cx - r * 0.7 * Math.sign(cx - target[0] || 1), cy + r * 0.5); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(target[0], target[1], 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.translate(cx, cy); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = '#F3EFE6'; ctx.fill(); ctx.clip();
    ctx.save(); ctx.rotate(tilt); ctx.fillStyle = '#E7E1D3'; for (let i = -6; i <= 6; i++) { ctx.fillRect(-r, i * r * 0.18, 2 * r, r * 0.05); }
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.72, r * 0.5, 0, 0, Math.PI * 2); ctx.fillStyle = '#2A2420'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.64, r * 0.43, 0, 0, Math.PI * 2); ctx.fillStyle = '#E0A331'; ctx.fill();
    const gr = ctx.createRadialGradient(-r * 0.15, -r * 0.15, 0, 0, 0, r * 0.6); gr.addColorStop(0, 'rgba(255,240,180,0.7)'); gr.addColorStop(1, 'rgba(160,90,10,0.5)'); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
    ctx.fillStyle = '#0E0A08'; ctx.beginPath(); ctx.roundRect(-r * 0.42, -r * 0.1, r * 0.84, r * 0.2, r * 0.06); ctx.fill();            // level pupil
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(r * 0.22, -r * 0.2, r * 0.07, 0, Math.PI * 2); ctx.fill();
    if (levelLabel) { ctx.strokeStyle = '#FFD43B'; ctx.lineWidth = 6; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke(); }
    ctx.restore(); ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  };
  const flash = (k) => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(255,255,255,${k})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const pun = (txt, k, t, y = 1440, size = 178) => {
    if (k <= 0) return; const sh = 6 * Math.sin(t * 70) * clamp(1.2 - k * 0.2);
    ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#0F3A12'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#F4FFD0'); gr.addColorStop(0.5, '#8CE04A'); gr.addColorStop(1, '#2E9E2E'); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore();
  };

  // S01 · wide farm: a white goat wanders in and grazes; chickens peck, butterflies, tractor and tyre stack in the back
  add({ id: 'S01', at: 0, note: 'wide farm: white goat walks in, starts grazing; chickens, butterflies, tractor, tyres', draw(lt, d, t, blit) {
    resetG(); gt.green(0); const k = clamp(t / 0.8); gt.group.position.copy(lerpV(V3(-0.9, 0, -0.2), GP, eo(k))); gt.group.rotation.y = 0.9 - 0.5 * k; gt.pose(t * 11, 1 - k, eio(clamp((t - 0.75) / 0.3)), t > 1 ? t : 0);
    peck(t); Gt.flyButterflies(F.butterflies, t);
    cam.position.copy(lerpV(V3(1.6, 1.7, 6.3), V3(1.3, 1.55, 5.7), eio(lt / d))); const f = V3(-0.1, 0.45, 0.4); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S02 · medium-wide: munching grass non-stop (bits fly); green wave on "turn"; a chicken does a double-take on "green?"
  add({ id: 'S02', at: Wd('grass', 0) - 0.04, note: 'goat grazes, grass bits fly; turns green on "turn"; chicken double-take', draw(lt, d, t, blit) {
    resetG(); gt.group.rotation.y = 0.4; const T0 = Wd('turn', 0), Gn = Wd('green?', 0); const up = clamp((t - Gn + 0.1) / 0.25);
    gt.green(eio(clamp((t - T0) / 0.35))); gt.pose(0, 0, (1 - up) * (0.7 + 0.3 * Math.sin(t * 6)), t < Gn ? t : 0, [0, up * 0.15]);
    g3(gt.group); burst(bits, gt.head.getWorldPosition(new THREE.Vector3()), 1.3 + Math.floor((t - 1.3) / 0.45) * 0.45, t, 60, 0.35, 1.4, 1.5); burst(sparkG, V3(0, 0.6, 0.45), T0 + 0.25, t, 80, 0.9);
    peck(t); Gt.flyButterflies(F.butterflies, t); const c = F.chickens[0]; if (t > Gn) { const q = clamp((t - Gn) / 0.12); c.hd.rotation.set(0, 0.9 * q - 0.4 * clamp((t - Gn - 0.25) / 0.1), 0); c.g.position.y = 0.06 * Math.sin(Math.PI * clamp((t - Gn - 0.25) / 0.2)); }
    cam.position.copy(lerpV(V3(1.4, 1.25, 4.6), V3(1.2, 1.1, 4.0), eio(lt / d))); const f = V3(-0.2, 0.5, 0.5); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S03 · "You see, goats have rectangular pupils," : whole goat on the pedestal; magnifier bubble on its eye
  add({ id: 'S03', at: L(1) - 0.06, note: 'medium studio: whole goat on pedestal; magnifier bubble shows the rectangle pupil; pill', draw(lt, d, t, blit) {
    resetS(); gs.group.rotation.y = 0.55; gs.pose(0, 0, 0, 0, [0.1, 0]);
    cam.position.copy(lerpV(V3(0.2, 2.0, 7.6), V3(0.2, 1.95, 6.9), eio(lt / d))); const f = V3(0, ST.TOP + 0.65, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    const R = Wd('rectangular', 1); g3(gs.group); const e = toScreen(gs.eyes[1].getWorldPosition(new THREE.Vector3()));
    bubble(780, 560, seg(t, R - 0.1, R + 0.2), 0, e); pill('RECTANGLE PUPILS', 540, 300, 1.05 * eob(seg(t, Wd('pupils,', 1) - 0.15, Wd('pupils,', 1) + 0.15)), '#FFD43B');
  } });
  // S04 · "so they can see almost all the way around them," : high wide studio; human 120° fan vs goat 320° fan
  add({ id: 'S04', at: L(2) - 0.06, note: 'high wide studio: human figure with 120° fan vs goat 320° fan, labels', draw(lt, d, t, blit) {
    resetS(); human.visible = fanH.visible = fanG.visible = true; gs.group.position.z = -0.9; gs.pose(0, 0, 0, 0, [0, 0]);
    const kh = eo(clamp((t - L(2) - 0.05) / 0.4)), kg = eo(clamp((t - Wd('almost', 2) + 0.05) / 0.7)); fanH.scale.setScalar(Math.max(0.001, kh)); fanG.scale.setScalar(Math.max(0.001, kg)); fanG.rotation.y = Math.PI + (1 - kg) * 0;
    cam.position.copy(lerpV(V3(0.7, 4.6, 9.0), V3(0.6, 4.3, 8.4), eio(lt / d))); const f = V3(0, 0.75, 0.35); cam.lookAt(f); render(ST.scene, f, { ...SLOOK, aperture: 0.0004 }); blit();
    const ph = toScreen(V3(0.15, 1.95, 2.0)), pg = toScreen(V3(0, 2.35, -0.9));
    pill('YOU: 120°', ph[0] - 250, ph[1] + 170, 0.95 * eob(seg(t, L(2), L(2) + 0.3)), '#8FC8FF'); pill('GOAT: 320°', pg[0], pg[1] - 10, 1.05 * eob(seg(t, Wd('around', 2) - 0.1, Wd('around', 2) + 0.2)), '#FFD43B');
  } });
  // S05 · "and when they eat, their eyes rotate to stay level." : goat lowers its head to a grass tuft; bubble shows the pupil staying level
  add({ id: 'S05', at: L(3) - 0.06, note: 'medium studio: goat grazes a tuft on the pedestal; bubble: socket tilts, pupil stays level; pill', draw(lt, d, t, blit) {
    resetS(); tuft.visible = true; gs.group.rotation.y = 0.3; const gz = eio(clamp((t - Wd('eat,', 3) + 0.2) / 0.5)); gs.pose(0, 0, gz, t > Wd('eat,', 3) ? t : 0, [0, 0]);
    cam.position.copy(lerpV(V3(0.4, 1.9, 7.3), V3(0.35, 1.85, 6.7), eio(lt / d))); const f = V3(0.1, ST.TOP + 0.55, 0.2); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    g3(gs.group); const e = toScreen(gs.eyes[1].getWorldPosition(new THREE.Vector3()));
    const tilt = 0.95 * gz * Math.sin(Math.min(1, (t - Wd('rotate', 3)) * 3 + 1) * Math.PI / 2) * 0.8;
    bubble(790, 560, seg(t, L(3) + 0.1, L(3) + 0.4), tilt, e, t > Wd('rotate', 3)); pill('PUPILS STAY LEVEL', 540, 300, 1.05 * eob(seg(t, Wd('rotate', 3), Wd('rotate', 3) + 0.3)), '#FFD43B');
  } });
  // S06 · "So if a goat eats four car tires," : wide farm; the goat gobbles the 4 tyres one by one, belly grows, chickens flee
  const EAT = () => [Wd('eats', 4), Wd('four', 4), Wd('car', 4), Wd('tires,', 4)];
  add({ id: 'S06', at: L(4) - 0.06, note: 'wide farm: goat gulps 4 tyres one by one (belly grows each time); chickens run off', draw(lt, d, t, blit) {
    resetG(); gt.group.rotation.y = 1.05; const ts = EAT(); let n = 0; g3(gt.group); const mouth = gt.head.getWorldPosition(new THREE.Vector3()).add(V3(0.1, -0.05, 0.05));
    F.tyres.forEach((ty, i) => { const k = clamp((t - ts[3 - i] + 0.25) / 0.3); if (k > 0) { ty.position.copy(lerpV(V3(0.85, 0.075 + i * 0.15, 0.9), mouth, eio(k))); ty.position.y += 0.2 * Math.sin(Math.PI * k); ty.rotation.set(Math.PI / 2 + k * 5, k * 3, 0); ty.scale.setScalar(Math.max(0.001, 1 - 0.7 * k)); ty.visible = k < 1; if (k >= 1) n++; } });
    const gulp = ts.some((x) => t > x && t < x + 0.15); gt.swallowed(n); gt.pose(0, 0, 0, gulp ? t : 0, [0.3, -0.1]); gt.head.scale.setScalar(1 + (gulp ? 0.08 : 0));
    F.chickens.forEach((c, i) => { const r = clamp((t - ts[1] - i * 0.1) / 1.2); const dir = c.home.clone().sub(GP).setY(0).normalize(); c.g.position.copy(c.home).addScaledVector(dir, 2.5 * r); c.g.position.y = 0.05 * Math.abs(Math.sin(t * 25)) * (r > 0 && r < 1 ? 1 : 0); c.g.rotation.y = Math.atan2(dir.x, dir.z); });
    Gt.flyButterflies(F.butterflies, t);
    cam.position.copy(lerpV(V3(2.2, 1.7, 5.9), V3(1.9, 1.55, 5.3), eio(lt / d))); const f = V3(0.35, 0.5, 0.6); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S07 · "it becomes a…" : medium: the round-bellied green goat trembles and glows, eyes wide
  add({ id: 'S07', at: Wd('it', 4) - 0.06, note: 'medium farm: goat trembles + glows, eyes widen', draw(lt, d, t, blit) {
    resetG(); F.tyres.forEach((x) => (x.visible = false)); F.chickens.forEach((c) => (c.g.visible = false)); gt.group.rotation.y = 0.3; gt.swallowed(4); const k = clamp(lt / d);
    gt.body.position.x = Math.sin(t * 60) * 0.012 * k; gt.pose(0, 0, 0, 0, [0, 0.15]); gt.furM.emissive.set('#FFB21A'); gt.furM.emissiveIntensity = 0.3 * k * (0.7 + 0.3 * Math.sin(t * 30)); gt.eyes.forEach((e) => e.scale.setScalar(1 + 0.25 * k));
    cam.position.copy(lerpV(V3(0.9, 1.45, 4.9), V3(0.7, 1.35, 4.3), eio(k))); const f = V3(0, 0.7, 0.45); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S08 · "GOATATTI!" → "STUTUTUTU!" : one continuous medium-wide shot. Flash, 0.4 s morph (tyres → wheels, horns → wing),
  // burnout under the scream, LAUNCH with body recoil + tongue flapping, smoke + dirt, 2 kids blasted, tractor wobbles, share line.
  const PATH = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(-0.3, 0, 1.0), V3(-1.6, 0, 1.9), V3(-3.6, 0, 1.4), V3(-5.2, 0, -1.0), V3(-5.0, 0, -5.0), V3(-2.0, 0, -9.0)].map((p) => p.add(GP)));
  const BURN = 0.45, L0 = 0.42, u = (lt) => (lt < L0 + BURN ? 0 : clamp(((lt - L0 - BURN) / 2.8) ** 1.6));
  add({ id: 'S08', at: SCREAM - 0.05, note: 'flash, morph, burnout, launch with recoil + tongue, smoke, kids fly, tractor wobble; GOATATTI + STUTUTU text', draw(lt, d, t, blit) {
    resetG(); F.tyres.forEach((x) => (x.visible = false)); F.chickens.forEach((c) => (c.g.visible = false)); const k = clamp((t - SCREAM) / 0.42);
    gt.setCar(k, t, t * (lt > L0 ? 40 : 6)); gt.eyes.forEach((e) => e.scale.setScalar(1.15)); gt.pose(0, 0, 0, 0, [0, 0.1]); gt.setCar(k, t, t * (lt > L0 ? 40 : 6));
    gt.furM.emissive.set('#FFB21A'); gt.furM.emissiveIntensity = 0.3 * (1 - k);
    const s = u(lt), p = PATH.getPointAt(s), ah = PATH.getPointAt(Math.min(1, s + 0.01)).sub(p).normalize(), LT = L0 + BURN, dl = lt - LT;
    gt.group.position.copy(p); gt.group.rotation.set(0, s > 0 ? Math.atan2(ah.x, ah.z) : 0.3, 0);
    if (lt > L0 && dl < 0) { gt.body.rotation.x = 0.04; gt.group.position.x += Math.sin(t * 90) * 0.01; }                                 // burnout: squat, shake
    if (dl > 0) { gt.body.rotation.x = -0.16 * Math.exp(-dl * 3.5) * Math.cos(dl * 11); gt.body.position.y += 0.04 * Math.exp(-dl * 3) * Math.abs(Math.sin(dl * 14)); gt.body.rotation.z = -0.1 * Math.sin(lt * 4); }   // launch recoil + suspension bounce
    gt.tongueOut(clamp(dl / 0.25), t);
    gt.group.visible = s < 0.999; g3(gt.group); burst(sparkG, V3(0, 0.45, 0).add(GP), SCREAM, t, 80, 1.4);
    smoke.visible = lt > L0; const sa = smoke.geometry.attributes.position.array;
    for (let i = 0; i < 240; i++) { const te = L0 + 2.6 * (i / 240) ** 1.8, age = lt - te; if (age < 0) { sa[i * 3 + 1] = -50; continue; }
      const q = PATH.getPointAt(u(te)); sa[i * 3] = q.x + (rnd(i) - 0.5) * (0.3 + age * 0.9); sa[i * 3 + 1] = 0.12 + age * 0.32 + rnd(i + 2) * 0.15; sa[i * 3 + 2] = q.z + (rnd(i + 5) - 0.5) * (0.3 + age * 0.9); }
    smoke.geometry.attributes.position.needsUpdate = true; smoke.material.opacity = 0.72;
    burst(dirt, GP.clone().add(V3(0, 0.05, -0.3)), SCREAM + LT, t, 120, 1.1, 1.5, 2.0);
    fire.visible = s > 0; const fa = fire.geometry.attributes.position.array;
    for (let i = 0; i < 120; i++) { const age = i * 0.006, q = PATH.getPointAt(u(Math.max(0, lt - age))), back = ah.clone().multiplyScalar(-0.95); fa[i * 3] = q.x + back.x + (rnd(i) - 0.5) * 0.08; fa[i * 3 + 1] = 0.3 + (rnd(i + 1) - 0.5) * 0.08; fa[i * 3 + 2] = q.z + back.z + (rnd(i + 4) - 0.5) * 0.08; }
    fire.geometry.attributes.position.needsUpdate = true; fire.material.opacity = 0.85 * (1 - clamp((lt - 3) / 1));
    crowd.forEach((c, i) => { c.g.visible = true; const base = PATH.getPointAt(c.sv), tg = PATH.getTangentAt(c.sv), nrm = V3(tg.z, 0, -tg.x).multiplyScalar(c.side);
      const pos = base.clone().addScaledVector(nrm, c.off), th = LT + 2.8 * c.sv ** (1 / 1.6), dt = lt - th;
      c.g.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z) + 0.5 * c.side, 0); c.g.position.copy(pos);
      if (dt > 0) { const v = nrm.clone().multiplyScalar(1.0 + 0.6 * rnd(i)).addScaledVector(tg, -0.8 - 0.5 * rnd(i + 4)); c.g.position.addScaledVector(v, dt); c.g.position.y = Math.max(0, (4.6 + 1.0 * rnd(i + 8)) * dt - 4.9 * dt * dt); c.g.rotation.x = dt * (9 + 4 * rnd(i + 1)); c.g.rotation.z = dt * 7 * c.side; }
      if (i === 0) burst(feathers, pos.clone().add(V3(0, 0.3, 0)), SCREAM + th, t, 40, 0.8, 1.2, 0.4); });
    const tw = lt - LT - 0.3; F.tractor.rotation.z = tw > 0 ? 0.08 * Math.exp(-tw * 3) * Math.sin(tw * 16) : 0;
    const sh = 0.03 * clamp(1 - lt / 1.4); cam.position.set(2.7, 1.45, 6.8).add(V3(Math.sin(t * 71) * sh, Math.cos(t * 67) * sh, 0));
    const f = lerpV(V3(0, 0.45, 0).add(GP), PATH.getPointAt(Math.min(s, 0.42)).add(V3(0, 0.45, 0)), 0.75); cam.lookAt(f); render(G.scene, f, { aperture: 0.0006 }); blit();
    flash(1 - clamp(lt / 0.25)); pun('GOATATTI!', seg(lt, 0.02, 0.22) * (1 - seg(t, STU - 0.12, STU)), t);
    const n = Math.min(8, 2 + Math.floor((t - STU) * 3)); if (t >= STU) pun('STU' + 'TU'.repeat(Math.max(0, n - 2)) + '!', seg(t, STU, STU + 0.2) * (1 - seg(t, SHARE - 0.2, SHARE)), t, 1440, 150);
    pill('Send this to your car-crazy friend', 540, 1440, 0.95 * eob(seg(t, SHARE, SHARE + 0.3)), '#FFFFFF', 'rgba(12,14,20,0.85)', 62);
  } });
  return { shots: S, cues: CUES };
}
