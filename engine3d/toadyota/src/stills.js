// Review stills for the next three scream-meme shorts: 5 frames each for TOADYOTA, MOOSERATI and BEARARI.
// One shot per second (shot i is drawn at t = i + 0.5). Loaded with ?mod=stills.
import * as THREE from 'three';
import { ctx, clamp, eob } from './core/lib.js';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as X from './core/detail.js';
import * as ST from './core/sets.js';
import * as C from './core/critters.js';
import { pill, label } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildShots(E) {
  const S = [], cam = camera(30), dot = K.softDot(); cam.near = 0.05; cam.far = 1600; cam.updateProjectionMatrix();
  const LOOK = { aperture: 0.0005, maxblur: 0.004, bloom: 0.08, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.92, sat: 1.1, con: 1.1, lift: -0.015 };
  const FOV = (f) => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
  const shoot = (scene, pos, look, fov = 34, x = {}) => { FOV(fov); cam.position.copy(pos); cam.lookAt(look); E.render(scene, cam, { ...LOOK, focus: pos.distanceTo(look), ...x }); BL(); };
  let BL = () => {};
  const scr = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * 1080, (1 - p.y) / 2 * 1920]; };
  const pun = (txt, y = 1440, size = 190) => { ctx.save(); ctx.translate(540, y); ctx.rotate(-0.05); ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w); ctx.lineWidth = 34; ctx.strokeStyle = '#4A0608'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#FFF2B0'); gr.addColorStop(0.45, '#FFC21E'); gr.addColorStop(0.55, '#FF4A1E'); gr.addColorStop(1, '#C3121B'); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore(); };
  const smokeP = (scene) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size: 0.9, color: '#DADADA', transparent: true, opacity: 0.55, depthWrite: false }));
    p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(240 * 3), 3)); p.frustumCulled = false; scene.add(p); return p; };
  const puff = (p, from, dir) => { const a = p.geometry.attributes.position.array; for (let i = 0; i < 240; i++) { const k = i / 240, r = 0.1 + k * 0.9;
    a[i * 3] = from.x + dir.x * k * 4 + (K_r(i) - 0.5) * r; a[i * 3 + 1] = from.y + k * 0.6 * K_r(i + 7) + 0.05; a[i * 3 + 2] = from.z + dir.z * k * 4 + (K_r(i + 3) - 0.5) * r; } p.geometry.attributes.position.needsUpdate = true; };
  const K_r = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const xm = ST.xrayMaterial('#4FD1E8', 0.9);
  const xray = (api, keep = []) => api.group.traverse((o) => { if (o.isMesh && !keep.some((k) => k === o || k.getObjectById?.(o.id))) { o.material = xm; o.castShadow = false; } });
  const add = (id, draw) => S.push({ id, at: S.length, draw });

  // ── sets ──
  const PT = X.pond(E, D.gradTex), PM = X.pond(E, D.gradTex), PB = X.pond(E, D.gradTex), STU = K.studio(E), XR = ST.xrayStage(E), UW = C.underwater(E, D.gradTex);
  const GI = D.garageInside(E), CS = D.cityStreet(E), HW = D.highway(E), HW2 = D.highway(E);
  X.cityDetails(CS.scene); X.highwayDetails(HW.scene); X.highwayDetails(HW2.scene); X.garageDetails(GI.scene);

  // ═════ TOADYOTA ═════
  const t1 = C.makeToad(); PT.scene.add(t1.group); t1.group.position.set(-0.15, 0, 0.7); t1.group.rotation.y = 0.75; t1.group.scale.setScalar(1.6);
  const bug = K.makeBeetle(); bug.group.scale.setScalar(0.12); PT.scene.add(bug.group);
  add('T1', () => { t1.mouth(0.7); t1.tongue(0.42); t1.expr(0.3, 0.05, 0.3); t1.group.updateMatrixWorld(true); const tip = t1.tongueG.localToWorld(V3(0, 0, 0.42)); bug.group.position.copy(tip).add(V3(0, -0.03, 0)); bug.group.rotation.set(0.3, -1.2, 0.4);
    shoot(PT.scene, V3(1.9, 1.05, 3.9), V3(0.25, 0.35, 0.55)); });
  const t2 = C.makeToad(); STU.scene.add(t2.group); t2.group.position.y = STU.TOP; t2.group.scale.setScalar(2.4); t2.group.rotation.y = -0.2;
  add('T2', () => { t2.expr(0.5, 0.8, 0); t2.sink(0.4); t2.sacK(0.5); shoot(STU.scene, V3(0, 1.55, 5.4), V3(0, 1.05, 0), 30, { exposure: 0.86 }); pill('EYES?!', 540, 330, 1.1, '#FFD43B'); });
  const t3 = C.makeToad(); XR.scene.add(t3.group); t3.group.scale.setScalar(3.4); t3.group.rotation.y = 0.9;
  const xbug = K.makeBeetle(); xbug.group.scale.setScalar(0.11); t3.body.add(xbug.group); xbug.group.position.set(0, 0.13, 0.05);
  const eyeKeep = t3.eyes.flatMap((e) => e.children);
  t3.group.traverse((o) => { if (o.isMesh && !eyeKeep.includes(o) && !xbug.group.getObjectById(o.id)) { o.material = xm; o.castShadow = false; } });
  t3.eyes.forEach((e) => e.children.forEach((c) => { if (c.material?.color) c.material = c.material.clone(); c.material.emissive?.set('#335566'); }));
  add('T3', () => { t3.sink(1); t3.expr(0, 0.0, 0); t3.group.position.set(0.1, 0, 0); shoot(XR.scene, V3(0.3, 1.6, 4.8), V3(0, 0.55, 0), 32, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
    const ep = scr(t3.eyes[1].getWorldPosition(V3(0, 0, 0))); label('EYEBALLS', 760, 520, ep[0], ep[1], 1); pill('EYE PUSH!', 540, 1560, 1.05, '#FFD43B'); });
  const t4 = C.makeToad(); GI.scene.add(t4.group); t4.group.position.set(0.1, 0, 0.3); t4.group.rotation.y = 1.2; t4.group.scale.setScalar(2.0);
  const eng = D.makeEngine(); GI.scene.add(eng); eng.scale.setScalar(0.9);
  add('T4', () => { t4.mouth(1); t4.sink(0.55); t4.expr(0.7, 0.35, 0); t4.group.updateMatrixWorld(true); eng.position.copy(t4.body.localToWorld(V3(0, 0.08, 0.27))); eng.rotation.set(0.5, 1.0, 0.2); eng.scale.setScalar(1.15);
    shoot(GI.scene, V3(-0.3, 1.1, 4.0), V3(0.45, 0.45, 0.3), 34); });
  const tc = C.makeToadyota(); CS.scene.add(tc.group); tc.group.position.set(0.2, 0, 0.4); tc.group.rotation.y = 0.35; const sm1 = smokeP(CS.scene);
  add('T5', () => { tc.expr(0.9, 0.3, 0); tc.burn(true, 0.37); tc.spin(2.1); puff(sm1, V3(0.0, 0.1, -0.5), V3(-0.3, 0, -1)); shoot(CS.scene, V3(-1.9, 1.35, 5.4), V3(0.2, 0.5, 0.2), 36); pun('TOADYOTA!'); });

  // ═════ MOOSERATI ═════
  const m1 = C.makeMoose(); PM.scene.add(m1.group); m1.group.position.set(0.5, -0.55, -2.6); m1.group.rotation.y = 0.35;
  add('M1', () => { m1.pose(0, 0, [0.15, -0.05]); m1.expr(0, 0.2, 0.2); shoot(PM.scene, V3(2.2, 1.6, 4.2), V3(0.5, 1.2, -2.4), 34); });
  const m2 = C.makeMoose(); UW.scene.add(m2.group); m2.group.position.set(0, 1.0, 0); m2.group.rotation.set(0.25, 0.35, 0);
  add('M2', () => { m2.pose(1.2, 1.2, [0, -0.4]); m2.expr(0, 0.1, 0.5); m2.group.updateMatrixWorld(true); UW.update(0.4, m2.head.localToWorld(V3(0, 0.05, 0.95)));
    shoot(UW.scene, V3(3.2, 2.4, 6.2), V3(0.3, 1.5, 0.3), 36, { exposure: 1.15 }); pill('20 FEET!', 540, 330, 1.1, '#FFD43B'); });
  const m3 = C.makeMoose(); XR.scene.add(m3.group); m3.group.visible = false; m3.group.rotation.y = 1.25;
  const valveM = new THREE.MeshStandardMaterial({ color: '#FF8A3A', emissive: '#A0400A', emissiveIntensity: 0.8 }), valves = [];
  for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10, 0, Math.PI), valveM); v.position.set(s * 0.06, 0.06, 0.93); v.rotation.y = s * 0.3; m3.head.add(v); valves.push(v); }
  xray(m3, valves);
  const drops = []; for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#7FD8FF' })); m3.head.add(d); d.position.set(Math.sin(i * 2.3) * 0.12, 0.06 + Math.cos(i * 1.7) * 0.08, 1.02 + (i % 4) * 0.03); drops.push(d); }
  add('M3', () => { t3.group.visible = false; m3.group.visible = true; m3.pose(0, 0, [0, -0.1]); m3.expr(0, 0.3, 0); m3.group.position.set(0, -0.45, -0.4);
    m3.group.updateMatrixWorld(true); const hp = m3.head.localToWorld(V3(0, 0.15, 0.55)); shoot(XR.scene, hp.clone().add(V3(0.2, 0.25, 2.6)), hp, 30, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
    const vp = scr(valves[1].getWorldPosition(V3(0, 0, 0))); label('VALVES', 780, 560, vp[0], vp[1], 1); pill('NOSE LOCK!', 540, 1560, 1.05, '#FFD43B'); m3.group.visible = false; t3.group.visible = true; });
  const m4 = C.makeMoose(), UW2 = C.underwater(E, D.gradTex); UW2.scene.add(m4.group); m4.group.position.set(0, 0.25, 0); m4.group.rotation.set(0.15, -1.1, 0);
  const eng2 = D.makeEngine(); eng2.scale.setScalar(2.2); eng2.traverse((o) => { if (o.isMesh && o.material.color && !o.material.metalness) o.material = o.material.clone(); }); UW2.scene.add(eng2);
  add('M4', () => { m4.pose(0, 0, [0, -1.6]); m4.mouth(1); m4.expr(0.6, 0.2, 0); m4.group.updateMatrixWorld(true); const mp = m4.head.localToWorld(V3(0, -0.12, 0.98)); eng2.position.set(mp.x, 0.02, mp.z + 0.05); eng2.rotation.set(0, 0.6, 0);
    UW2.update(1.3, mp); shoot(UW2.scene, V3(-3.4, 1.7, 5.2), V3(-0.1, 1.0, 0.3), 36, { exposure: 1.05 }); });
  const mc = C.makeMooserati(); HW.scene.add(mc.group); mc.group.position.set(-1.2, 0, -2); mc.group.rotation.y = Math.PI + 0.3; const sm2 = smokeP(HW.scene);
  add('M5', () => { mc.expr(0.9, 0.3, 0); mc.burn(true, 0.2); puff(sm2, V3(-0.9, 0.1, -1.0), V3(0.3, 0, 1)); shoot(HW.scene, V3(0.8, 1.3, -7.0), V3(-1.1, 0.5, -2.0), 36); pun('MOOSERATI!'); });

  // ═════ BEARARI ═════
  const b1 = C.makeBear(); PB.scene.add(b1.group); b1.group.position.set(-0.4, 0, 0.2); b1.group.rotation.y = 0.9;
  const bush = C.makeBerryBush(); PB.scene.add(bush); bush.position.set(1.05, 0, 0.55);
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), C.makeBerryBush().children.at(-1).material); PB.scene.add(berry);
  const tent = C.makeTent(); PB.scene.add(tent); tent.position.set(-2.2, 0, -1.6); tent.rotation.y = 0.5; const fire = C.makeCampfire(); PB.scene.add(fire.group); fire.group.position.set(-0.9, 0, -0.9);
  const horse = C.makeMoose({ horse: true }); PB.scene.add(horse.group); horse.group.visible = false;
  const racer = D.makeEngine(); racer.traverse((o) => { if (o.isMesh && o.material.color && o.material.metalness < 0.9) { o.material = o.material.clone(); o.material.color.set('#C3121B'); } }); racer.scale.setScalar(1.6); PB.scene.add(racer); racer.visible = false;
  add('B1', () => { horse.group.visible = false; racer.visible = false; b1.group.position.set(-0.2, 0, 0.0); b1.group.rotation.y = 1.05; b1.pose(0, 0, [0.1, -0.2]); b1.mouth(0.6); b1.expr(0, 0.7, 0); fire.flicker(0.3);
    b1.group.updateMatrixWorld(true); berry.position.copy(b1.head.localToWorld(V3(0, -0.12, 0.62))); berry.visible = true;
    shoot(PB.scene, V3(1.4, 1.35, 4.6), V3(0.3, 0.65, 0.2), 36); });
  add('B2', () => { berry.visible = false; racer.visible = false; horse.group.visible = true; bush.visible = false; horse.group.position.set(-1.6, 0, -2.6); horse.group.rotation.y = Math.PI / 2; horse.pose(2.0, 0.6, [0, 0.1]); horse.expr(0, 0.0, 1);
    b1.group.position.set(-0.2, 0, 0.4); b1.group.rotation.y = Math.PI / 2 - 0.35; b1.pose(0.9, 1, [0, 0.1], true); b1.mouth(0.4); b1.expr(0.8, 0.25, 0); fire.flicker(0.6);
    shoot(PB.scene, V3(0.4, 1.2, 6.4), V3(0.2, 0.8, -0.6), 36); pill('56 KM/H!', 540, 330, 1.1, '#FFD43B'); horse.group.visible = false; bush.visible = true; });
  const b3 = C.makeBear(); XR.scene.add(b3.group); b3.group.visible = false; b3.group.rotation.y = Math.PI / 2 + 0.25;
  const muscle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshStandardMaterial({ color: '#E0566E', emissive: '#6A1020', emissiveIntensity: 0.7, roughness: 0.4 })); muscle.scale.set(1.1, 0.7, 1.3); muscle.position.set(0, 0.97, 0.26); b3.body.add(muscle);
  const fib = []; for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.3, 4, 6), new THREE.MeshBasicMaterial({ color: '#FFB0C0' })); f.position.set(-0.15 + i * 0.05, 0.98, 0.26); f.rotation.x = Math.PI / 2 - 0.3; b3.body.add(f); fib.push(f); }
  xray(b3, [muscle, ...fib]);
  add('B3', () => { t3.group.visible = false; b3.group.visible = true; b3.pose(1.6, 0.4, [0, 0]); b3.expr(0.6, 0.25, 0); b3.group.position.set(0, 0, 0);
    shoot(XR.scene, V3(0.3, 1.6, 5.4), V3(0.05, 0.75, 0), 32, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
    const mp = scr(muscle.getWorldPosition(V3(0, 0, 0))); label('MUSCLE', 760, 560, mp[0], mp[1], 1); pill('POWER HUMP!', 540, 1560, 1.05, '#FFD43B'); b3.group.visible = false; t3.group.visible = true; });
  add('B4', () => { berry.visible = false; horse.group.visible = false; racer.visible = true; bush.visible = false; b1.group.position.set(-0.3, 0, -0.2); b1.group.rotation.y = 0.6; b1.pose(0, 0, [0, -0.15]); b1.mouth(1); b1.expr(0.7, 0.3, 0); fire.flicker(1.1);
    b1.group.updateMatrixWorld(true); racer.position.copy(b1.head.localToWorld(V3(0, -0.12, 0.66))); racer.rotation.set(0.4, 0.8, 0.3); racer.scale.setScalar(1.0);
    shoot(PB.scene, V3(2.4, 1.3, 4.0), V3(-0.4, 0.7, -0.4), 36); racer.visible = false; bush.visible = true; });
  const bc = C.makeBearari(); HW2.scene.add(bc.group); bc.group.position.set(0.9, 0, -1.5); bc.group.rotation.y = Math.PI - 0.35; const sm3 = smokeP(HW2.scene);
  add('B5', () => { bc.expr(0.9, 0.3, 0); bc.burn(true, 0.5); bc.spin(1.3); puff(sm3, V3(0.6, 0.1, -0.5), V3(-0.3, 0, 1)); shoot(HW2.scene, V3(-1.1, 1.1, -6.6), V3(0.8, 0.45, -1.6), 36); pun('BEARARI!'); });

  return { shots: S.map((s) => ({ id: s.id, at: s.at, draw: (lt, d, t, blit) => { BL = blit; s.draw(); } })), cues: [] };
}
