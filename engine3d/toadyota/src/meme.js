// Scream-meme car-pun shorts (blueprint C): ?mod=meme&ep=toad|moose|bear
// fact intro (3 shots) → gulp → morph + screamed pun → 5 chant scenes, each a new place, ending into the lens + flash.
// Every shot is a pure function of t. Timeline comes from src/tl.js (built from the real voice lengths).
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as X from './core/detail.js';
import * as ST from './core/sets.js';
import * as C from './core/critters.js';
import { pill, label } from './core/look2d.js';
import { tyre } from './core/goat.js';
import { TLS } from './tl.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (parent) parent.add(b); return b; };

export function buildShots(E) {
  const EP = new URLSearchParams(location.search).get('ep') || 'toad', TL = TLS[EP];
  const S = [], cam = camera(30), dot = K.softDot(); cam.near = 0.05; cam.far = 1600; cam.updateProjectionMatrix();
  const LOOK = { aperture: 0.0005, maxblur: 0.004, bloom: 0.08, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.92, sat: 1.1, con: 1.1, lift: -0.015 };
  let BL = () => {};
  const FOV = (f) => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
  const shoot = (scene, pos, look, fov = 36, x = {}) => { FOV(fov); cam.position.copy(pos); cam.lookAt(look); E.render(scene, cam, { ...LOOK, focus: pos.distanceTo(look), ...x }); BL(); };
  const shake = (a, t) => V3(Math.sin(t * 71) * a, Math.cos(t * 63) * a, Math.sin(t * 57) * a * 0.5);
  const scr = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * 1080, (1 - p.y) / 2 * 1920]; };
  const flash = (k) => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(255,255,255,${Math.min(1, k)})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const pun = (txt, k, t, y = 1440, size = 190) => { if (k <= 0) return; const sh = 7 * Math.sin(t * 70) * clamp(1.2 - k * 0.2);
    ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#4A0608'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#FFF2B0'); gr.addColorStop(0.45, '#FFC21E'); gr.addColorStop(0.55, '#FF4A1E'); gr.addColorStop(1, '#C3121B'); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore(); };
  // particles: one set per scene, positions recomputed from t every frame
  const mkPts = (scene, n, size, color, blend = THREE.NormalBlending, op = 0.9) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: op, depthWrite: false, blending: blend }));
    p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; p.visible = false; scene.add(p); return p; };
  const setPts = (p, f) => { const a = p.geometry.attributes.position.array, n = a.length / 3; for (let i = 0; i < n; i++) { const v = f(i, n); if (v) { a[i * 3] = v[0]; a[i * 3 + 1] = v[1]; a[i * 3 + 2] = v[2]; } else a[i * 3 + 1] = -999; } p.geometry.attributes.position.needsUpdate = true; p.visible = true; };
  const FX = new Map(); const fxOf = (scene) => { if (!FX.has(scene)) FX.set(scene, { smoke: mkPts(scene, 300, 0.9, '#DADADA', THREE.NormalBlending, 0.55), sparks: mkPts(scene, 160, 0.07, '#FFD27A', THREE.AdditiveBlending), bits: mkPts(scene, 120, 0.1, '#FFFFFF', THREE.NormalBlending, 0.95), fire: mkPts(scene, 120, 0.16, '#FF9A2E', THREE.AdditiveBlending) }); return FX.get(scene); };
  const hideFx = () => FX.forEach((f) => Object.values(f).forEach((p) => (p.visible = false)));
  const trail = (p, path, t, t0, life = 1.4, spread = 0.6) => setPts(p, (i, n) => { const age = (i / n) * life, te = t - age; if (te < t0) return null; const c = path(te), g = age * (0.4 + spread * rnd(i));
    return [c.x + (rnd(i) - 0.5) * g * 2, c.y + 0.1 + g * 0.6 * rnd(i + 1), c.z + (rnd(i + 2) - 0.5) * g * 2]; });
  const burst = (p, c, t, t0, speed = 3, grav = 5, color) => { if (t < t0) return; if (color) p.material.color.set(color); const b = t - t0; setPts(p, (i) => { const a = rnd(i) * 6.28, e = rnd(i + 5) * 1.4 - 0.2, v = speed * (0.4 + rnd(i + 9));
    return [c.x + Math.cos(a) * Math.cos(e) * v * b, c.y + Math.sin(e) * v * b - grav * b * b + 0.05, c.z + Math.sin(a) * Math.cos(e) * v * b]; }); };
  const orient = (obj, fwd, up = V3(0, 1, 0)) => { const z = fwd.clone().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const add = (id, at, draw) => S.push({ id, at, draw });
  const cast = []; const only = (...keep) => cast.forEach((o) => (o.group.visible = keep.includes(o)));
  const [C1, C2, C3, C4, C5] = TL.C.map((c) => c[0]), CW = TL.C.map((c) => c[1]);
  const T0 = TL.TR, LAUNCH = TL.TR + 0.85;
  // morph: the animal squashes into the car's shape and pops into the car (with smoke + sparks), 0.45 s
  const morph = (animal, car, k, sA = 1) => { const ka = clamp(k / 0.6), gone = seg(k, 0.4, 0.75);
    animal.group.visible = gone < 1; animal.group.scale.set(sA * (1 + 0.5 * ka) * (1 - gone), sA * (1 - 0.55 * ka) * (1 - gone) + 1e-3, sA * (1 + 0.6 * ka) * (1 - gone));
    const kc = seg(k, 0.25, 1); car.group.visible = kc > 0; car.group.scale.setScalar(Math.max(0.001, kc < 1 ? eob(kc) : 1)); };
  const xm = ST.xrayMaterial('#4FD1E8', 0.9);
  const xray = (api, keep = []) => api.group.traverse((o) => { if (o.isMesh && !keep.includes(o)) { o.material = xm; o.castShadow = false; } });
  const tree = (scene, x, z, s = 1) => { const tr = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), mat('#6B4A2E')); trunk.position.y = 1.1; trunk.castShadow = true; tr.add(trunk);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 - k * 0.12, 1), mat(['#3F9A3A', '#4FAE46', '#378A34'][k % 3], { flatShading: true })); f.position.set((k % 2 - 0.5) * 0.6, 2.3 + k * 0.38, k > 1 ? 0.3 : -0.3); f.castShadow = true; tr.add(f); } tr.position.set(x, 0, z); tr.scale.setScalar(s); scene.add(tr); return tr; };
  const pine = (scene, x, z, s = 1, snow = true) => { const g = new THREE.Group(); const tm = mat('#5A3A22'); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8), tm); tr.position.y = 0.4; g.add(tr);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9 - k * 0.22, 1.1, 10), mat('#2F6B3A', { roughness: 0.8 })); c.position.y = 1.1 + k * 0.6; c.castShadow = true; g.add(c);
      if (snow) { const sc = new THREE.Mesh(new THREE.ConeGeometry(0.5 - k * 0.12, 0.45, 10), mat('#F4F7FF', { roughness: 0.9 })); sc.position.y = 1.45 + k * 0.6; g.add(sc); } } g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); return g; };
  // a cliff edge set: plateau ends at z = 0, valley 14 m below, far ridges; snow or a waterfall
  const cliffSet = (snow) => { const scene = new THREE.Scene(); scene.background = D.gradTex(snow ? [[0, '#3C82E8'], [0.6, '#9CCBF5'], [1, '#E8F3FB']] : [[0, '#2F86F0'], [0.6, '#7CC4F6'], [1, '#D2ECFB']]); scene.environment = E.envMap; scene.environmentIntensity = 0.45;
    scene.fog = new THREE.Fog(snow ? '#DCEAF7' : '#CFE6F2', 60, 600);
    const top = mat(snow ? '#F3F6FC' : '#62B241', { roughness: 0.95 }), rock = mat(snow ? '#8C95A6' : '#8A7560', { roughness: 0.95, flatShading: true });
    box(60, 2, 40, top, 0, -1, 20, scene); box(60, 16, 3, rock, 0, -8, 1.4, scene); box(400, 0.5, 400, mat(snow ? '#E8EEF8' : '#4E9A3A', { roughness: 1 }), 0, -15, -150, scene);
    box(2.6, 0.02, 40, mat(snow ? '#C9D2E0' : '#3B3E44', { roughness: 0.9 }), 0, 0.01, 20, scene);
    scene.add(X.ridge(snow ? '#A9B8D6' : '#7FA6C9', -300, 120, 9, 4, true)); scene.add(X.ridge(snow ? '#C2CEE4' : '#86B07A', -200, 70, 13, 5, snow));
    for (let i = 0; i < 18; i++) { const x = (i % 2 ? 1 : -1) * (3 + rnd(i) * 12), z = 2 + rnd(i + 3) * 25; if (snow) pine(scene, x, z, 1 + rnd(i + 7)); else tree(scene, x, z, 0.9 + rnd(i + 7) * 0.4); }
    for (let i = 0; i < 30; i++) { if (snow) pine(scene, -40 + rnd(i) * 80, -20 - rnd(i + 2) * 80, 3, true).position.y = -15; else tree(scene, -40 + rnd(i) * 80, -20 - rnd(i + 2) * 80, 2.4).position.y = -15; }
    let fall = null, mist = null;
    if (!snow) { box(3.2, 0.03, 40, mat('#3A9AD9', { roughness: 0.05, clearcoat: 1 }), 5.5, 0.02, 20, scene);
      const ftex = X.canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#5FB8E8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.5})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 30 + Math.random() * 60); } }, 1, 2);
      fall = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 15.5), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, opacity: 0.95 })); fall.position.set(5.5, -7.6, -0.15); scene.add(fall);
      box(6, 0.1, 120, mat('#3A9AD9', { roughness: 0.05, clearcoat: 1 }), 5.5, -14.7, -60, scene); mist = mkPts(scene, 200, 1.4, '#FFFFFF', THREE.NormalBlending, 0.45);
      const ramp = box(2.6, 0.12, 3.2, mat('#8A6440', { roughness: 0.8 }), 0, 0.5, 1.2, scene); ramp.rotation.x = 0.32; }
    scene.add(new THREE.HemisphereLight('#E6F2FF', snow ? '#B8C4D8' : '#4E7A30', 0.7)); const sun = new THREE.DirectionalLight('#FFF1D6', 2.8); sun.position.set(6, 10, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 60 }); sun.shadow.bias = -0.0004; scene.add(sun);
    return { scene, fall, mist }; };
  const signTex = (txt, bg, fg = '#FFFFFF') => X.canvasTex(512, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = fg; g.font = '800 92px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); });

  if (EP === 'toad') buildToad(); else if (EP === 'moose') buildMoose(); else buildBear();
  return { shots: S.map((s) => ({ id: s.id, at: s.at, draw: (lt, d, t, blit) => { BL = blit; hideFx(); s.draw(lt, d, t); } })), cues: [] };

  // ═══════════════════════════════════ TOADYOTA ═══════════════════════════════════
  function buildToad() {
    const PT = X.pond(E, D.gradTex), STU = K.studio(E), XR = ST.xrayStage(E), GI = D.garageInside(E), GF = D.garageFront(E), CS = D.cityStreet(E), HW = D.highway(E);
    X.garageDetails(GI.scene); X.frontDetails(GF.scene); X.cityDetails(CS.scene); X.highwayDetails(HW.scene, 'TOAD TOWN'); HW.trucks.forEach((tr) => (tr.visible = false));
    // F1 pond: the tongue snaps out, grabs a beetle, reels it in, swallows it whole
    const t1 = C.makeToad(); PT.scene.add(t1.group); t1.group.position.set(-0.15, 0, 0.7); t1.group.rotation.y = 0.75; t1.group.scale.setScalar(1.6);
    const bug = K.makeBeetle(); bug.group.scale.setScalar(0.12); PT.scene.add(bug.group);
    t1.group.updateMatrixWorld(true); t1.tongue(0.42); t1.group.updateMatrixWorld(true); const bugHome = t1.tongueG.localToWorld(V3(0, 0, 0.42)); t1.tongue(0);
    add('F1', 0, (lt, d, t) => {
      const shootK = seg(t, 1.0, 1.12), back = seg(t, 1.2, 1.42), len = 0.42 * shootK * (1 - back); t1.mouth(seg(t, 0.92, 1.0) * (1 - seg(t, 1.42, 1.55)) * 0.8); t1.tongue(len);
      t1.sink(seg(t, 1.6, 1.8) * (1 - seg(t, 2.4, 2.7))); t1.gulp(seg(t, 1.55, 2.4)); t1.sacK(0.3 + 0.25 * Math.sin(t * 6)); t1.expr(0.25, t > 1.55 && t < 2.5 ? 0.95 : 0.1, t < 1.0 ? 0.35 : 0);
      t1.group.updateMatrixWorld(true); const tip = t1.tongueG.localToWorld(V3(0, 0, Math.max(len, 0.01)));
      bug.group.visible = back < 0.98; if (shootK < 1) { bug.group.position.copy(bugHome).add(V3(0.03 * Math.sin(t * 5), -0.03, 0.02 * Math.cos(t * 4))); bug.group.rotation.set(0.3, -1.2 + 0.2 * Math.sin(t * 3), 0.2); } else bug.group.position.copy(tip).add(V3(0, -0.03, 0));
      shoot(PT.scene, V3(1.5 - 0.2 * eio(seg(t, 0, TL.F2)), 1.0, 4.0 - 0.5 * eio(seg(t, 0, TL.F2))), V3(0.0, 0.33, 0.7), 34); });
    // F2 studio: the toad blinks hard, the eyes sink in — EYES?!
    const t2 = C.makeToad(); STU.scene.add(t2.group); t2.group.position.y = STU.TOP; t2.group.scale.setScalar(2.4);
    add('F2', TL.F2, (lt, d, t) => { const k = seg(lt, 0.7, 0.95) * (1 - seg(lt, d - 0.5, d - 0.2)); t2.group.rotation.y = -0.45 + 0.3 * lt / d; t2.sink(k); t2.expr(0.4 * k, 0.1 + 0.75 * k, 0.4 * (1 - k)); t2.sacK(0.4 + 0.3 * Math.sin(t * 7));
      shoot(STU.scene, V3(0, 1.55, 5.6 - 0.4 * lt / d), V3(0, 1.05, 0), 30, { exposure: 0.86 }); pill('EYES?!', 540, 330, 1.1 * eob(seg(lt, 0.75, 1.0)), '#FFD43B'); });
    // F3 x-ray: the eyeballs push down and shove the beetle into the throat
    const t3 = C.makeToad(); XR.scene.add(t3.group); t3.group.scale.setScalar(3.4); t3.group.rotation.y = 0.9;
    const xbug = K.makeBeetle(); xbug.group.scale.setScalar(0.11); t3.body.add(xbug.group);
    const keep = []; t3.eyes.forEach((e) => e.traverse((o) => o.isMesh && keep.push(o))); xbug.group.traverse((o) => o.isMesh && keep.push(o)); xray(t3, keep);
    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.25, 12), new THREE.MeshStandardMaterial({ color: '#F28FA0', emissive: '#5A1020', emissiveIntensity: 0.5, transparent: true, opacity: 0.55 })); throat.rotation.x = Math.PI / 2 - 0.3; throat.position.set(0, 0.13, -0.04); t3.body.add(throat);
    add('F3', TL.F3, (lt, d, t) => { const push = seg(lt, 0.5, 1.1), down = seg(lt, 0.9, d - 0.6); t3.sink(push * (1 - seg(lt, d - 0.5, d - 0.1))); t3.expr(0, 0.05, 0); t3.group.rotation.y = 0.9 + 0.1 * Math.sin(lt * 0.7);
      xbug.group.position.copy(lerpV(V3(0, 0.17, 0.12), V3(0, 0.1, -0.12), eio(down))); xbug.group.rotation.set(0.2 + down * 2, -1.4, 0.3);
      shoot(XR.scene, V3(0.7, 1.75, 5.9 - 0.4 * lt / d), V3(0.2, 0.6, 0), 32, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
      const ep = scr(t3.eyes[1].getWorldPosition(V3(0, 0, 0))); label('EYEBALLS', 760, 520, ep[0], ep[1], eob(seg(lt, 0.3, 0.55))); pill('EYE PUSH!', 540, 1560, eob(seg(lt, 1.0, 1.25)), '#FFD43B'); });
    // G garage: hop, hop, spot the engine, mouth wide, engine flies in, eyes sink, GULP, trembling
    const tG = C.makeToad(); GI.scene.add(tG.group); const eng = D.makeEngine(); GI.scene.add(eng); const car = C.makeToadyota(); GI.scene.add(car.group); car.group.visible = false;
    const EP0 = V3(0.95, 0, 0.35), SP = 2.0, GL = TL.TR - TL.G;
    const toadAt = (lt) => { const h = seg(lt, 0, GL * 0.3); return V3(lerp(-1.4, 0.1, h), 0.18 * Math.abs(Math.sin(h * Math.PI * 3)), 0.3); };
    add('G', TL.G, (lt, d, t) => { tG.group.visible = true; tG.group.scale.setScalar(SP); tG.group.position.copy(toadAt(lt)); tG.group.rotation.set(0, Math.PI / 2 - 0.35, 0); car.group.visible = false;
      const see = seg(lt, GL * 0.3, GL * 0.42), open = seg(lt, GL * 0.42, GL * 0.48) * (1 - seg(lt, GL * 0.58, GL * 0.64)), fly = seg(lt, GL * 0.46, GL * 0.58), gulpK = seg(lt, GL * 0.6, GL * 0.8), trem = seg(lt, GL * 0.8, GL);
      tG.mouth(open); tG.expr(0.2 + 0.6 * trem, gulpK > 0 && gulpK < 1 ? 0.9 : 0.1, see * (1 - gulpK)); tG.sink(gulpK > 0 && gulpK < 1 ? 1 : 0); tG.gulp(gulpK);
      tG.body.position.x = 0.01 * Math.sin(t * 90) * trem; tG.skinM.emissive.set('#FF6A1A'); tG.skinM.emissiveIntensity = 0.35 * trem * (0.7 + 0.3 * Math.sin(t * 30)); tG.group.updateMatrixWorld(true);
      const mouthP = tG.body.localToWorld(V3(0, 0.12, 0.25)); eng.visible = fly < 1; eng.position.copy(lerpV(EP0, mouthP, eio(fly))).add(V3(0, Math.sin(fly * Math.PI) * 0.25, 0)); eng.rotation.set(fly * 8, 0.6 + fly * 6, 0); eng.scale.setScalar(1 - 0.7 * fly);
      shoot(GI.scene, lerpV(V3(-0.5, 1.3, 6.0), V3(-0.2, 1.1, 5.0), eio(seg(lt, 0, d))).add(shake(0.008 * trem, t)), V3(0.3, 0.5, 0.3), 34, { bloom: 0.08 + 0.1 * trem }); });
    // TR TOADYOTA! morph, rev, launch at the door
    const carPath = (t) => { const u = Math.max(0, t - LAUNCH); return V3(0.1 + 1.5 * u + 18 * u * u, 0, 0.3); };
    add('TR', TL.TR - 0.03, (lt, d, t) => { const k = seg(t, T0, T0 + 0.45); tG.skinM.emissiveIntensity = 0.5 * (1 - k); tG.group.position.copy(toadAt(99)); tG.group.rotation.set(0, Math.PI / 2 - 0.35, 0); tG.gulp(1); tG.mouth(0); eng.visible = false;
      morph(tG, car, k, SP); car.group.position.copy(carPath(t)); car.group.rotation.set(0, Math.PI / 2, 0); car.expr(0.9, 0.3, 0); const rev = seg(t, T0 + 0.45, LAUNCH);
      car.spin(t * (t > T0 + 0.5 ? 60 : 10)); car.burn(t > LAUNCH - 0.05, t); car.group.children[0].rotation.x = 0; car.group.rotation.x = -0.05 * Math.sin(t * 50) * rev - (t > LAUNCH ? 0.15 * Math.exp(-(t - LAUNCH) * 4) : 0);
      const F = fxOf(GI.scene); burst(F.bits, V3(0.1, 0.4, 0.3), t, T0 + 0.15, 3, 4, '#BFE38A'); if (t > T0 + 0.5) trail(F.smoke, (te) => carPath(te).add(V3(-0.9, 0, 0)), t, T0 + 0.5, 1.4, 0.8);
      burst(F.sparks, V3(0.1, 0.4, 0.3), t, T0 + 0.2, 4, 3);
      shoot(GI.scene, V3(-0.9, 1.25, 6.6).add(shake(0.03 * rev + (t > LAUNCH ? 0.04 : 0), t)), V3(0.8, 0.5, 0.2), 36); flash(1 - clamp(lt / 0.2)); pun('TOADYOTA!', seg(t, T0, T0 + 0.18), t); });
    // C1 BRRRAP: the car-wash door bursts, foam everywhere, the pickup shoots out past the camera
    const tF = C.makeToadyota(); GF.scene.add(tF.group); const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: signTex('CAR WASH', '#2F7FD9') })); sign.position.set(0, 3.35, 0.1); GF.scene.add(sign);
    const foam = mkPts(GF.scene, 260, 0.35, '#E8F6FF', THREE.NormalBlending, 0.85), foam2 = mkPts(GF.scene, 120, 0.2, '#8FD0FF', THREE.NormalBlending, 0.8);
    const outPath = (t) => { const u = t - C1; return V3(0.2 * u, 0, -1.2 + 6 * u + 1.6 * u * u); };
    add('C1', C1, (lt, d, t) => { tF.group.position.copy(outPath(t)); tF.group.rotation.set(-0.06, 0, 0); tF.expr(0.9, 0.3, 0); tF.spin(t * 60); tF.burn(true, t);
      GF.slats.forEach((s, i) => { const b = Math.max(0, lt - 0.06); s.position.set((rnd(i) - 0.5) * 8 * b, 0.12 + i * 0.25 + b * 4 * rnd(i + 2) - 6 * b * b, 0.1 + b * 11 * (0.6 + rnd(i + 4))); s.rotation.set(b * 8 * rnd(i), b * 5, b * 6 * rnd(i + 1)); });
      const b = lt; setPts(foam, (i) => { const a = rnd(i) * 6.28, v = 1.5 + 3 * rnd(i + 1); return [Math.cos(a) * v * b * 0.8, 0.6 + rnd(i + 2) * 2 + v * b * 0.6 - 1.2 * b * b, 0.3 + v * b * 1.6 * rnd(i + 3)]; });
      setPts(foam2, (i) => { const a = rnd(i + 40) * 6.28, v = 2 + 3 * rnd(i + 41); return [Math.cos(a) * v * b, 1 + rnd(i + 42) * 2 + v * b * 0.5 - 2 * b * b, v * b * 1.4 * rnd(i + 43)]; });
      const F = fxOf(GF.scene); trail(F.smoke, (te) => outPath(Math.max(C1, te)).add(V3(0, 0, -0.9)), t, C1, 1.3, 0.8);
      const p = tF.group.position; shoot(GF.scene, V3(2.6, 1.2, 13.5).add(shake(lt < 0.4 ? 0.05 : 0.02, t)), lerpV(V3(0, 1.4, 0), p.clone().add(V3(0, 0.5, 0)), seg(lt, 0.1, 0.5)), 38); });
    // C2 BOING: three huge hops down the city street, squash on every landing
    const tC = C.makeToadyota(); CS.scene.add(tC.group);
    const hopPath = (t) => { const u = clamp((t - C2) / CW[1]), ph = u * 3; return V3(-9 + 17 * u, 1.9 * Math.abs(Math.sin(Math.PI * ph)), 0.2); };
    add('C2', C2, (lt, d, t) => { only(tC); const p = hopPath(t); tC.group.position.copy(p); tC.group.rotation.set(0, Math.PI / 2, 0); const ph = (clamp(lt / d) * 3) % 1, land = Math.exp(-ph * 14) + Math.exp(-(1 - ph) * 14);
      tC.group.scale.set(1 + 0.18 * land, 1 - 0.28 * land, 1 + 0.12 * land); tC.group.rotation.z = 0; tC.group.rotation.x = 0; tC.expr(0.7, 0.2, 0.5); tC.spin(t * 40); tC.burn(true, t);
      const F = fxOf(CS.scene); trail(F.smoke, (te) => hopPath(te).add(V3(-0.9, 0, 0)), t, C2, 0.9, 0.5);
      shoot(CS.scene, V3(p.x * 0.75 - 0.5, 1.7, 8.4).add(shake(land * 0.05, t)), V3(p.x * 0.8 + 0.6, 1.1, 0), 44); });
    // C3 SPLASH: lands in the pond and skims across on its belly, spray walls on both sides
    const tP = C.makeToadyota(); PT.scene.add(tP.group); tP.group.visible = false; const spray = mkPts(PT.scene, 300, 0.32, '#E6F7FF', THREE.NormalBlending, 0.8), drops = mkPts(PT.scene, 160, 0.12, '#9FDBFF', THREE.NormalBlending, 0.9);
    const skim = (t) => { const u = clamp((t - C3) / CW[2]); const fall = seg(u, 0, 0.2); return V3(lerp(-3.6, 3.0, u), 2.2 * (1 - fall) * (1 - fall) + 0.04 + 0.04 * Math.sin(t * 30), -3.0); };
    add('C3', C3, (lt, d, t) => { t1.group.visible = false; bug.group.visible = false; tP.group.visible = true; const p = skim(t); tP.group.position.copy(p); tP.group.rotation.set(-0.12, Math.PI / 2, 0.05 * Math.sin(t * 20)); tP.expr(0.6, 0.15, 0.6); tP.spin(t * 50); tP.burn(false);
      const land = C3 + CW[2] * 0.2; setPts(spray, (i, n) => { const age = (i / n) * 0.7, te = t - age; if (te < land) return null; const c = skim(te), s = i % 2 ? 1 : -1, g = age; return [c.x - 0.4 + (rnd(i) - 0.5) * 0.3, 0.05 + 2.6 * g - 5 * g * g + rnd(i + 1) * 0.1, c.z + s * (0.5 + 2.4 * g)]; });
      burst(drops, skim(land), t, land, 3.5, 5);
      shoot(PT.scene, V3(0.9, 1.25, 3.1).add(shake(Math.abs(t - land) < 0.25 ? 0.05 : 0.01, t)), V3(lerp(-0.5, 1.6, lt / d), 0.3, -2.8), 40); t1.group.visible = true; bug.group.visible = true; });
    // C4 YAAAH: a full loop-the-loop on the highway
    const R = 2.6, LZ = -62, loopM = mat('#E8E8EC', { roughness: 0.4, metalness: 0.3 }), rimM = mat('#D3121B', { roughness: 0.3, clearcoat: 1 });
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, xo = (i / 64 - 0.5) * 1.2; const seg_ = new THREE.Group(); box(1.6, 0.08, 0.3, loopM, 0, 0, 0, seg_); box(0.08, 0.2, 0.3, rimM, 0.82, 0.08, 0, seg_); box(0.08, 0.2, 0.3, rimM, -0.82, 0.08, 0, seg_);
      seg_.position.set(xo, R - (R + 0.05) * Math.cos(a), LZ - (R + 0.05) * Math.sin(a)); seg_.rotation.x = -a; HW.scene.add(seg_); }
    for (const s of [-1, 1]) box(0.15, 2.6, 0.15, mat('#888C94', { metalness: 0.7 }), s * 1.4, 1.3, LZ, HW.scene);
    const tL = C.makeToadyota(); HW.scene.add(tL.group);
    const loopPose = (t) => { const u = clamp((t - C4) / CW[3]); if (u < 0.25) { const z = lerp(LZ + 10, LZ, u / 0.25); return { p: V3(-0.6, 0.05, z), f: V3(0, 0, -1), up: V3(0, 1, 0) }; }
      if (u < 0.8) { const a = ((u - 0.25) / 0.55) * Math.PI * 2, xo = ((u - 0.25) / 0.55 - 0.5) * 1.2; return { p: V3(xo, R - R * Math.cos(a) + 0.05 * Math.cos(a), LZ - R * Math.sin(a)), f: V3(0, Math.sin(a), -Math.cos(a)), up: V3(0, Math.cos(a), Math.sin(a)) }; }
      return { p: V3(0.6, 0.05, lerp(LZ, LZ - 9, (u - 0.8) / 0.2)), f: V3(0, 0, -1), up: V3(0, 1, 0) }; };
    add('C4', C4, (lt, d, t) => { const P = loopPose(t); tL.group.position.copy(P.p); orient(tL.group, P.f, P.up); tL.expr(0.5, 0.0, 1); tL.spin(t * 70); tL.burn(true, t);
      const F = fxOf(HW.scene); trail(F.fire, (te) => loopPose(te).p, t, C4, 0.35, 0.1);
      shoot(HW.scene, V3(13.5, 2.8, LZ + 1.5).add(shake(0.012, t)), V3(0, 2.4, LZ - 0.8), 44); });
    // C5 KABOOM: straight down the street and a leap INTO the lens, white flash
    const tK = C.makeToadyota(); CS.scene.add(tK.group); cast.push(tC, tK);
    const leap = (t) => { const u = clamp((t - C5) / CW[4]); const j = seg(u, 0.45, 1); return V3(lerp(-14, 5.6, eio(u)), 1.3 * Math.sin(j * Math.PI * 0.55) + 0.0, lerp(0, 0.05, j)); };
    add('C5', C5, (lt, d, t) => { only(tK); const p = leap(t); tK.group.position.copy(p); tK.group.rotation.set(-0.3 * seg(lt / d, 0.45, 0.7), Math.PI / 2, 0); tK.expr(1, 0.3, 0); tK.spin(t * 80); tK.burn(true, t);
      const F = fxOf(CS.scene); trail(F.smoke, (te) => leap(te).add(V3(-0.9, 0, 0)), t, C5, 1.0, 0.6);
      shoot(CS.scene, V3(7.6, 1.15, 0.15).add(shake(0.06 * seg(lt / d, 0.6, 1), t)), V3(0, 0.75, 0), 40); flash(seg(t, TL.END - 0.22, TL.END)); });
    add('END', TL.END, () => { flash(1); });
  }

  // ═══════════════════════════════════ MOOSERATI ═══════════════════════════════════
  function buildMoose() {
    const PM = X.pond(E, D.gradTex), UW = C.underwater(E, D.gradTex), XR = ST.xrayStage(E), HW = D.highway(E), CL = cliffSet(true);
    X.highwayDetails(HW.scene, 'MOOSE MTN'); HW.trucks.forEach((tr) => (tr.visible = false));
    for (let i = 0; i < 10; i++) tree(PM.scene, 4.4 + i * 1.5 + rnd(i) * 0.5, -0.6 - rnd(i + 1) * 1.5, 0.9 + rnd(i + 3) * 0.5);
    for (let i = 0; i < 12; i++) tree(PM.scene, -9 + i * 2.2, -8 - rnd(i + 4) * 3, 1.1 + rnd(i + 5) * 0.5);
    // F1 lake: the giant moose wades in
    const m1 = C.makeMoose(); PM.scene.add(m1.group);
    add('F1', 0, (lt, d, t) => { const k = seg(t, 0, TL.F2); m1.group.position.set(0.5, -0.55 - 0.15 * k, -2.9 + 0.5 * k); m1.group.rotation.y = 0.35; m1.pose(t * 3, 0.5, [0.2 * Math.sin(t * 0.9), -0.05]); m1.expr(0, t % 2.6 < 0.12 ? 1 : 0.2, 0.2);
      shoot(PM.scene, V3(2.4 - 0.4 * k, 1.6, 4.6 - 0.6 * k), V3(0.5, 1.2, -2.4), 34); });
    // F2 underwater: the moose dives, legs paddling, bubbles — 20 FEET!
    const m2 = C.makeMoose(); UW.scene.add(m2.group);
    add('F2', TL.F2, (lt, d, t) => { const k = seg(lt, 0, d); m2.group.position.set(-0.6 + 1.0 * k, 2.6 - 1.5 * eo(k), 0); m2.group.rotation.set(0.3, 0.45, 0); m2.pose(t * 7, 1.2, [0, -0.35]); m2.expr(0, 0.1, 0.5); m2.group.updateMatrixWorld(true);
      UW.update(t, m2.head.localToWorld(V3(0, 0.05, 0.95))); shoot(UW.scene, V3(4.6, 2.3, 8.6), V3(0.3, 1.9, 0), 36, { exposure: 1.15 }); pill('20 FEET!', 540, 330, 1.1 * eob(seg(lt, 0.6, 0.85)), '#FFD43B'); });
    // F3 x-ray nose: the nostril valves snap shut, water bounces off — NOSE LOCK!
    const m3 = C.makeMoose(); XR.scene.add(m3.group); m3.group.rotation.y = 1.25; m3.group.position.set(0, -0.45, -0.4);
    const valveM = new THREE.MeshStandardMaterial({ color: '#FF8A3A', emissive: '#A0400A', emissiveIntensity: 0.8 }), valves = [];
    for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10, 0, Math.PI), valveM); v.position.set(s * 0.06, 0.06, 0.93); v.rotation.y = s * 0.3; m3.head.add(v); valves.push(v); }
    const drops = []; for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#7FD8FF' })); m3.head.add(d); drops.push(d); }
    xray(m3, [...valves, ...drops]);
    add('F3', TL.F3, (lt, d, t) => { const shut = seg(lt, 0.5, 0.75); valves.forEach((v, i) => { v.scale.set(1, 0.25 + 0.75 * shut, 1); v.rotation.z = (i ? 1 : -1) * 0.8 * (1 - shut); }); m3.pose(0, 0, [0, -0.1]); m3.expr(0, 0.3, 0);
      drops.forEach((dr, i) => { const ph = (lt * 0.8 + i / 16) % 1, bounce = shut > 0.9; dr.position.set(Math.sin(i * 2.3) * 0.13, 0.06 + Math.cos(i * 1.7) * 0.09, bounce ? 1.0 + Math.abs(Math.sin(ph * Math.PI)) * 0.12 : 1.15 - ph * 0.22); });
      m3.group.updateMatrixWorld(true); const hp = m3.head.localToWorld(V3(0, 0.15, 0.55)); shoot(XR.scene, hp.clone().add(V3(0.2 - 0.1 * lt / d, 0.25, 2.6 - 0.3 * lt / d)), hp, 30, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
      const vp = scr(valves[1].getWorldPosition(V3(0, 0, 0))); label('VALVES', 780, 560, vp[0], vp[1], eob(seg(lt, 0.3, 0.55))); pill('NOSE LOCK!', 540, 1560, eob(seg(lt, 0.75, 1.0)), '#FFD43B'); });
    // G underwater: finds a sports-car engine on the lake bed, mouth wide, GULP
    const UW2 = C.underwater(E, D.gradTex), m4 = C.makeMoose(); UW2.scene.add(m4.group); const eng = D.makeEngine(); eng.scale.setScalar(2.2); UW2.scene.add(eng);
    const car = C.makeMooserati(); UW2.scene.add(car.group); car.group.visible = false; const GL = TL.TR - TL.G, EP0 = V3(0.9, 0.02, 0.6);
    add('G', TL.G, (lt, d, t) => { m4.group.visible = true; m4.group.scale.setScalar(1); car.group.visible = false; const walk = seg(lt, 0, GL * 0.35);
      m4.group.position.set(lerp(-1.6, -0.2, walk), 0.25, 0); m4.group.rotation.set(0.12, 0.6, 0); m4.pose(t * 5, 1 - walk * 0.9, [0, -1.4 * seg(lt, GL * 0.3, GL * 0.45)]);
      const open = seg(lt, GL * 0.42, GL * 0.5) * (1 - seg(lt, GL * 0.62, GL * 0.68)), fly = seg(lt, GL * 0.47, GL * 0.62), gulpK = seg(lt, GL * 0.65, GL * 0.85), trem = seg(lt, GL * 0.85, GL);
      m4.mouth(open); m4.expr(0.6 * trem, gulpK > 0 && gulpK < 1 ? 0.9 : 0.15, 0.6 * seg(lt, GL * 0.3, GL * 0.4) * (1 - gulpK)); m4.gulp(gulpK); m4.body.position.x = 0.02 * Math.sin(t * 80) * trem;
      m4.group.updateMatrixWorld(true); const mp = m4.head.localToWorld(V3(0, -0.1, 0.95)); eng.visible = fly < 1; eng.position.copy(lerpV(EP0, mp, eio(fly))); eng.rotation.set(fly * 6, 0.6 + fly * 5, 0); eng.scale.setScalar(2.2 * (1 - 0.8 * fly));
      UW2.update(t, mp); shoot(UW2.scene, V3(-4.8, 2.0, 7.6).add(shake(0.01 * trem, t)), V3(0, 1.1, 0.3), 36, { exposure: 1.1 }); });
    // TR MOOSERATI! underwater morph, then it rockets up out of the lake
    const upPath = (t) => { const u = Math.max(0, t - LAUNCH); return V3(-0.2 + 5 * u, 0.02 + 1.0 * u + 1.3 * u * u, 0.3 * u); };
    add('TR', TL.TR - 0.03, (lt, d, t) => { const k = seg(t, T0, T0 + 0.45); m4.group.position.set(-0.2, 0.25, 0); m4.group.rotation.set(0.12, 0.6, 0); m4.gulp(1); m4.mouth(0); eng.visible = false; morph(m4, car, k, 1);
      car.group.position.copy(upPath(t)); car.group.rotation.set(t > LAUNCH ? -0.6 : 0, 0.9, 0); car.expr(0.9, 0.3, 0); car.spin(t * 40); car.burn(t > LAUNCH - 0.05, t);
      const F = fxOf(UW2.scene); burst(F.bits, V3(-0.2, 0.6, 0), t, T0 + 0.15, 2.5, 1, '#D8F4FF'); UW2.update(t * 2.5, car.group.position);
      const cp = car.group.position; shoot(UW2.scene, V3(-4.6 + 0.8 * Math.max(0, cp.x), 1.9 + 0.6 * cp.y, 7.2).add(shake(0.03 * seg(t, T0 + 0.45, LAUNCH), t)), lerpV(V3(0, 0.8, 0.3), cp.clone().add(V3(0, 0.5, 0)), seg(t, LAUNCH, LAUNCH + 0.4)), 38, { exposure: 1.1 });
      flash(1 - clamp(lt / 0.2)); pun('MOOSERATI!', seg(t, T0, T0 + 0.18), t); });
    // C1 VROOOM: bursts out of the lake and rips along the forest shore
    const cF = C.makeMooserati(); PM.scene.add(cF.group); cF.group.visible = false; const splash = mkPts(PM.scene, 220, 0.3, '#E6F7FF', THREE.NormalBlending, 0.85);
    const shore = (t) => { const u = clamp((t - C1) / CW[0]); if (u < 0.3) { const k = u / 0.3; return V3(lerp(0.6, -0.4, k), -0.3 + 2.0 * Math.sin(k * Math.PI * 0.85), lerp(-3.4, 1.4, k)); } const k = (u - 0.3) / 0.7; return V3(lerp(-0.4, 9, k), 0, 1.4); };
    add('C1', C1, (lt, d, t) => { m1.group.visible = false; cF.group.visible = true; const p = shore(t), v = shore(t + 0.02).sub(p); cF.group.position.copy(p); cF.group.rotation.set(0, Math.atan2(v.x, v.z), 0); cF.group.rotation.x = lt / d < 0.3 ? -0.3 : 0; cF.expr(0.9, 0.3, 0); cF.spin(t * 60); cF.burn(true, t);
      burst(splash, V3(0.6, 0, -3.4), t, C1, 4, 6); const F = fxOf(PM.scene); if (lt / d > 0.3) trail(F.smoke, (te) => shore(te).add(V3(-1, 0, 0)), t, C1 + 0.3 * d, 1.0, 0.6);
      shoot(PM.scene, V3(p.x * 0.8 + 0.4, 1.5, 7.4), V3(p.x + 0.8, Math.max(0.5, p.y + 0.4), 0.4), 42); m1.group.visible = true; cF.group.visible = false; });
    // C2 SKRRRT: a big drift on the mountain highway, tyre smoke
    const cD = C.makeMooserati(); HW.scene.add(cD.group);
    const drift = (t) => { const u = clamp((t - C2) / CW[1]); return { p: V3(2.2 * Math.sin(u * Math.PI) * u, 0, lerp(6, -16, u)), yaw: Math.PI + 1.15 * Math.sin(Math.min(1, u * 1.3) * Math.PI) }; };
    add('C2', C2, (lt, d, t) => { only(cD); const P = drift(t); cD.group.position.copy(P.p); cD.group.rotation.set(0, P.yaw, 0.05); cD.expr(1, 0.35, 0); cD.spin(t * 70); cD.burn(true, t);
      const F = fxOf(HW.scene); F.smoke.material.size = 1.4; trail(F.smoke, (te) => drift(te).p, t, C2, 1.8, 1.4);
      shoot(HW.scene, V3(5.2, 1.5, -2).add(shake(0.02, t)), cD.group.position.clone().add(V3(0, 0.4, 0)), 40); F.smoke.material.size = 0.9; });
    // C3 HONK-HONK: antlers swipe road signs off their posts
    const signs = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); box(0.08, 1.6, 0.08, mat('#8A8F99', { metalness: 0.6 }), 0, 0.8, 0, g);
      const pl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.04), [mat('#ddd'), mat('#ddd'), mat('#ddd'), mat('#ddd'), new THREE.MeshBasicMaterial({ map: signTex(['MOOSE', 'XING', 'SLOW', 'HONK'][i], ['#F2B90C', '#F2B90C', '#D3121B', '#1E7A3E'][i], i < 2 ? '#111' : '#fff') }), mat('#ddd')]);
      pl.position.y = 1.7; g.add(pl); g.position.set(-2.0, 0, -40 - i * 5); g.userData.pl = pl; HW.scene.add(g); signs.push(g); }
    const cH = C.makeMooserati(); HW.scene.add(cH.group); const hz = (t) => lerp(-34, -62, clamp((t - C3) / CW[2]));
    add('C3', C3, (lt, d, t) => { only(cH); const z = hz(t); cH.group.position.set(-1.45, 0, z); cH.group.rotation.set(0, Math.PI, 0.04 * Math.sin(t * 20)); cH.expr(1, 0.2, 0.3); cH.spin(t * 70); cH.burn(true, t);
      signs.forEach((g, i) => { const zi = -40 - i * 5, b = z < zi ? (zi - z) / 28 * CW[2] : 0; const pl = g.userData.pl; pl.position.set(-b * 4, 1.7 + b * 6 - 9 * b * b, -b * 3); pl.rotation.set(b * 9, b * 12, b * 6); });
      const F = fxOf(HW.scene); trail(F.smoke, (te) => V3(-1.45, 0, hz(te) + 1), t, C3, 0.8, 0.5);
      shoot(HW.scene, V3(1.8, 1.7, z + 6).add(shake(0.02, t)), V3(-1.6, 0.9, z - 1.5), 44); });
    // C4 WEEE: off a snowy cliff, flying over the valley
    const cC = C.makeMooserati(); CL.scene.add(cC.group);
    const cliff = (t) => { const u = clamp((t - C4) / CW[3]); if (u < 0.35) return V3(0, 0, lerp(9, 0, u / 0.35)); const q = (u - 0.35) * CW[3]; return V3(0, 2.2 * q - 4.5 * q * q, -14 * q); };
    add('C4', C4, (lt, d, t) => { const p = cliff(t); cC.group.position.copy(p); cC.group.rotation.set(lt / d > 0.35 ? -0.25 + 0.4 * (lt / d - 0.35) : 0, Math.PI, 0.1 * Math.sin(t * 6)); cC.expr(0.2, 0.0, 1); cC.spin(t * 60); cC.burn(true, t);
      const F = fxOf(CL.scene); F.smoke.material.color.set('#FFFFFF'); trail(F.smoke, (te) => cliff(te).add(V3(0, 0, 1)), t, C4, 1.0, 0.8);
      shoot(CL.scene, V3(15, 2.6, -5), lerpV(V3(0, -1.5, -5), p.clone(), 0.5), 50); });
    // C5 MOOO: down the highway and a leap into the lens
    const cK = C.makeMooserati(); HW.scene.add(cK.group); cast.push(cD, cH, cK);
    const leap = (t) => { const u = clamp((t - C5) / CW[4]); const j = seg(u, 0.45, 1); return V3(lerp(0.6, 0, j), 1.4 * Math.sin(j * Math.PI * 0.55), lerp(-26, -82.2, 0) + lerp(0, 20.4, eio(u))); };
    add('C5', C5, (lt, d, t) => { only(cK); const p = leap(t); cK.group.position.copy(p); cK.group.rotation.set(-0.3 * seg(lt / d, 0.45, 0.7), 0, 0); cK.expr(1, 0.3, 0); cK.spin(t * 80); cK.burn(true, t);
      const F = fxOf(HW.scene); trail(F.smoke, (te) => leap(te).add(V3(0, 0, -1)), t, C5, 1.0, 0.6);
      shoot(HW.scene, V3(0.1, 1.2, -3.6).add(shake(0.06 * seg(lt / d, 0.6, 1), t)), V3(0.4, 0.8, -20), 40); flash(seg(t, TL.END - 0.22, TL.END)); });
    add('END', TL.END, () => { flash(1); });
  }

  // ═══════════════════════════════════ BEARARI ═══════════════════════════════════
  function buildBear() {
    const PB = X.pond(E, D.gradTex), XR = ST.xrayStage(E), HW = D.highway(E), CL = cliffSet(false);
    X.highwayDetails(HW.scene, 'BEAR CREEK'); HW.trucks.forEach((tr) => (tr.visible = false));
    const bush = C.makeBerryBush(); PB.scene.add(bush); bush.position.set(1.05, 0, 0.55);
    const tents = [[-2.2, -1.6, 0.5], [2.6, -2.2, -0.4], [-4.2, 0.2, 0.9], [4.4, 1.6, -0.8]].map(([x, z, r], i) => { const tn = C.makeTent(); PB.scene.add(tn); tn.position.set(x, 0, z); tn.rotation.y = r; tn.userData.home = [x, z, r]; tn.children[0].material = tn.children[0].material.clone(); tn.children[0].material.color.set(['#F28C28', '#3FA9E0', '#E8443A', '#6CC04A'][i]); return tn; });
    const fire = C.makeCampfire(); PB.scene.add(fire.group); fire.group.position.set(-0.9, 0, -0.9);
    // F1 forest: a lazy bear munching berries
    const b1 = C.makeBear(); PB.scene.add(b1.group); const berry = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat('#C3122E', { roughness: 0.25, clearcoat: 1 })); PB.scene.add(berry);
    add('F1', 0, (lt, d, t) => { b1.group.position.set(-0.2, 0, 0); b1.group.rotation.set(0, 1.05, 0); const chew = Math.abs(Math.sin(t * 3.2)); b1.pose(0, 0, [0.1, -0.2 + 0.08 * chew]); b1.mouth(0.5 * chew); b1.expr(0, 0.65, 0); fire.flicker(t);
      b1.group.updateMatrixWorld(true); const m = b1.head.localToWorld(V3(0, -0.12, 0.62)), bh = V3(0.75, 0.55, 0.45), k = (t * 0.6) % 1; berry.visible = k < 0.6; berry.position.copy(lerpV(bh, m, seg(k, 0, 0.55)));
      tents.forEach((tn) => (tn.visible = false)); fire.group.visible = false; shoot(PB.scene, V3(2.2 + 0.3 * Math.sin(t * 0.3), 1.5, 5.6 - 0.4 * seg(t, 0, TL.F2)), V3(0.3, 0.6, 0.2), 36); tents.forEach((tn) => (tn.visible = true)); fire.group.visible = true; });
    // F2 the sprint: the bear blasts past a galloping horse — 56 KM/H!
    const horse = C.makeMoose({ horse: true }); PB.scene.add(horse.group); horse.group.visible = false;
    add('F2', TL.F2, (lt, d, t) => { bush.visible = false; berry.visible = false; horse.group.visible = true; const k = lt / d;
      horse.group.position.set(lerp(-3.2, 2.6, k), 0, -2.0); horse.group.rotation.set(0, Math.PI / 2, 0); horse.pose(t * 9, 0.7, [0, 0.1]); horse.expr(0, 0, 1);
      b1.group.position.set(lerp(-5.5, 6.5, eio(k)), 0, 0.5); b1.group.rotation.set(0, Math.PI / 2, 0); b1.pose(t * 15, 1, [0, 0.1], true); b1.mouth(0.4); b1.expr(0.8, 0.25, 0); fire.flicker(t);
      const F = fxOf(PB.scene); F.smoke.material.color.set('#C9B48A'); trail(F.smoke, (te) => V3(lerp(-5.5, 6.5, eio(clamp((te - TL.F2) / d))) - 0.6, 0, 0.5), t, TL.F2, 0.8, 0.5);
      tents.forEach((tn) => (tn.visible = false)); fire.group.visible = false; shoot(PB.scene, V3(b1.group.position.x * 0.55, 1.4, 8.4), V3(b1.group.position.x * 0.6 + 0.3, 0.8, -0.6), 40); tents.forEach((tn) => (tn.visible = true)); fire.group.visible = true;
      pill('56 KM/H!', 540, 330, 1.1 * eob(seg(lt, 0.8, 1.05)), '#FFD43B'); horse.group.visible = false; bush.visible = true; F.smoke.material.color.set('#DADADA'); });
    // F3 x-ray: the shoulder hump is a huge pumping muscle — POWER HUMP!
    const b3 = C.makeBear(); XR.scene.add(b3.group); b3.group.rotation.y = Math.PI / 2 + 0.25;
    const muscle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshStandardMaterial({ color: '#E0566E', emissive: '#6A1020', emissiveIntensity: 0.7, roughness: 0.4 })); muscle.position.set(0, 0.97, 0.26); b3.body.add(muscle);
    const fib = []; for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.3, 4, 6), new THREE.MeshBasicMaterial({ color: '#FFB0C0' })); f.position.set(-0.15 + i * 0.05, 0.98, 0.26); f.rotation.x = Math.PI / 2 - 0.3; b3.body.add(f); fib.push(f); }
    xray(b3, [muscle, ...fib]);
    add('F3', TL.F3, (lt, d, t) => { b3.pose(t * 8, 0.6, [0, 0], true); b3.expr(0.6, 0.25, 0); const pump = 1 + 0.12 * Math.abs(Math.sin(t * 8)); muscle.scale.set(1.1 * pump, 0.7 * pump, 1.3 * pump);
      shoot(XR.scene, V3(0.3, 1.6, 5.4 - 0.4 * lt / d), V3(0.05, 0.75, 0), 32, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
      const mp = scr(muscle.getWorldPosition(V3(0, 0, 0))); label('MUSCLE', 760, 560, mp[0], mp[1], eob(seg(lt, 0.3, 0.55))); pill('POWER HUMP!', 540, 1560, eob(seg(lt, 0.9, 1.15)), '#FFD43B'); });
    // G campsite: the bear sniffs a red racing engine by the fire and gulps it
    const racer = D.makeEngine(); racer.traverse((o) => { if (o.isMesh && o.material.color && o.material.metalness < 0.9) { o.material = o.material.clone(); o.material.color.set('#C3121B'); } }); racer.scale.setScalar(1.6); PB.scene.add(racer); racer.visible = false;
    const car = C.makeBearari(); PB.scene.add(car.group); car.group.visible = false; const GL = TL.TR - TL.G, RP = V3(0.75, 0, 0.6);
    add('G', TL.G, (lt, d, t) => { bush.visible = false; berry.visible = false; racer.visible = true; car.group.visible = false; b1.group.visible = true; b1.group.scale.setScalar(1); const walk = seg(lt, 0, GL * 0.3);
      b1.group.position.set(lerp(-1.8, -0.35, walk), 0, lerp(-0.6, -0.2, walk)); b1.group.rotation.set(0, 1.0, 0); b1.pose(t * 7, 1 - walk, [0, -0.5 * seg(lt, GL * 0.3, GL * 0.4)]);
      const open = seg(lt, GL * 0.42, GL * 0.48) * (1 - seg(lt, GL * 0.6, GL * 0.66)), fly = seg(lt, GL * 0.46, GL * 0.6), gulpK = seg(lt, GL * 0.62, GL * 0.82), trem = seg(lt, GL * 0.82, GL);
      b1.mouth(open); b1.expr(0.7 * trem, gulpK > 0 && gulpK < 1 ? 0.9 : 0.2, 0.7 * seg(lt, GL * 0.3, GL * 0.4) * (1 - gulpK)); b1.gulp(gulpK); b1.body.position.x = 0.015 * Math.sin(t * 80) * trem; fire.flicker(t);
      b1.group.updateMatrixWorld(true); const mp = b1.head.localToWorld(V3(0, -0.1, 0.62)); racer.visible = fly < 1; racer.position.copy(lerpV(RP, mp, eio(fly))).add(V3(0, Math.sin(fly * Math.PI) * 0.3, 0)); racer.rotation.set(fly * 7, 0.8 + fly * 6, 0); racer.scale.setScalar(1.6 * (1 - 0.75 * fly));
      shoot(PB.scene, V3(2.3, 1.3, 4.2).add(shake(0.008 * trem, t)), V3(-0.3, 0.7, -0.3), 36, { bloom: 0.08 + 0.08 * trem }); });
    // TR BEARARI! morph at the campsite, rev, launch
    const carPath = (t) => { const u = Math.max(0, t - LAUNCH); return V3(-0.35 + 0.84 * (1.5 * u + 16 * u * u), 0, -0.2 + 0.54 * (1.5 * u + 16 * u * u)); };
    add('TR', TL.TR - 0.03, (lt, d, t) => { const k = seg(t, T0, T0 + 0.45); racer.visible = false; bush.visible = false; b1.group.position.set(-0.35, 0, -0.2); b1.group.rotation.set(0, 1.0, 0); b1.gulp(1); b1.mouth(0); morph(b1, car, k, 1);
      car.group.position.copy(carPath(t)); car.group.rotation.set(0, 1.0, 0); car.expr(0.9, 0.3, 0); const rev = seg(t, T0 + 0.45, LAUNCH); car.spin(t * (t > T0 + 0.5 ? 60 : 10)); car.burn(t > LAUNCH - 0.05, t); car.group.rotation.x = -0.05 * Math.sin(t * 50) * rev; fire.flicker(t);
      const F = fxOf(PB.scene); burst(F.bits, V3(-0.35, 0.5, -0.2), t, T0 + 0.15, 3, 4, '#A87A48'); burst(F.sparks, V3(-0.35, 0.5, -0.2), t, T0 + 0.2, 4, 3); if (t > T0 + 0.5) trail(F.smoke, (te) => carPath(te).add(V3(-0.8, 0, -0.5)), t, T0 + 0.5, 1.4, 0.8);
      shoot(PB.scene, V3(2.6, 1.35, 5.0).add(shake(0.03 * rev + (t > LAUNCH ? 0.04 : 0), t)), V3(0.2, 0.55, 0), 38); flash(1 - clamp(lt / 0.2)); pun('BEARARI!', seg(t, T0, T0 + 0.18), t);
      b1.group.scale.setScalar(1); b1.group.visible = true; });
    // C1 GRRRR: tearing through the campsite, tents flying
    const cG = C.makeBearari(); PB.scene.add(cG.group); cG.group.visible = false;
    const camp = (t) => { const u = clamp((t - C1) / CW[0]); return V3(lerp(-7, 7, u), 0, 0.4 * Math.sin(u * 7)); };
    add('C1', C1, (lt, d, t) => { b1.group.visible = false; racer.visible = false; bush.visible = false; cG.group.visible = true; const p = camp(t), v = camp(t + 0.02).sub(p); cG.group.position.copy(p); cG.group.rotation.set(0, Math.atan2(v.x, v.z), 0); cG.expr(1, 0.3, 0); cG.spin(t * 70); cG.burn(true, t); fire.flicker(t);
      tents.forEach((tn) => { const [x, z, r] = tn.userData.home, hitT = C1 + (x + 7) / 14 * CW[0], b = Math.max(0, t - hitT); const near = Math.abs(z) < 2.5 ? 1 : 0.4; tn.position.set(x + b * 3 * near, b * 6 * near - 7 * b * b * near, z + b * 2 * Math.sign(z || 1) * near); if (tn.position.y < 0) tn.position.y = 0; tn.rotation.set(b * 6 * near, r + b * 4 * near, b * 5 * near); });
      const F = fxOf(PB.scene); F.smoke.material.color.set('#C9B48A'); trail(F.smoke, (te) => camp(te).add(V3(-1, 0, 0)), t, C1, 1.2, 0.8);
      shoot(PB.scene, V3(p.x * 0.6, 1.8, 7.0).add(shake(0.03, t)), V3(p.x * 0.7 + 0.5, 0.6, -0.4), 44); F.smoke.material.color.set('#DADADA'); b1.group.visible = true; cG.group.visible = false; tents.forEach((tn) => { const [x, z, r] = tn.userData.home; tn.position.set(x, 0, z); tn.rotation.set(0, r, 0); }); });
    // C2 ZOOM-ZOOM: overtaking three race cars on the highway
    const rivals = ['#2F6FC9', '#F2B134', '#3FBF7A'].map((c, i) => { const r = C.makeCar({ style: 'super', color: c, len: 1.8, wid: 0.82 }); HW.scene.add(r.group); r.group.rotation.y = Math.PI; return r; });
    const cZ = C.makeBearari(); HW.scene.add(cZ.group);
    const zoom = (t) => { const u = clamp((t - C2) / CW[1]); return V3(1.6 * Math.sin(u * Math.PI * 2.2), 0, lerp(4, -40, u)); };
    add('C2', C2, (lt, d, t) => { only(cZ, ...rivals); const p = zoom(t), v = zoom(t + 0.02).sub(p); cZ.group.position.copy(p); cZ.group.rotation.set(0, Math.atan2(v.x, v.z), 0); cZ.expr(1, 0.3, 0); cZ.spin(t * 80); cZ.burn(true, t);
      rivals.forEach((r, i) => { r.group.position.set([-1.6, 1.6, -0.2][i], 0, -6 - i * 10 - 9 * lt); r.spin(t * 40); });
      const F = fxOf(HW.scene); trail(F.fire, (te) => zoom(te).add(V3(0, 0.15, 1)), t, C2, 0.3, 0.1);
      shoot(HW.scene, p.clone().add(V3(2.6, 2.4, 7.4)).add(shake(0.02, t)), p.clone().add(V3(0, 0.4, -4)), 46); });
    // C3 HONEYYY: smashes straight through a honey truck, golden honey everywhere
    const truck = new THREE.Group(); HW.scene.add(truck); const pieces = [];
    const honeyTex = signTex('HONEY', '#F2B90C', '#6A3A0A');
    for (let i = 0; i < 4; i++) { const pc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 2.6), [mat('#F2C230'), mat('#F2C230'), mat('#F7D45A'), mat('#E0A820'), new THREE.MeshBasicMaterial({ map: honeyTex }), mat('#F2C230')]); pc.position.set((i % 2 - 0.5) * 1.1, 1.35, (Math.floor(i / 2) - 0.5) * 2.6); pc.castShadow = true; truck.add(pc); pieces.push(pc); pc.userData.home = pc.position.clone(); }
    box(2.2, 1.4, 1.4, mat('#2F6FC9', { clearcoat: 1 }), 0, 0.95, -3.4, truck); for (const [x, z] of [[1, 1.6], [-1, 1.6], [1, -1.6], [-1, -1.6], [1, -3.4], [-1, -3.4]]) { const w = tyre(0.32); w.rotation.y = Math.PI / 2; w.position.set(x, 0.32, z); truck.add(w); }
    truck.position.set(0, 0, -56); const honey = mkPts(HW.scene, 260, 0.28, '#F2A20C', THREE.NormalBlending, 0.95), honey2 = mkPts(HW.scene, 140, 0.5, '#FFC23A', THREE.NormalBlending, 0.9);
    const cH = C.makeBearari(); HW.scene.add(cH.group); const hzz = (t) => lerp(-44, -68, clamp((t - C3) / CW[2])), hitT = C3 + CW[2] * (( -54.7 + 44) / -24);
    add('C3', C3, (lt, d, t) => { only(cH); const z = hzz(t); cH.group.position.set(0, 0, z); cH.group.rotation.set(0, Math.PI, 0); cH.expr(1, 0.2, 0.4); cH.spin(t * 80); cH.burn(true, t);
      const b = Math.max(0, t - hitT); pieces.forEach((pc, i) => { const h = pc.userData.home, sx = i % 2 ? 1 : -1; pc.position.set(h.x + sx * b * 5, h.y + b * 5 - 6 * b * b, h.z - b * 6); pc.rotation.set(b * 4 * sx, b * 3, b * 5 * sx); if (pc.position.y < 1) pc.position.y = 1; });
      burst(honey, V3(0, 1.4, -55.5), t, hitT, 6, 6); burst(honey2, V3(0, 1.4, -55.5), t, hitT, 4, 5);
      shoot(HW.scene, V3(4.6, 2.0, -50).add(shake(b > 0 && b < 0.4 ? 0.07 : 0.015, t)), V3(0, 1.0, -56), 44); pieces.forEach((pc) => { pc.position.copy(pc.userData.home); pc.rotation.set(0, 0, 0); }); });
    // C4 ROOOAR: off a ramp over a waterfall
    const cW = C.makeBearari(); CL.scene.add(cW.group);
    const fallP = (t) => { const u = clamp((t - C4) / CW[3]); if (u < 0.35) return V3(0, u < 0.25 ? 0 : (u - 0.25) / 0.1 * 0.9, lerp(10, 0, u / 0.35)); const q = (u - 0.35) * CW[3]; return V3(0, 0.95 + 4.5 * q - 4.5 * q * q, -15 * q); };
    add('C4', C4, (lt, d, t) => { const p = fallP(t); cW.group.position.copy(p); cW.group.rotation.set(lt / d > 0.25 ? -0.3 + 0.35 * clamp((lt / d - 0.35) * 2) : 0, Math.PI, 0); cW.expr(0.9, 0.2, 0.4); cW.spin(t * 60); cW.burn(true, t);
      CL.fall.material.map.offset.y = -t * 1.6; setPts(CL.mist, (i) => [5.5 + (rnd(i) - 0.5) * 6, -14.5 + rnd(i + 1) * 3 + Math.sin(t + i) * 0.3, -0.5 - rnd(i + 2) * 4]);
      const F = fxOf(CL.scene); trail(F.fire, (te) => fallP(te).add(V3(0, 0.15, 1)), t, C4, 0.3, 0.1);
      shoot(CL.scene, V3(14, 3.0, 3.0), lerpV(V3(4, -4, -2), p.clone(), 0.5), 50); });
    // C5 BRRRAAA: down the highway and into the lens
    const cK = C.makeBearari(); HW.scene.add(cK.group); cast.push(cZ, cH, cK, ...rivals);
    const leap = (t) => { const u = clamp((t - C5) / CW[4]); const j = seg(u, 0.45, 1); return V3(lerp(-0.6, 0, j), 1.3 * Math.sin(j * Math.PI * 0.55), lerp(-26, -5.6, eio(u))); };
    add('C5', C5, (lt, d, t) => { only(cK); truck.visible = false; const p = leap(t); cK.group.position.copy(p); cK.group.rotation.set(-0.3 * seg(lt / d, 0.45, 0.7), 0, 0); cK.expr(1, 0.3, 0); cK.spin(t * 80); cK.burn(true, t);
      const F = fxOf(HW.scene); trail(F.smoke, (te) => leap(te).add(V3(0, 0, -1)), t, C5, 1.0, 0.6);
      shoot(HW.scene, V3(0.1, 1.15, -3.6).add(shake(0.06 * seg(lt / d, 0.6, 1), t)), V3(-0.3, 0.75, -20), 40); flash(seg(t, TL.END - 0.22, TL.END)); truck.visible = true; });
    add('END', TL.END, () => { flash(1); });
  }
}
