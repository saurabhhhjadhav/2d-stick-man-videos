// DUCKATI: a duck gulps a motorbike engine → DUCKATI! → four escalating scenes, each with its own song:
// garage door burst (SU-TU-TU), city street (RA-PA-PA), highway truck roofs (PONG-PONG), toll booth SCREAM, ramp to the sky (SUUU), space "…quack".
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as X from './core/detail.js';
import * as ST from './core/sets.js';
import { pill, label } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
// ── timeline (s) ──
export const TL = { GULP: 1.4, BUILD: 3.0, SCREAM: 4.2, BURN: 4.9, LAUNCH: 5.2, OUT: 5.45, CITY: 7.0, HWY: 9.0, TOLL: 11.0, RAMP: 12.2, SPACE: 14.0, END: 16.8, DUR: 16.8 };

export function buildShots(E) {
  const S = [], add = (o) => (S.push(o), o), cam = camera(30), dot = K.softDot(); cam.near = 0.1; cam.far = 1600; cam.updateProjectionMatrix();
  const LOOK = { aperture: 0.0006, maxblur: 0.004, bloom: 0.08, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.92, sat: 1.1, con: 1.1, lift: -0.015 };
  const render = (scene, f, x = {}) => E.render(scene, cam, { ...LOOK, focus: cam.position.distanceTo(f), ...x });
  const FOV = (f) => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
  const shake = (a, t) => V3(Math.sin(t * 71) * a, Math.cos(t * 63) * a, Math.sin(t * 57) * a * 0.5);
  const GI = D.garageInside(E), GF = D.garageFront(E), CS = D.cityStreet(E), HW = D.highway(E), SP = D.space(E);
  X.cityDetails(CS.scene); X.highwayDetails(HW.scene); X.garageDetails(GI.scene); X.frontDetails(GF.scene);
  const sets = [GI, GF, CS, HW, SP];
  // one duck per set (cheap and simple: each scene owns its own copy)
  const ducks = sets.map((s) => { const d = D.makeDuck(); s.scene.add(d.group); return d; });
  const [dG, dF, dC, dH, dS] = ducks;
  const engine = D.makeEngine(); engine.position.set(0.75, 0, 0.3); GI.scene.add(engine);
  const chicks = [0, 1].map((i) => { const c = D.makeDuck(); c.group.scale.setScalar(0.4); c.group.position.set(-1.2 - i * 0.55, 0, 0.9 - i * 0.6); c.group.rotation.y = 0.6; GI.scene.add(c.group); return c; });
  const man = D.makePerson('#3FA36A'); man.cup.visible = true; CS.scene.add(man.group); man.group.add(man.cup); man.cup.position.set(0.3, 0.75, 0.12);
  const attendant = D.makePerson('#2F6FC9', '#D9A27C', '#3A2A1E'); attendant.group.position.set(-3.75, 0, -70); attendant.group.rotation.y = Math.PI / 2; HW.scene.add(attendant.group);
  const feather = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.8 })); feather.scale.set(1, 0.15, 2.2); GI.scene.add(feather);
  // particles per scene
  const mkPts = (scene, n, size, color, blend = THREE.NormalBlending, op = 0.9) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: op, depthWrite: false, blending: blend }));
    p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; p.visible = false; scene.add(p); return p; };
  const setPts = (p, f) => { const a = p.geometry.attributes.position.array, n = a.length / 3; for (let i = 0; i < n; i++) { const v = f(i); if (v) { a[i * 3] = v[0]; a[i * 3 + 1] = v[1]; a[i * 3 + 2] = v[2]; } else a[i * 3 + 1] = -999; } p.geometry.attributes.position.needsUpdate = true; p.visible = true; };
  const fx = sets.map((s) => ({ smoke: mkPts(s.scene, 300, 0.9, '#DADADA', THREE.NormalBlending, 0.6), fire: mkPts(s.scene, 120, 0.14, '#FF9A2E', THREE.AdditiveBlending), sparks: mkPts(s.scene, 160, 0.06, '#FFD27A', THREE.AdditiveBlending), bits: mkPts(s.scene, 80, 0.08, '#B98E5F') }));
  const hideFx = () => { fx.forEach((f) => Object.values(f).forEach((p) => (p.visible = false))); GI.slats.forEach((s) => (s.visible = true)); };
  // smoke trail behind a moving point: path(t) gives the emitter position at time t
  const trail = (p, path, t, t0, life = 1.6, spread = 0.5) => setPts(p, (i) => { const age = (i / 300) * life, te = t - age; if (te < t0) return null; const c = path(te), g = age * (0.4 + spread * rnd(i));
    return [c.x + (rnd(i) - 0.5) * g * 2, c.y + 0.1 + g * 0.6 * rnd(i + 1), c.z + (rnd(i + 2) - 0.5) * g * 2]; });
  const flash = (k) => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(255,255,255,${k})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const pun = (txt, k, t, y = 1440, size = 190) => {
    if (k <= 0) return; const sh = 7 * Math.sin(t * 70) * clamp(1.2 - k * 0.2);
    ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#4A0608'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#FFF2B0'); gr.addColorStop(0.45, '#FFC21E'); gr.addColorStop(0.55, '#FF4A1E'); gr.addColorStop(1, '#C3121B'); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore(); };
  const resetDuck = (d) => { d.expr(0, 0.15, 0); d.headM.emissive.set('#000'); d.group.visible = true; d.group.position.set(0, 0, 0); d.group.rotation.set(0, 0, 0); d.body.rotation.set(0, 0, 0); d.pose(); d.beak(0); d.gulp(0); d.setBike(0); d.furM.emissive.set('#000'); d.eyes.forEach((e) => e.scale.setScalar(1)); };
  const chant = (t) => { if (t < TL.BURN) return 0; const r = t < TL.CITY ? 8 : t < TL.HWY ? 8.5 : t < TL.TOLL ? 5 : t < TL.RAMP ? 0 : t < TL.SPACE ? -1 : 0; if (r === 0) return 0.1; if (r < 0) return 0.95; return 0.15 + 0.85 * Math.abs(Math.sin(Math.PI * r * t)); };
  const asBike = (d, t, spin, lean = 0) => { resetDuck(d); d.gulp(1); d.setBike(1, t, spin); d.body.rotation.z = lean; d.beak(chant(t)); d.expr(t > TL.TOLL && t < TL.RAMP ? 0 : 0.85, t > TL.TOLL && t < TL.RAMP ? 0 : 0.3, t > TL.TOLL && t < TL.RAMP ? 1 : 0); };
  const DP = V3(0.2, 0, 0.3);   // where the duck eats

  // S1 · wide garage: the yellow duck waddles in and spots the engine
  add({ id: 'S1', at: 0, draw(lt, d, t, blit) {
    hideFx(); resetDuck(dG); const k = clamp(lt / 1.2); dG.group.position.copy(lerpV(V3(-1.6, 0, 0.5), DP, eo(k))); dG.group.rotation.y = Math.PI / 2; dG.pose(lt * 12, 1 - seg(lt, 1.0, 1.3), [0, -0.3 * seg(lt, 1.0, 1.3)]); dG.expr(0, 0.25 - 0.2 * seg(lt, 1.0, 1.3), seg(lt, 1.0, 1.3));
    engine.visible = true; engine.position.set(0.75, 0, 0.3); engine.rotation.set(0, 0.4, 0); chicks.forEach((c, i) => { c.group.visible = true; c.pose(t * 9 + i, 0.4); }); feather.visible = false;
    FOV(34); cam.position.set(-0.5, 1.2, 6.2); const f = V3(-0.2, 0.5, 0.2); cam.lookAt(f); render(GI.scene, f); blit();
  } });
  // S2 · medium: the beak opens wide, the engine flies in spinning, GULP, the lump slides down into the belly
  add({ id: 'S2', at: TL.GULP, draw(lt, d, t, blit) {
    hideFx(); resetDuck(dG); dG.group.position.copy(DP); dG.group.rotation.y = Math.PI / 2; chicks.forEach((c) => (c.group.visible = true));
    const open = seg(lt, 0.0, 0.25) * (1 - seg(lt, 0.55, 0.7)); dG.beak(open); dG.pose(0, 0, [0, -0.25 + 0.5 * seg(lt, 0, 0.3)]);
    const fly = seg(lt, 0.15, 0.5); engine.visible = fly < 1; dG.group.updateMatrixWorld(true); const mouth = dG.head.localToWorld(V3(0, -0.03, 0.14));
    engine.position.copy(lerpV(V3(0.75, 0, 0.3), mouth.clone().add(V3(0, -0.06, 0)), eio(fly))).add(V3(0, Math.sin(fly * Math.PI) * 0.18, 0)); engine.rotation.set(fly * 9, fly * 7, 0); engine.scale.setScalar(1 - 0.75 * fly);
    dG.gulp(seg(lt, 0.6, 1.4)); dG.expr(0, lt > 0.55 && lt < 0.9 ? 0.9 : 0.1, lt > 0.9 ? 0.8 : 0.3); dG.head.position.y = 0.17 + 0.03 * Math.sin(seg(lt, 0.55, 0.9) * Math.PI * 3);
    FOV(32); cam.position.set(1.4, 0.85, 3.2); const f = V3(0.3, 0.45, 0.25); cam.lookAt(f); render(GI.scene, f); blit();
  } });
  // S3 · build-up (medium-wide): trembling, belly glows orange, eyes go wide, the chicks look worried
  add({ id: 'S3', at: TL.BUILD, draw(lt, d, t, blit) {
    hideFx(); resetDuck(dG); engine.visible = false; dG.group.position.copy(DP); dG.group.rotation.y = Math.PI / 2; dG.gulp(1); const k = seg(lt, 0, 1.15);
    dG.body.position.x = 0.012 * Math.sin(t * 90) * k; dG.body.rotation.z = 0.04 * Math.sin(t * 70) * k; dG.furM.emissive.set('#FF5A0A'); dG.furM.emissiveIntensity = 0.5 * k * (0.7 + 0.3 * Math.sin(t * 30));
    dG.eyes.forEach((e) => e.scale.setScalar(1 + 0.35 * k)); dG.expr(0, 0, 1); dG.beak(0.25 * k * Math.abs(Math.sin(t * 20))); chicks.forEach((c, i) => { c.group.visible = true; c.pose(0, 0, [0.6, 0.3]); });
    FOV(30); cam.position.copy(lerpV(V3(-0.4, 1.05, 4.8), V3(-0.2, 0.95, 4.2), eo(k))).add(shake(0.008 * k, t)); const f = V3(0.2, 0.42, 0.3); cam.lookAt(f); render(GI.scene, f, { bloom: 0.12 + 0.1 * k }); blit();
  } });
  // S4 · DUCKATI! flash, 0.4 s morph, rev, burnout smoke, chicks blown away, launch at the door
  const bikePath = (t) => { const u = Math.max(0, t - TL.LAUNCH); return V3(DP.x + 18 * u * u + 1.5 * u, 0, DP.z); };
  add({ id: 'S4', at: TL.SCREAM - 0.03, draw(lt, d, t, blit) {
    hideFx(); resetDuck(dG); engine.visible = false; const k = seg(t, TL.SCREAM, TL.SCREAM + 0.4); dG.gulp(1); dG.setBike(eo(k), t, t * (t > TL.BURN ? 60 : 12));
    dG.group.position.copy(bikePath(t)); dG.group.rotation.y = Math.PI / 2; dG.expr(0.9, 0.3, 0); dG.beak(t < TL.BURN ? 0.9 * seg(t, TL.SCREAM, TL.SCREAM + 0.08) * (1 - seg(t, TL.SCREAM + 0.6, TL.BURN)) : chant(t)); const rev = seg(t, TL.SCREAM + 0.4, TL.BURN); dG.body.rotation.x = -0.08 * Math.sin(t * 50) * rev - (t > TL.LAUNCH ? 0.22 * Math.exp(-(t - TL.LAUNCH) * 4) : 0);
    const F0 = fx[0]; if (t > TL.BURN) trail(F0.smoke, (te) => bikePath(te).add(V3(-0.45, 0, 0)), t, TL.BURN, 1.4, 0.8);
    chicks.forEach((c, i) => { const b = Math.max(0, t - TL.BURN - 0.1); c.group.visible = true; c.group.position.set(-1.2 - i * 0.55 - b * (2.5 + i), 0.0 + b * (3 - i) - 4 * b * b + 0.0, 0.9 - i * 0.6 + b * (i ? -1 : 1)); c.group.rotation.set(b * 9, b * 7, b * 5); if (c.group.position.y < 0) c.group.position.y = 0; });
    FOV(36); cam.position.set(-0.8, 1.15, 6.4).add(shake(0.03 * rev + (t > TL.BURN ? 0.04 : 0), t)); const f = V3(0.8, 0.5, 0.2); cam.lookAt(f); render(GI.scene, f); blit();
    flash(1 - clamp(lt / 0.22)); pun('DUCKATI!', seg(t, TL.SCREAM, TL.SCREAM + 0.18), t);
  } });
  // S5 · outside: the garage door BURSTS, the bike shoots out across the driveway past the camera
  const outPath = (t) => { const u = t - TL.OUT; return V3(0.2 * u, 0, -1.2 + 16 * u + 6 * u * u); };
  add({ id: 'S5', at: TL.OUT, draw(lt, d, t, blit) {
    hideFx(); asBike(dF, t, t * 70); dF.group.position.copy(outPath(t)); const F1 = fx[1];
    GF.slats.forEach((s, i) => { const b = Math.max(0, t - TL.OUT - 0.04); const mid = Math.abs(i - 2.5) < 3 ? 1 : 0.35; s.position.set((rnd(i) - 0.5) * 9 * b * mid, 0.12 + i * 0.25 + b * (4 * rnd(i + 2)) * mid - 6 * b * b * mid, 0.1 + b * 12 * mid * (0.6 + rnd(i + 4))); s.rotation.set(b * 8 * rnd(i) * mid, b * 5 * mid, b * 6 * rnd(i + 1) * mid); });
    setPts(F1.bits, (i) => { const b = t - TL.OUT; const a = rnd(i) * 6.28; return [Math.cos(a) * 3 * b, 1 + 4 * b * rnd(i + 1) - 5 * b * b, 0.2 + 9 * b * rnd(i + 2)]; });
    trail(F1.smoke, (te) => outPath(Math.max(TL.OUT, te)).add(V3(0, 0, -0.5)), t, TL.OUT, 1.5, 0.9);
    GF.mailbox.rotation.set(0, Math.max(0, t - 5.95) * 14, 0); dF.flame.visible = true;
    FOV(36); const p = dF.group.position; cam.position.set(3.2, 1.0, 10).add(shake(t < 5.9 ? 0.05 : 0.02, t)); const f = lerpV(V3(0, 1.3, 0), p.clone().add(V3(0, 0.5, 0)), seg(t, 5.6, 6.0)); cam.lookAt(f); render(GF.scene, f); blit();
  } });
  // S6 · city street: weaving through traffic, the coffee man gets spun like a top, coffee flies
  const cityPath = (t) => { const u = t - TL.CITY; return V3(-12 + 26 * u, 0, -0.9 + 0.9 * Math.sin(u * 5)); };
  add({ id: 'S6', at: TL.CITY, draw(lt, d, t, blit) {
    hideFx(); const p = cityPath(t); asBike(dC, t, t * 80, -0.25 * Math.cos((t - TL.CITY) * 5)); dC.group.position.copy(p); dC.group.rotation.y = Math.PI / 2 + 0.15 * Math.cos((t - TL.CITY) * 5); dC.flame.visible = true;
    const hit = 7.81, sp = Math.max(0, t - hit); man.group.position.set(9, 0, 1.3 - 0.5 * Math.min(lt, 0.95)); man.walk(t * 8, sp > 0 ? 0 : 1); man.group.rotation.set(0, Math.PI + sp * 28 * Math.exp(-sp * 0.8), 0); man.scream(seg(sp, 0, 0.15));
    man.hair.position.y = 0; if (sp > 0) { man.group.remove(man.cup); CS.scene.add(man.cup); man.cup.position.set(9 + 1.2 * sp, 1.6 + 5 * sp - 5 * sp * sp, 1.0); man.cup.rotation.set(sp * 12, 0, sp * 9); } else { CS.scene.remove(man.cup); man.group.add(man.cup); man.cup.position.set(0.3, 0.75, 0.12); man.cup.rotation.set(0, 0, 0); }
    const F2 = fx[2]; trail(F2.smoke, (te) => cityPath(te).add(V3(-0.5, 0, 0)), t, TL.CITY, 1.2, 0.6);
    if (sp > 0) setPts(F2.sparks, (i) => { const a = rnd(i) * 6.28, r = 2.5 * sp; return [9 + 1.2 * sp + Math.cos(a) * r * 0.3, 1.5 + 5 * sp - 5 * sp * sp + Math.sin(a) * r * 0.3 - sp, 1.0 + (rnd(i + 3) - 0.5)]; });
    if (sp > 0) F2.sparks.material.color.set('#6B3A1E');
    FOV(48); cam.position.set(7.0 + 0.6 * lt, 1.4, 9.0).add(shake(sp > 0 && sp < 0.3 ? 0.06 : 0.01, t)); const f = V3(7.2 + 1.2 * lt, 0.9, 0.6); cam.lookAt(f); render(CS.scene, f); blit();
  } });
  // S7 · highway: catch the truck, hop onto its roof (sparks), jump to the next truck
  const trZ = (i, t) => [-12, -26, -40][i] - 15 * (t - TL.HWY), trX = [0, -3, 0];
  const hwPath = (t) => { const r0 = trZ(0, t) + 3.5, f0 = trZ(0, t) - 5.4, r1 = trZ(1, t) + 3.5;
    if (t < 9.55) return V3(0, 0.05, lerp(r0 + 9, r0 + 0.6, seg(t, TL.HWY, 9.55)));
    if (t < 9.75) { const k = seg(t, 9.55, 9.75); return V3(0, 0.05 + 3.0 * eo(k) + 0.6 * Math.sin(k * Math.PI), lerp(r0 + 0.6, r0 - 0.8, k)); }
    if (t < 10.3) return V3(0, 3.05, lerp(r0 - 0.8, f0 + 0.6, seg(t, 9.75, 10.3)));
    if (t < 10.75) { const k = seg(t, 10.3, 10.75); return V3(lerp(0, -3, eio(k)), 3.05 + 1.5 * Math.sin(k * Math.PI), lerp(f0 + 0.6, r1 - 0.8, k)); }
    return V3(-3, 3.05, lerp(r1 - 0.8, r1 - 4, seg(t, 10.75, TL.TOLL))); };
  add({ id: 'S7', at: TL.HWY, draw(lt, d, t, blit) {
    hideFx(); HW.trucks.forEach((tr, i) => tr.position.set(trX[i], 0, trZ(i, t))); attendant.group.visible = true; attendant.scream(0); attendant.hair.position.set(0, 0, 0); attendant.hair.rotation.set(0, 0, 0);
    const p = hwPath(t), onRoof = (t > 9.75 && t < 10.3) || t > 10.75; asBike(dH, t, t * 90, t > 10.3 && t < 10.75 ? 0.3 : 0); dH.group.position.copy(p); dH.group.rotation.y = Math.PI; dH.flame.visible = true;
    if (t > 9.55 && t < 9.75) dH.body.rotation.x = 0.5; const F3 = fx[3];
    trail(F3.smoke, (te) => hwPath(te).add(V3(0, 0, 0.5)), t, TL.HWY, 0.9, 0.5);
    if (onRoof) setPts(F3.sparks, (i) => { const age = rnd(i) * 0.4; const c = hwPath(t - age); return [c.x + (rnd(i + 1) - 0.5) * 0.6, c.y + 0.05 + age * 2 * rnd(i + 2), c.z + 0.4 + age * 6]; });
    FOV(42); cam.position.copy(p.clone().add(V3(3.6, 2.0, 8.5))).add(shake(onRoof ? 0.05 : 0.02, t)); const f = p.clone().add(V3(0, 0.6, -2)); cam.lookAt(f); render(HW.scene, f); blit();
  } });
  // S8 · toll booth: the bike smashes the barrier; the attendant SCREAMS, face stretched, hair blown off
  const tollPath = (t) => V3(-1.2, 0.05, -60 - 40 * (t - TL.TOLL));
  add({ id: 'S8', at: TL.TOLL, draw(lt, d, t, blit) {
    hideFx(); const p = tollPath(t); asBike(dH, t, t * 90); dH.group.position.copy(p); dH.group.rotation.y = Math.PI; dH.flame.visible = true; HW.trucks.forEach((tr) => tr.position.set(0, 0, 50));
    const hitT = TL.TOLL + 0.25, b = Math.max(0, t - hitT); HW.arm.rotation.set(0, b * 10, b * 4); HW.arm.position.set(-2.6 + 2 * b, 1.1 + 4 * b - 6 * b * b, -70 - 8 * b);
    const sc = seg(t, hitT + 0.05, hitT + 0.2); attendant.scream(sc * (0.9 + 0.1 * Math.sin(t * 60))); attendant.head.position.x = 0.015 * Math.sin(t * 80) * sc;
    const hb = Math.max(0, t - hitT - 0.35); attendant.hair.position.set(0, hb * 3 - 2 * hb * hb, -hb * 4); attendant.hair.rotation.set(-hb * 9, hb * 3, 0);
    const F3 = fx[3]; trail(F3.smoke, (te) => tollPath(te).add(V3(0, 0, 0.5)), t, TL.TOLL, 0.8, 0.6);
    FOV(36); cam.position.set(-1.3, 1.75, -68.6).add(shake(b > 0 && b < 0.4 ? 0.04 : 0.008, t)); const f = V3(-3.6, 1.62, -70); cam.lookAt(f); render(HW.scene, f, { aperture: 0.0012 }); blit();
  } });
  // S9 · the ramp: full speed, launch off the ramp into the sky, sonic-boom ring
  const rampPath = (t) => { const u = t - TL.RAMP; if (u < 0.6) return V3(0, 0.05, -95 - 28 * u); const q = u - 0.6; return V3(0, 0.9 + 18 * q + 6 * q * q, -112 - 30 * q); };
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 64), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8, depthWrite: false })); HW.scene.add(ring);
  add({ id: 'S9', at: TL.RAMP, draw(lt, d, t, blit) {
    hideFx(); const p = rampPath(t); asBike(dH, t, t * 100); dH.group.position.copy(p); dH.group.rotation.y = Math.PI; if (t > TL.RAMP + 0.6) dH.body.rotation.x = 0.55; dH.flame.visible = true; dH.flame.scale.set(1.6, 2.5, 1.6);
    HW.trucks.forEach((tr) => tr.position.set(0, 0, 50)); const F3 = fx[3]; trail(F3.smoke, (te) => rampPath(te).add(V3(0, 0, 0.6)), t, TL.RAMP, 1.6, 1.2);
    const rb = t - 13.2; ring.visible = rb > 0 && rb < 0.8; if (ring.visible) { const c = rampPath(13.2); ring.position.copy(c); ring.scale.setScalar(0.5 + 9 * rb); ring.material.opacity = 0.8 * (1 - rb / 0.8); }
    FOV(48); cam.position.set(7.5, 1.0, -104).add(shake(t > 12.75 && t < 13.0 ? 0.06 : 0.015, t)); const f = lerpV(V3(0, 1.2, -106), p.clone().add(V3(0, 0.5, 0)), eio(seg(t, 12.5, 13.3))); cam.lookAt(f); render(HW.scene, f); blit();
  } });
  // S10 · space: a tiny red dot with a flame tail zooms past the Moon
  add({ id: 'S10', at: TL.SPACE, draw(lt, d, t, blit) {
    hideFx(); ring.visible = false; asBike(dS, t, t * 100);
    const spPath = (tt) => { const q = tt - TL.SPACE; if (q < 1.4) { const u = q / 1.4; return V3(lerp(-4.8, 3.4, u), lerp(-2, 2, u), -22); }
      const k = clamp((q - 1.4) / 1.4), e = k * k * (1.6 - 0.6 * k), w = 1 - e; const P = [V3(3.4, 2, -22), V3(3.2, -4.5, -17), V3(-1.8, -2.4, -8), V3(-0.03, 0.05, -0.9)];
      return P[0].clone().multiplyScalar(w * w * w).add(P[1].clone().multiplyScalar(3 * w * w * e)).add(P[2].clone().multiplyScalar(3 * w * e * e)).add(P[3].clone().multiplyScalar(e * e * e)); };
    const p = spPath(t), v = spPath(t + 0.03).sub(p); dS.group.position.copy(p); dS.group.quaternion.setFromUnitVectors(V3(0, 0, 1), v.normalize()); dS.body.rotation.x = 0; dS.flame.visible = true; dS.flame.scale.set(2, 4, 2);
    SP.moon.rotation.y = t * 0.05; trail(fx[4].fire, (te) => spPath(Math.max(TL.SPACE, te)), t, TL.SPACE, 0.5, 0.2);
    FOV(40); cam.position.set(0, 0, 0).add(shake(0.04 * seg(t, 16.3, 16.8), t)); const f = V3(-1, 0, -20); cam.lookAt(f); render(SP.scene, f, { aperture: 0.0001, exposure: 0.95 }); blit();
    flash(seg(t, 16.62, 16.8));
  } });
  // S11 · back in the empty garage: a duck-shaped hole in the door, one feather drifts down
  add({ id: 'S11', at: TL.END, draw(lt, d, t, blit) {
    hideFx(); dG.group.visible = false; engine.visible = false; chicks.forEach((c) => (c.group.visible = false));
    GI.slats.forEach((s, i) => (s.visible = !(i >= 1 && i <= 3)));
    feather.visible = true; feather.position.set(1.6 + 0.25 * Math.sin(lt * 3), 1.9 - 1.6 * seg(lt, 0, 1.0), 0.6); feather.rotation.set(0.3 * Math.sin(lt * 4), lt, 0.4 * Math.sin(lt * 3));
    FOV(36); cam.position.set(-0.2, 1.3, 5.2); const f = V3(2.2, 1.0, 0.3); cam.lookAt(f); render(GI.scene, f); blit();
  } });
  // ═════════ FACT INTRO (0 → OFF), then every shot above plays OFF seconds later ═════════
  const OFF = 10.3 + 31 / 24, P0 = 0, P1 = 3.75, P2 = 5.85;
  S.forEach((sh) => { sh.at += OFF; const d0 = sh.draw; sh.draw = (lt, d, t, blit) => d0(lt, d, t - OFF, blit); });
  const PD = X.pond(E, D.gradTex), STU = K.studio(E), XR = ST.xrayStage(E);
  const dP = D.makeDuck(); PD.scene.add(dP.group); const clam = X.makeClam(); PD.scene.add(clam.group);
  const dS2 = D.makeDuck(); dS2.group.position.y = STU.TOP; dS2.group.scale.setScalar(1.5); STU.scene.add(dS2.group);
  const dX = D.makeDuck(); dX.group.scale.setScalar(1.6); XR.scene.add(dX.group); const xm = ST.xrayMaterial('#4FD1E8', 0.9);
  dX.group.traverse((o) => { if (o.isMesh) { o.material = xm; o.castShadow = false; } });
  const giz = new THREE.Group(); giz.position.set(0, 0.27, -0.02); dX.body.add(giz);
  const gm = new THREE.MeshStandardMaterial({ color: '#E0566E', roughness: 0.4, emissive: '#5A1020', emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
  const gizM = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 20), gm); gizM.scale.set(1, 0.8, 1.1); giz.add(gizM);
  const stones = []; for (let i = 0; i < 16; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.018 + (i % 4) * 0.005, 0), new THREE.MeshStandardMaterial({ color: ['#B8B2A6', '#8E8A82', '#D2CCBE'][i % 3], roughness: 0.8, flatShading: true })); giz.add(st); stones.push(st); }
  const xclam = X.makeClam(); xclam.group.scale.setScalar(0.9); giz.add(xclam.group);
  const throatT = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 12), new THREE.MeshStandardMaterial({ color: '#F28FA0', emissive: '#5A1020', emissiveIntensity: 0.4, transparent: true, opacity: 0.6 })); throatT.position.set(0, 0.5, 0.12); throatT.rotation.x = 0.5; dX.body.add(throatT);
  const scr = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * 1080, (1 - p.y) / 2 * 1920]; };
  // P0 · pond (wide): the duck spots a clam, dips, gulps it whole, the lump slides down the neck
  add({ id: 'P0', at: P0, draw(lt, d, t, blit) {
    resetDuck(dP); dP.group.position.set(-0.2, 0, 0.6); dP.group.rotation.y = 0.9; const dip = seg(t, 0.9, 1.3) * (1 - seg(t, 1.9, 2.3));
    dP.pose(t * 2, 0.15, [0.2, -1.2 * dip]); dP.neck.rotation.x = 0.9 * dip; dP.beak(seg(t, 1.2, 1.4) * (1 - seg(t, 1.7, 1.85)));
    dP.group.updateMatrixWorld(true); const mouth = dP.head.localToWorld(V3(0, -0.03, 0.15)); const fly = seg(t, 1.35, 1.75); clam.group.visible = fly < 1;
    clam.group.position.copy(lerpV(V3(0.25, 0.02, 0.95), mouth, eio(fly))); clam.group.rotation.set(fly * 6, fly * 4, 0); clam.halves.forEach((h) => (h.visible = true)); clam.bits.forEach((b) => (b.visible = false));
    dP.gulp(seg(t, 1.8, 2.9)); dP.expr(0, t > 1.75 && t < 2.1 ? 0.9 : 0.15, t > 2.3 ? 0.7 : 0.2);
    FOV(34); cam.position.set(0.9 - 0.25 * seg(t, 0, 3.7), 1.0, 4.2 - 0.6 * eio(seg(t, 0, 3.7))); const f = V3(0.0, 0.45, 0.4); cam.lookAt(f); render(PD.scene, f); blit();
  } });
  // P1 · studio pedestal: the duck turns, opens its beak wide — NO TEETH
  add({ id: 'P1', at: P1, draw(lt, d, t, blit) {
    resetDuck(dS2); dS2.group.position.set(0, STU.TOP, 0); dS2.group.rotation.y = -0.6 + lt * 0.35; const open = seg(t, 4.75, 5.0) * (1 - seg(t, 5.65, 5.8)); dS2.beak(open * 1.1); dS2.expr(0, 0.1, 0.6 * open);
    dS2.pose(0, 0, [0, 0.25 * open]);
    FOV(32); cam.position.set(0, 1.5, 5.3); const f = V3(0, 1.2, 0); cam.lookAt(f); render(STU.scene, f, { exposure: 0.86 }); blit();
    pill('NO TEETH', 540, 300, 1.05 * eob(seg(t, 4.95, 5.2)), '#FFD43B');
  } });
  // P2 · x-ray (medium): see-through duck, the clam slides down into the gizzard, the stones churn, the shell cracks into bits
  add({ id: 'P2', at: P2, draw(lt, d, t, blit) {
    resetDuck(dX); dX.group.rotation.y = 1.1 + 0.15 * Math.sin(lt * 0.6); dX.pose(0, 0, [0, -0.1]); dX.lump.visible = false; xclam.group.visible = true;
    const down = seg(t, 6.0, 6.7), churn = seg(t, 6.6, 6.9), crack = seg(t, 9.4, 10.1);
    xclam.group.position.copy(lerpV(V3(0, 0.35, 0.22), V3(0, 0, 0), eio(down))); xclam.group.rotation.set(t * 3 * churn, t * 2 * churn, 0);
    xclam.halves.forEach((h, i) => { h.visible = crack < 0.3; h.position.x = (i ? 1 : -1) * 0.02 * crack; });
    xclam.bits.forEach((b, i) => { b.visible = crack >= 0.3; const a = i * 0.7 + t * 4; b.position.set(Math.cos(a) * 0.05 * (1 - 0.5 * crack), Math.sin(a * 1.3) * 0.03, Math.sin(a) * 0.05); b.rotation.set(a, a * 1.4, 0); b.scale.setScalar(1 - 0.4 * seg(t, 10.3, 11.1)); });
    const sq = 1 + 0.08 * Math.sin(t * 14) * churn; gizM.scale.set(1 * sq, 0.8 / sq, 1.1 * sq);
    stones.forEach((st, i) => { const a = i * 0.39 + t * 5 * churn; st.position.set(Math.cos(a) * 0.065, Math.sin(a * 1.7 + i) * 0.045, Math.sin(a) * 0.07); st.rotation.set(a * 2, a, 0); });
    FOV(32); cam.position.set(0.15, 1.0, 4.5); const f = V3(0, 0.6, 0); cam.lookAt(f); render(XR.scene, f, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 }); blit();
    const gp = scr(giz.getWorldPosition(new THREE.Vector3())); label('GIZZARD', 300, 560, gp[0], gp[1], eob(seg(t, 6.6, 6.85)));
    pill('TINY STONES', 540, 1560, eob(seg(t, 7.7, 7.95)) * (1 - seg(t, 9.15, 9.35)), '#FFD43B'); pill('CRUSH!', 540, 1560, eob(seg(t, 9.35, 9.6)), '#FF6A4A');
  } });
  return { shots: S, cues: [] };
}
