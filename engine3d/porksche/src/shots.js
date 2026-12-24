// "If a pig rolled in mud all day…" → PORKSCHE. 16.6 s, timed to the approved fast voice mix.
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { pill } from './core/look2d.js';
import * as K from './core/bug.js';
import * as P from './core/pig.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const SCREAM = 10.75, STU = 12.55, SHARE = 15.35;

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o);
  const cam = camera(30);
  const SLOOK = { exposure: 0.86, sat: 1.1, con: 1.1, lift: -0.015 };
  const LOOK = { aperture: 0.0009, maxblur: 0.004, bloom: 0.08, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.92, sat: 1.1, con: 1.1, lift: -0.015 };
  const G = K.garden(E), ST = K.studio(E), F = P.farm(G.scene);
  const pg = P.makePig(); G.scene.add(pg.group);                                                   // farm pig
  const ps = P.makePig(); ps.group.scale.setScalar(1.15); ps.group.position.y = ST.TOP; ST.scene.add(ps.group);   // pedestal pig
  const dot = K.softDot();
  const mkPts = (n, size, color, scene, blend = THREE.NormalBlending) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: 0.9, depthWrite: false, blending: blend })); p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; scene.add(p); return p; };
  const splash = mkPts(90, 0.07, '#5E3D22', G.scene), oilS = mkPts(90, 0.07, '#121016', G.scene), sparkG = mkPts(80, 0.07, '#FFE58A', G.scene, THREE.AdditiveBlending);
  const coolS = mkPts(80, 0.08, '#BFEFFF', ST.scene, THREE.AdditiveBlending), sparkS = mkPts(80, 0.07, '#FFE0F0', ST.scene, THREE.AdditiveBlending);
  const dust = mkPts(260, 0.32, '#E9DDC8', G.scene), fire = mkPts(120, 0.16, '#FF9A2E', G.scene, THREE.AdditiveBlending), smoke = mkPts(240, 1.1, '#D6D6D6', G.scene);
  const crowdT = P.makePig(); crowdT.pose(0, 0);
  const crowd = [0.07, 0.16].map((sv, i) => { const g = crowdT.group.clone(true); g.scale.setScalar(0.42); g.visible = false; G.scene.add(g); return { g, sv, side: i % 2 ? 1 : -1, off: 0.75 + 0.2 * rnd(i + 30) }; });
  // sun + rays for the sunscreen beat
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#FFE27A', blending: THREE.AdditiveBlending, depthWrite: false })); sunS.scale.setScalar(1.4); sunS.position.set(-1.6, 3.0, -1.0); ST.scene.add(sunS);
  const rayM = new THREE.MeshBasicMaterial({ color: '#FFD43B', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const rays = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), rayM); ST.scene.add(m); return m; });
  const beam = (m, a, b) => { const d = b.clone().sub(a), len = d.length(); m.visible = len > 0.01; if (!m.visible) return; m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };
  const g3 = (o) => { o.updateMatrixWorld(true); return o; };
  const burst = (pts, c, t0, t, n = 80, sp = 1.2, up = 0.9) => { const a = pts.geometry.attributes.position.array, dt = t - t0; pts.visible = dt > 0 && dt < 1.4; for (let i = 0; i < n; i++) { const d = V3(rnd(i) - 0.5, rnd(i + 3) * up, rnd(i + 7) - 0.5).normalize(); const r = sp * eo(clamp(dt / 1.0)) * (0.5 + rnd(i + 9)); a[i * 3] = c.x + d.x * r; a[i * 3 + 1] = Math.max(0.02, c.y + d.y * r - 1.2 * dt * dt); a[i * 3 + 2] = c.z + d.z * r; } pts.geometry.attributes.position.needsUpdate = true; pts.material.opacity = 0.95 * (1 - clamp((dt - 0.7) / 0.6)); };
  const resetG = () => { pg.group.position.set(0, 0, 0); pg.group.rotation.set(0, 0, 0); pg.body.rotation.set(0, 0, 0); pg.body.position.set(0, 0, 0); pg.body.scale.set(1, 1, 1); pg.group.visible = true;
    pg.coat(0, 0); pg.setCar(0); pg.showShades(0); pg.showSweat(0); pg.skinM.emissive.set('#000'); pg.eyes.forEach((e) => e.scale.setScalar(1));
    F.mudP.visible = true; F.oilP.visible = false; F.can.visible = false; splash.visible = oilS.visible = sparkG.visible = dust.visible = fire.visible = smoke.visible = false; crowd.forEach((c) => (c.g.visible = false)); };
  const resetS = () => { ps.group.rotation.set(0, 0, 0); ps.body.rotation.set(0, 0, 0); ps.coat(0, 0); ps.showShades(0); ps.showSweat(0); coolS.visible = sparkS.visible = false; sunS.visible = false; rays.forEach((r) => (r.visible = false)); };
  const render = (scene, f, x = {}) => E.render(scene, cam, { ...LOOK, focus: cam.position.distanceTo(f), ...x });
  const flash = (k) => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(255,255,255,${k})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const pun = (txt, k, t, y = 1440, size = 178) => {
    if (k <= 0) return; const sh = 6 * Math.sin(t * 70) * clamp(1.2 - k * 0.2);
    ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#4A0F22'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#FFE1EC'); gr.addColorStop(0.5, '#FF6FA3'); gr.addColorStop(1, '#E0225F'); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore();
  };
  const PUD = V3(0, 0, 1.0);

  // S01 · wide farm: a clean pink pig trots to the mud puddle and hops in on "rolled"
  add({ id: 'S01', at: 0, note: 'wide farm, pig trots to the mud puddle, hops in', draw(lt, d, t, blit) {
    resetG(); const hop = Wd('rolled', 0); const k = clamp(t / hop); pg.group.position.copy(lerpV(V3(-1.1, 0, -0.5), V3(-0.25, 0, 0.6), eo(k))); pg.group.rotation.y = 0.75;
    pg.pose(t * 13, 1 - clamp((t - hop) / 0.2), [0, 0]); if (t > hop) { const h = clamp((t - hop) / 0.45); pg.group.position.lerp(PUD, eio(h)); pg.group.position.y = 0.35 * Math.sin(Math.PI * h); }
    cam.position.copy(lerpV(V3(1.8, 1.5, 5.6), V3(1.5, 1.3, 5.0), eio(lt / d))); const f = V3(-0.2, 0.35, 0.6); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S02 · medium: rolling in the mud, coat goes brown on "turn"; stands up and looks at camera on "brown?"
  add({ id: 'S02', at: Wd('mud', 0) + 0.02, note: 'pig rolls in mud, splashes; fully brown on "turn"; stands, looks at camera', draw(lt, d, t, blit) {
    resetG(); pg.group.position.copy(PUD); const T0 = Wd('turn', 0), B = Wd('brown?', 0), up = clamp((t - B + 0.15) / 0.25);
    pg.coat(eio(clamp((t - 1.05) / (T0 + 0.25 - 1.05))), 0); pg.roll((1 - up) * Math.sin((t - 1.0) * 9) * 1.5); pg.group.rotation.y = lerp(0.5, 0.15, up); pg.pose(0, 0, [0, up * 0.15]);
    g3(pg.group); burst(splash, V3(0, 0.1, 1.0), 1.1, t, 90, 0.9, 1.6); if (t > 1.7) burst(splash, V3(0, 0.1, 1.0), 1.7, t, 90, 0.8, 1.6);
    cam.position.copy(lerpV(V3(1.4, 1.0, 3.9), V3(1.15, 0.85, 3.3), eio(lt / d))); const f = V3(0, 0.38, 1.0); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S03 · "You see, pigs can barely sweat," : clean pig on the pedestal; a sweat drop tries… and fails
  add({ id: 'S03', at: L(1) - 0.06, note: 'studio pedestal turntable; pill FEW SWEAT GLANDS; sweat drop grows and pops', draw(lt, d, t, blit) {
    resetS(); ps.group.rotation.y = -0.55 + (t - 2.6) * 0.25; const sw = Wd('sweat,', 1); ps.showSweat(eob(clamp((t - sw + 0.45) / 0.4)), clamp((t - sw - 0.15) / 0.2)); ps.pose(0, 0, [0, 0.1]);
    cam.position.copy(lerpV(V3(0, 1.7, 6.6), V3(0, 1.7, 5.8), eio(lt / d))); const f = V3(0, ST.TOP + 0.45, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    pill('FEW SWEAT GLANDS', 540, 560, 1.1 * eob(seg(t, Wd('barely', 1) - 0.05, Wd('barely', 1) + 0.25)), '#8FD8FF');
  } });
  // S04 · "so they roll in mud to cool down," : a mud coat appears on the pedestal pig, cool sparkles
  add({ id: 'S04', at: L(2) - 0.06, note: 'pedestal pig gets a mud coat on "mud"; cool blue sparkles; pill MUD COOLS IT DOWN', draw(lt, d, t, blit) {
    resetS(); ps.group.rotation.y = -0.1 + (t - 4.5) * 0.25; ps.coat(eio(clamp((t - Wd('mud', 2) + 0.2) / 0.45)), 0); ps.pose(0, 0, [0, 0.05]);
    g3(ps.group); burst(coolS, V3(0, ST.TOP + 0.5, 0), Wd('cool', 2) - 0.05, t, 80, 0.9, 1.2);
    cam.position.copy(lerpV(V3(0.9, 1.75, 5.9), V3(0.7, 1.7, 5.2), eio(lt / d))); const f = V3(0, ST.TOP + 0.45, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    pill('MUD COOLS IT DOWN', 540, 560, 1.1 * eob(seg(t, Wd('cool', 2) - 0.05, Wd('cool', 2) + 0.25)), '#BFEFFF');
  } });
  // S05 · "and it even works like sunscreen." : sun rays bounce off the mud; sunglasses drop on
  add({ id: 'S05', at: Wd('and', 2) - 0.06, note: 'sun rays hit the muddy pig and bounce off; sunglasses drop; pill MUD = SUNSCREEN', draw(lt, d, t, blit) {
    resetS(); ps.group.rotation.y = 0.35; ps.coat(1, 0); ps.pose(0, 0, [0, 0.2]); sunS.visible = true; g3(ps.group);
    const hit = V3(0, ST.TOP + 0.8, 0.05);
    rays.forEach((r, i) => { const o = sunS.position.clone().add(V3(i * 0.18 - 0.27, -i * 0.05, 0)), k1 = eo(clamp((t - 6.4 - i * 0.06) / 0.35)), k2 = eo(clamp((t - 6.75 - i * 0.06) / 0.4));
      const h = hit.clone().add(V3(i * 0.08 - 0.12, 0, 0)), a = lerpV(o, h, k2 * 0.95), b = lerpV(o, h, k1); if (k2 < 1) beam(r, a, b); else r.visible = false;
      if (k1 >= 1) { const out = h.clone().add(V3(1.4 + i * 0.2, 0.9 - i * 0.25, 0.4)); const k3 = eo(clamp((t - 6.75 - i * 0.06) / 0.4)); if (k3 > 0 && k3 < 1) { beam(rays[(i + 2) % 4], h, lerpV(h, out, k3)); } } });
    ps.showShades(eob(clamp((t - Wd('sunscreen.', 2) + 0.15) / 0.3)));
    cam.position.copy(lerpV(V3(0.6, 1.7, 5.3), V3(0.45, 1.6, 4.6), eio(lt / d))); const f = V3(0, ST.TOP + 0.5, 0); cam.lookAt(f); render(ST.scene, f, SLOOK); blit();
    pill('MUD = SUNSCREEN', 540, 560, 1.1 * eob(seg(t, Wd('works', 2), Wd('works', 2) + 0.3)), '#FFD43B');
  } });
  // S06 · "So if a pig rolls in engine oil," : muddy pig spots an oil puddle + tipped can, jumps in, rolls, turns glossy black
  add({ id: 'S06', at: L(3) - 0.06, note: 'farm: oil puddle and tipped can; pig hops in on "rolls", rolls, glossy black on "oil"', draw(lt, d, t, blit) {
    resetG(); F.mudP.visible = false; F.oilP.visible = true; F.can.visible = true; const J = Wd('rolls', 3) - 0.05, O = Wd('oil,', 3);
    const st = V3(-0.9, 0, -0.1); pg.group.rotation.y = 0.9; pg.pose(0, 0, t < J ? [0.3, -0.25] : [0, 0]);
    if (t < J) pg.group.position.copy(st); else { const h = clamp((t - J) / 0.4); pg.group.position.copy(lerpV(st, PUD, eio(h))); pg.group.position.y = 0.4 * Math.sin(Math.PI * h);
      if (h >= 1) pg.roll(Math.sin((t - J - 0.4) * 9) * 1.5 * (1 - clamp((t - O - 0.2) / 0.25))); }
    pg.coat(1, eio(clamp((t - J - 0.35) / (O - J - 0.2))));
    g3(pg.group); burst(oilS, V3(0, 0.1, 1.0), J + 0.4, t, 90, 0.9, 1.6);
    cam.position.copy(lerpV(V3(2.1, 1.45, 5.8), V3(1.8, 1.3, 5.1), eio(lt / d))); const f = V3(-0.3, 0.35, 0.7); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S07 · "it becomes a…" : glossy black pig trembles and glows, eyes wide
  add({ id: 'S07', at: Wd('it', 3) - 0.06, note: 'front medium: oily pig trembles + glows orange, eyes widen', draw(lt, d, t, blit) {
    resetG(); F.mudP.visible = false; F.oilP.visible = true; F.can.visible = true; pg.group.position.copy(PUD); pg.group.rotation.y = 0.25; pg.coat(0, 1); const k = clamp(lt / d);
    pg.body.position.x = Math.sin(t * 60) * 0.012 * k; pg.pose(0, 0, [0, 0.2]); pg.skinM.emissive.set('#FF7A1A'); pg.skinM.emissiveIntensity = 0.35 * k * (0.7 + 0.3 * Math.sin(t * 30)); pg.eyes.forEach((e) => e.scale.setScalar(1 + 0.25 * k));
    cam.position.copy(lerpV(V3(0.4, 0.85, 3.4), V3(0.25, 0.75, 2.8), eio(k))); const f = V3(0, 0.45, 1.0); cam.lookAt(f); render(G.scene, f); blit();
  } });
  // S08 · "PORKSCHE!" → "STUTUTUTU!" : one continuous shot. Flash, 0.4 s morph into a pink sports car, burnout during the
  // scream, launch, smoke trail, 2 piglets blasted into the air, then the share line.
  const PATH = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(-0.3, 0, 1.0), V3(-1.6, 0, 1.9), V3(-3.6, 0, 1.4), V3(-5.2, 0, -1.0), V3(-5.0, 0, -5.0), V3(-2.0, 0, -9.0)].map((p) => p.add(PUD)));
  const BURN = 0.45, L0 = 0.42, u = (lt) => (lt < L0 + BURN ? 0 : clamp(((lt - L0 - BURN) / 2.8) ** 1.6));
  add({ id: 'S08', at: SCREAM - 0.05, note: 'flash, morph into a car in 0.4 s, burnout under the scream, launch, smoke, piglets fly; PORKSCHE + STUTUTU text', draw(lt, d, t, blit) {
    resetG(); F.mudP.visible = false; F.oilP.visible = true; F.can.visible = true; const k = clamp((t - SCREAM) / 0.42), mm = eio(clamp((k - 0.08) / 0.45));
    pg.setCar(k, t, t * (lt > L0 ? 40 : 6)); pg.coat(0, 1 - mm); pg.eyes.forEach((e) => e.scale.setScalar(1.15)); pg.pose(0, 0, [0, 0.1]);
    pg.skinM.emissive.set('#FF7A1A'); pg.skinM.emissiveIntensity = 0.35 * (1 - k);
    const s = u(lt), p = PATH.getPointAt(s), ah = PATH.getPointAt(Math.min(1, s + 0.01)).sub(p).normalize();
    pg.group.position.copy(p); pg.group.rotation.set(0, s > 0 ? Math.atan2(ah.x, ah.z) : 0.25, 0); pg.body.rotation.z = -0.12 * Math.sin(lt * 4) * (s > 0 ? 1 : 0);
    if (lt > L0 && s === 0) { pg.group.rotation.x = -0.05; pg.group.position.x += Math.sin(t * 90) * 0.01; }
    pg.group.visible = s < 0.999; g3(pg.group); burst(sparkG, V3(0, 0.4, 0).add(PUD), SCREAM, t, 80, 1.4);
    smoke.visible = lt > L0; const sa = smoke.geometry.attributes.position.array, T0 = L0;
    for (let i = 0; i < 240; i++) { const te = T0 + 2.6 * (i / 240) ** 1.8, age = lt - te; if (age < 0) { sa[i * 3 + 1] = -50; continue; }
      const q = PATH.getPointAt(u(te)); sa[i * 3] = q.x + (rnd(i) - 0.5) * (0.3 + age * 0.9); sa[i * 3 + 1] = 0.12 + age * 0.32 + rnd(i + 2) * 0.15; sa[i * 3 + 2] = q.z + (rnd(i + 5) - 0.5) * (0.3 + age * 0.9); }
    smoke.geometry.attributes.position.needsUpdate = true; smoke.material.opacity = 0.72;
    fire.visible = s > 0; const fa = fire.geometry.attributes.position.array;
    for (let i = 0; i < 120; i++) { const age = i * 0.006, q = PATH.getPointAt(u(Math.max(0, lt - age))), back = ah.clone().multiplyScalar(-0.95); fa[i * 3] = q.x + back.x + (rnd(i) - 0.5) * 0.08; fa[i * 3 + 1] = 0.3 + (rnd(i + 1) - 0.5) * 0.08; fa[i * 3 + 2] = q.z + back.z + (rnd(i + 4) - 0.5) * 0.08; }
    fire.geometry.attributes.position.needsUpdate = true; fire.material.opacity = 0.85 * (1 - clamp((lt - 3) / 1));
    crowd.forEach((c, i) => { c.g.visible = true; const base = PATH.getPointAt(c.sv), tg = PATH.getTangentAt(c.sv), nrm = V3(tg.z, 0, -tg.x).multiplyScalar(c.side);
      const pos = base.clone().addScaledVector(nrm, c.off), th = L0 + BURN + 2.8 * c.sv ** (1 / 1.6), dt = lt - th;
      c.g.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z) + 0.5 * c.side, 0); c.g.position.copy(pos);
      if (dt > 0) { const v = nrm.clone().multiplyScalar(1.0 + 0.6 * rnd(i)).addScaledVector(tg, -0.8 - 0.5 * rnd(i + 4)); c.g.position.addScaledVector(v, dt); c.g.position.y = Math.max(0, (4.6 + 1.0 * rnd(i + 8)) * dt - 4.9 * dt * dt); c.g.rotation.x = dt * (9 + 4 * rnd(i + 1)); c.g.rotation.z = dt * 7 * c.side; } });
    const sh = 0.03 * clamp(1 - lt / 1.4); cam.position.set(2.6, 1.35, 6.6).add(V3(Math.sin(t * 71) * sh, Math.cos(t * 67) * sh, 0));
    const f = lerpV(V3(0, 0.45, 0).add(PUD), PATH.getPointAt(Math.min(s, 0.42)).add(V3(0, 0.45, 0)), 0.75); cam.lookAt(f); render(G.scene, f, { aperture: 0.0008 }); blit();
    flash(1 - clamp(lt / 0.25)); pun('PORKSCHE!', seg(lt, 0.02, 0.22) * (1 - seg(t, STU - 0.12, STU)), t);
    const n = Math.min(8, 2 + Math.floor((t - STU) * 3)); if (t >= STU) pun('STU' + 'TU'.repeat(Math.max(0, n - 2)) + '!', seg(t, STU, STU + 0.2) * (1 - seg(t, SHARE - 0.2, SHARE)), t, 1440, 150);
    pill('Send this to your car-crazy friend', 540, 1440, 0.95 * eob(seg(t, SHARE, SHARE + 0.3)), '#FFFFFF', 'rgba(12,14,20,0.85)', 62);
  } });
  return { shots: S, cues: CUES };
}
