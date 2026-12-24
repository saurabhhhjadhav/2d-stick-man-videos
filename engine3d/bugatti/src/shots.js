// "If a beetle ate only gold…" → BUGATTI. 23.4 s, timed to the approved voice mix.
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { pill } from './core/look2d.js';
import * as K from './core/bug.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const RED_T = 11.28, SCREAM = 16.67, STU = 19.01;

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o);
  const cam = camera(30);
  const SLOOK = { exposure: 0.86, sat: 1.1, con: 1.1, lift: -0.015 };
  const LOOK = { aperture: 0.0009, maxblur: 0.004, bloom: 0.08, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.92, sat: 1.1, con: 1.1, lift: -0.015 };
  const G = K.garden(E), ST = K.studio(E);
  const bg = K.makeBeetle(); G.scene.add(bg.group);                                  // garden beetle
  const bs = K.makeBeetle(); bs.group.scale.setScalar(0.95); ST.scene.add(bs.group); bs.group.position.y = ST.TOP;   // pedestal beetle
  const coins = K.makeCoins(); coins.mesh.position.set(0, 0, 0.95); G.scene.add(coins.mesh);
  const turbo = K.makeTurbo(); G.scene.add(turbo.group);
  const dot = K.softDot();
  const mkPts = (n, size, color, scene, blend = THREE.NormalBlending) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: 0.9, depthWrite: false, blending: blend })); p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; scene.add(p); return p; };
  const sparkG = mkPts(80, 0.06, '#FFE58A', G.scene, THREE.AdditiveBlending), sparkS = mkPts(80, 0.07, '#FFE0F0', ST.scene, THREE.AdditiveBlending);
  const dust = mkPts(260, 0.32, '#E9DDC8', G.scene), fire = mkPts(120, 0.16, '#FF9A2E', G.scene, THREE.AdditiveBlending);
  const smoke = mkPts(240, 1.1, '#D6D6D6', G.scene); smoke.visible = false;
  const crowdT = K.makeBeetle(); crowdT.gold(0); crowdT.pose(0, 0); crowdT.setCar(0);
  const crowd = [0.05, 0.11].map((sv, i) => { const g = crowdT.group.clone(true); g.scale.setScalar(0.45); g.visible = false; G.scene.add(g); return { g, sv, side: i % 2 ? 1 : -1, off: 0.55 + 0.35 * rnd(i + 30) }; });
  const g3 = (o) => { o.updateMatrixWorld(true); return o; };
  const burst = (pts, c, t0, t, n = 80, sp = 1.2) => { const a = pts.geometry.attributes.position.array, dt = t - t0; pts.visible = dt > 0 && dt < 1.4; for (let i = 0; i < n; i++) { const d = V3(rnd(i) - 0.5, rnd(i + 3) * 0.9, rnd(i + 7) - 0.5).normalize(); const r = sp * eo(clamp(dt / 1.2)) * (0.5 + rnd(i + 9)); a[i * 3] = c.x + d.x * r; a[i * 3 + 1] = c.y + d.y * r - 0.3 * dt * dt; a[i * 3 + 2] = c.z + d.z * r; } pts.geometry.attributes.position.needsUpdate = true; pts.material.opacity = 0.9 * (1 - clamp((dt - 0.6) / 0.8)); };
  const resetG = () => { bg.open(0); bg.swallow(-1); bg.head.scale.setScalar(1); bg.body.scale.set(1, 1, 1); bg.group.position.set(0, 0, 0); bg.group.rotation.set(0, 0, 0); bg.body.rotation.set(0, 0, 0); bg.gold(1); bg.tint(0); bg.setXray(false); bg.setCar(0); bg.shellM.emissive.set('#000'); coins.mesh.visible = false; turbo.group.visible = false; sparkG.visible = dust.visible = fire.visible = smoke.visible = false; crowd.forEach((c) => (c.g.visible = false)); };
  const resetS = () => { bs.gold(1); bs.tint(0); bs.setXray(false); bs.setCar(0); sparkS.visible = false; };
  const render = (scene, f, x = {}) => E.render(scene, cam, { ...LOOK, focus: cam.position.distanceTo(f), ...x });
  const flash = (k) => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(255,255,255,${k})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const pun = (txt, k, t, y = 1440, size = 178) => {                                   // the big shouted car-name
    if (k <= 0) return; const sh = (1 - clamp(k)) * 0 + 6 * Math.sin(t * 70) * clamp(1.2 - k * 0.2);
    ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)) * 1; ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#3A1405'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#FFF27A'); gr.addColorStop(0.5, '#FFB21E'); gr.addColorStop(1, '#FF5A1A'); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore();
  };

  // S01 · wide: the beetle walks up to a heap of gold coins
  add({ id: 'S01', at: 0, note: 'sunny garden, beetle walks to a pile of gold coins', draw(lt, d, t, blit) {
    resetG(); bg.gold(0); coins.mesh.visible = true; coins.eat(0); const z = lerp(-0.6, 0, eo(clamp(lt / 0.9))); bg.group.position.z = z; bg.pose(lt * 12, 1 - clamp((lt - 0.8) / 0.3));
    cam.position.copy(lerpV(V3(3.2, 1.25, 5.0), V3(2.6, 1.0, 4.3), eio(lt / d))); const f = V3(0, 0.3, 0.45); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S02 · macro: munching gold
  add({ id: 'S02', at: 0.9, note: 'macro: beetle munches coins, they disappear; looks at camera on "gold?"', draw(lt, d, t, blit) {
    resetG(); coins.mesh.visible = true; coins.eat(clamp(lt / 1.6) * 0.6); const q = Wd('into', 0);
    const T0 = Wd('turn', 0), gk = eio(clamp((t - T0) / 0.75)); bg.gold(gk);
    bg.shellM.emissive.set('#FFC23A'); bg.shellM.emissiveIntensity = 0.55 * Math.sin(Math.PI * gk); bg.body.scale.setScalar(1 + 0.06 * Math.sin(Math.PI * gk));
    g3(bg.group); burst(sparkG, V3(0, 0.45, 0.1), T0 + 0.35, t, 80, 0.9); bg.pose(0, 0, t < q ? lt : 0, t > q ? [0.25, 0.15] : [0, -0.3]);
    cam.position.copy(lerpV(V3(1.15, 0.62, 2.7), V3(0.95, 0.55, 2.3), eio(lt / d))); const f = V3(0.02, 0.3, 0.75); cam.lookAt(f); render(G.scene, f, { aperture: 0.003 }); blit();
  } });
  // S03 · "You see," : the pedestal studio, the beetle turns on a white pedestal
  add({ id: 'S03', at: L(1) - 0.05, note: 'studio: beetle on a pedestal, turntable, camera rises', draw(lt, d, t, blit) {
    resetS(); bs.group.rotation.y = 0.6 + t * 0.55; bs.pose(0, 0);
    cam.position.copy(lerpV(V3(0, 1.55, 6.4), V3(0, 1.7, 5.4), eio(lt / d))); const f = V3(0, ST.TOP + 0.15, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
  } });
  // S04 · "the golden tortoise beetle can already change color" : shimmer, a flicker of red on "change"
  add({ id: 'S04', at: Wd('the', 1) - 0.05, note: 'closer turntable; shell flickers red on change', draw(lt, d, t, blit) {
    resetS(); bs.group.rotation.y = 0.6 + t * 0.55; const ch = Wd('change', 1); bs.tint(0.6 * Math.max(0, Math.sin(clamp((t - ch) / 0.6) * Math.PI)));
    cam.position.copy(lerpV(V3(0.8, 1.65, 4.8), V3(0.6, 1.55, 4.1), eio(lt / d))); const f = V3(0, ST.TOP + 0.25, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
  } });
  // S05 · x-ray: a wire cage and a glowing fluid layer that flows
  add({ id: 'S05', at: L(2) - 0.05, note: 'x-ray cage + flowing gold fluid layer; label', draw(lt, d, t, blit) {
    resetS(); bs.group.rotation.y = 0.9 + t * 0.4; bs.setXray(true, 0, t);
    cam.position.copy(lerpV(V3(1.0, 1.75, 4.1), V3(0.8, 1.65, 3.6), eio(lt / d))); const f = V3(0, ST.TOP + 0.3, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    const k = eob(seg(lt, 0.4, 0.75)); if (k > 0) pill('FLUID LAYER', 540, 560, 1.15 * k, '#FFD43B');
  } });
  // S06 · "…to bright red." : fluid turns red, the shell pops back on in red
  add({ id: 'S06', at: RED_T - 0.05, note: 'fluid floods red, solid red shell pops back, sparkles', draw(lt, d, t, blit) {
    resetS(); bs.group.rotation.y = 0.9 + t * 0.4; const k = clamp(lt / 0.45); const solid = lt > 0.55;
    bs.setXray(!solid, k, t); bs.tint(1); g3(bs.group); if (solid) burst(sparkS, V3(0, ST.TOP + 0.4, 0), RED_T + 0.55, t, 80, 1.1);
    cam.position.copy(lerpV(V3(0.8, 1.65, 3.6), V3(0.6, 1.6, 3.3), eio(lt / d))); const f = V3(0, ST.TOP + 0.3, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    const pk = eob(seg(lt, 0.5, 0.8)); if (pk > 0) pill('GOLD  →  RED', 540, 560, 1.15 * pk, '#FF6B6B');
  } });
  // S07 · "So if a beetle eats a turbo engine…" : back in the garden, it gulps a turbo
  add({ id: 'S07', at: L(3) - 0.05, note: 'garden: the beetle opens its mouth wide, gulps the turbo, lump slides into its belly', draw(lt, d, t, blit) {
    resetG(); turbo.group.visible = true; const e = Wd('eats', 3) + 0.15, k = clamp((t - e) / 0.55), IN = e + 0.55;
    bg.pose(0, 0, 0, t < e ? [0, -0.4] : [0, 0]);
    const op = t < IN ? eo(clamp((t - e + 0.15) / 0.35)) : 1 - eio(clamp((t - IN) / 0.12)); bg.open(op);
    bg.head.rotation.x = -0.25 * op + (t > IN ? 0.3 * Math.exp(-(t - IN) * 8) * Math.sin((t - IN) * 25) : 0);
    g3(bg.group); const mouth = bg.mouth.getWorldPosition(new THREE.Vector3()).add(V3(0, 0, 0.03));
    const rest = V3(0.3, 0.24, 1.08);
    turbo.group.position.copy(lerpV(rest, mouth, eio(k))).add(V3(0, 0.22 * Math.sin(k * Math.PI), 0)); turbo.group.rotation.set(0.3, t * (k > 0 ? 6 : 0.4), 0);
    turbo.group.scale.setScalar(Math.max(0.001, lerp(0.72, 0.3, eio(clamp(k / 0.8))) * (1 - clamp((k - 0.85) / 0.15)))); turbo.spin(t); turbo.group.visible = k < 1;
    const G0 = IN + 0.1, u = (t - G0) / 0.6; bg.swallow(u <= 1 ? u : -1); bg.head.scale.setScalar(1 + 0.12 * Math.exp(-(((t - G0 + 0.05) * 9) ** 2)));
    if (u > 1) { const q = t - G0 - 0.6; bg.body.scale.set(1 + 0.07 * Math.exp(-q * 5), 1 - 0.05 * Math.exp(-q * 5), 1); bg.shellM.emissive.set('#FF7A1A'); bg.shellM.emissiveIntensity = 0.25 * Math.exp(-q * 2); }
    cam.position.copy(lerpV(V3(1.6, 1.05, 3.8), V3(1.3, 0.95, 3.2), eio(lt / d))); const f = V3(0.0, 0.36, 0.6); cam.lookAt(f); render(G.scene, f, { aperture: 0.002 }); blit();
  } });
  // S08 · "…it becomes a…" : it trembles, glows hot, eyes wide (the music has stopped)
  add({ id: 'S08', at: Wd('it', 3) - 0.05, note: 'front close: beetle shakes and glows, anticipation', draw(lt, d, t, blit) {
    resetG(); bg.body.scale.set(1, 1, 1); const k = clamp(lt / d); bg.pose(0, 0, 0, [0, 0.2]); bg.body.position.x = Math.sin(t * 60) * 0.012 * k; bg.body.position.y = 0.006 * Math.sin(t * 47) * k;
    bg.shellM.emissive.set('#FF7A1A'); bg.shellM.emissiveIntensity = 0.5 * k * (0.7 + 0.3 * Math.sin(t * 30)); bg.eyes.forEach((e) => e.scale.setScalar(1 + 0.25 * k));
    cam.position.copy(lerpV(V3(0.25, 0.65, 3.0), V3(0.1, 0.58, 2.4), eio(k))); const f = V3(0, 0.36, 0.3); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S09 · "BUGATTI!!!" : flash → wheels pop, spoiler, flames, revs in place
  add({ id: 'S09', at: SCREAM - 0.06, note: 'transformation: flash, wheels/spoiler/flames pop, big BUGATTI text, shake', draw(lt, d, t, blit) {
    resetG(); bg.eyes.forEach((e) => e.scale.setScalar(1.15)); const k = clamp(lt / 0.7); bg.setCar(k, t, t * 6); bg.pose(0, 0, 0, [0, 0.1]);
    bg.shellM.emissive.set('#FF7A1A'); bg.shellM.emissiveIntensity = 0.6 * (1 - k); bg.group.rotation.x = -0.06 * Math.max(0, Math.sin(t * 9)) * k;   // revving
    g3(bg.group); burst(sparkG, V3(0, 0.4, 0), SCREAM, t, 80, 1.4);
    const sh = 0.03 * clamp(1 - lt / 1.6); cam.position.copy(lerpV(V3(2.6, 0.85, 4.3), V3(2.3, 0.75, 3.8), eio(lt / d))).add(V3(Math.sin(t * 71) * sh, Math.cos(t * 67) * sh, 0)); const f = V3(0, 0.3, 0.3); cam.lookAt(f); render(G.scene, f); blit();
    flash(1 - clamp(lt / 0.25)); pun('BUGATTI!', seg(lt, 0.02, 0.25), t);
  } });
  // S10 · "STUTUTUTU!" : it launches toward camera, swings past and tears off, dust + fire trail
  const PATH = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(0.1, 0, 1.6), V3(-0.6, 0, 3.6), V3(-2.6, 0, 4.6), V3(-5.5, 0, 2.6), V3(-6.5, 0, -1.5), V3(-5.5, 0, -4.5)]);
  const BURN = 0.35, u = (lt) => (lt < BURN ? 0 : clamp(((lt - BURN) / 1.7) ** 1.6));
  add({ id: 'S10', at: STU - 0.05, note: 'launch: car zooms at camera, swerves away, dust and fire trail; STUTUTU text', draw(lt, d, t, blit) {
    resetG(); bg.eyes.forEach((e) => e.scale.setScalar(1.15)); bg.setCar(1, t, t * 40); bg.pose(0, 0, 0, [0, 0.1]);
    const s = u(lt), p = PATH.getPointAt(s), ah = PATH.getPointAt(Math.min(1, s + 0.01)).sub(p).normalize();
    bg.group.position.copy(p); bg.group.rotation.set(0, Math.atan2(ah.x, ah.z), 0); bg.body.rotation.z = -0.12 * Math.sin(lt * 4); if (lt < BURN) { bg.group.rotation.x = -0.05; bg.group.position.x += Math.sin(t * 90) * 0.01; }
    bg.group.visible = s < 0.999;
    // burnout + trail smoke: puffs emitted along the path, they grow, rise and linger
    smoke.visible = true; const sa = smoke.geometry.attributes.position.array;
    for (let i = 0; i < 240; i++) { const te = 2.4 * (i / 240) ** 1.8, age = lt - te; if (age < 0) { sa[i * 3 + 1] = -50; continue; }
      const q = PATH.getPointAt(u(te)); sa[i * 3] = q.x + (rnd(i) - 0.5) * (0.3 + age * 0.9); sa[i * 3 + 1] = 0.12 + age * 0.32 + rnd(i + 2) * 0.15; sa[i * 3 + 2] = q.z + (rnd(i + 5) - 0.5) * (0.3 + age * 0.9); }
    smoke.geometry.attributes.position.needsUpdate = true; smoke.material.opacity = 0.72;
    // the little beetles near the road get blasted away as the car passes
    crowd.forEach((c, i) => { c.g.visible = true; const base = PATH.getPointAt(c.sv), tg = PATH.getTangentAt(c.sv), nrm = V3(tg.z, 0, -tg.x).multiplyScalar(c.side);
      const pos = base.clone().addScaledVector(nrm, c.off); let th = BURN + 1.7 * c.sv ** (1 / 1.6); const dt = lt - th;
      c.g.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z) + 0.5 * c.side, 0); c.g.position.copy(pos);
      if (dt > 0) { const v = nrm.clone().multiplyScalar(2.2 + 1.5 * rnd(i)).addScaledVector(tg, -1.2 - rnd(i + 4)); c.g.position.addScaledVector(v, dt); c.g.position.y = Math.max(0, (4.2 + 1.5 * rnd(i + 8)) * dt - 4.9 * dt * dt);
        c.g.rotation.x = dt * (9 + 4 * rnd(i + 1)); c.g.rotation.z = dt * 7 * c.side; } });
    dust.visible = fire.visible = true; const da = dust.geometry.attributes.position.array, fa = fire.geometry.attributes.position.array;
    for (let i = 0; i < 260; i++) { const age = i * 0.012, q = PATH.getPointAt(u(Math.max(0, lt - age))); da[i * 3] = q.x + (rnd(i) - 0.5) * age * 1.2; da[i * 3 + 1] = 0.08 + age * 0.3 * rnd(i + 2); da[i * 3 + 2] = q.z + (rnd(i + 5) - 0.5) * age * 1.2; }
    for (let i = 0; i < 120; i++) { const age = i * 0.006, q = PATH.getPointAt(u(Math.max(0, lt - age))), back = ah.clone().multiplyScalar(-0.75); fa[i * 3] = q.x + back.x + (rnd(i) - 0.5) * 0.08; fa[i * 3 + 1] = 0.36 + (rnd(i + 1) - 0.5) * 0.08; fa[i * 3 + 2] = q.z + back.z + (rnd(i + 4) - 0.5) * 0.08; }
    dust.geometry.attributes.position.needsUpdate = fire.geometry.attributes.position.needsUpdate = true; dust.material.opacity = 0.55; fire.material.opacity = 0.85 * (lt < BURN ? 0.4 : 1) * (1 - clamp((lt - 2) / 1));
    cam.position.set(2.1, 0.7, 6.2); const f = PATH.getPointAt(Math.min(s, 0.2)).add(V3(0, 0.45, 0)); cam.lookAt(f); render(G.scene, f, { aperture: 0.0008 }); blit();
    const n = Math.min(8, 2 + Math.floor(lt * 3)); pun('STU' + 'TU'.repeat(n - 2) + '!', seg(lt, 0, 0.2) * (1 - seg(lt, 3.6, 4.2)), t, 1440, 150);
  } });

  return { shots: S, cues: CUES };
}
