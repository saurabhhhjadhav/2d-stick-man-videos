// CAT-ERPILLAR (?mod=catmeme): fact intro (liquid cats, floating collarbones) → the cat swallows a pillar → CAT-ERPILLAR!
// → WIGGLE (living room) → NOM-NOM (garden) → MEOOOW (coils up a skyscraper) → STRETCHHH (living bridge) → MEOW-TERFLY (cocoon → into the lens).
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as X from './core/detail.js';
import * as ST from './core/sets.js';
import * as N from './core/nature.js';
import * as C from './core/critters.js';
import * as CT from './core/cat.js';
import { follow, focusLight } from './core/direct.js';
import { pill, label } from './core/look2d.js';
import { noise3 } from './core/sdf.js';
import { TLS } from './tl.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });
const box = (w, h, d, m, x, y, z, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };

export function buildShots(E) {
  const TL = TLS.cat, S = [], cam = camera(30), dot = K.softDot(); cam.near = 0.05; cam.far = 1600; cam.updateProjectionMatrix(); let BL = () => {};
  const LOOK = { aperture: 0.0004, maxblur: 0.004, bloom: 0.07, bloomThreshold: 0.93, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.95, sat: 1.1, con: 1.1, lift: -0.015, ao: 0.6 };
  const ZOOM = 1.6; const shoot = (scene, pos, look, fov = 36, x = {}) => { pos = look.clone().add(pos.clone().sub(look).multiplyScalar(x.zoom ?? ZOOM)); cam.fov = Math.min(55, fov * 1.1); cam.updateProjectionMatrix(); cam.position.copy(pos); cam.lookAt(look); E.render(scene, cam, { ...LOOK, focus: pos.distanceTo(look), ...x }); BL(); };
  const shake = (a, t) => V3(Math.sin(t * 71) * a, Math.cos(t * 63) * a, Math.sin(t * 57) * a * 0.5);
  const scr = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * 1080, (1 - p.y) / 2 * 1920]; };
  const flash = (k) => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(255,255,255,${Math.min(1, k)})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const pun = (txt, k, t, y = 1440, size = 170) => { if (k <= 0) return; const sh = 7 * Math.sin(t * 70); ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#4A0608'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0); const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#FFF2B0'); gr.addColorStop(0.45, '#FFC21E'); gr.addColorStop(0.55, '#FF4A1E'); gr.addColorStop(1, '#C3121B');
    ctx.fillStyle = gr; ctx.fillText(txt, 0, 0); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.strokeText(txt, 0, -4); ctx.restore(); };
  const mkPts = (scene, n, size, color, op = 0.9, blend = THREE.NormalBlending) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: op, depthWrite: false, blending: blend }));
    p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; p.visible = false; scene.add(p); return p; };
  const burst = (p, c, t, t0, speed = 3, grav = 4) => { if (t < t0 || t > t0 + 1.5) { p.visible = false; return; } const b = t - t0, a = p.geometry.attributes.position.array, n = a.length / 3;
    for (let i = 0; i < n; i++) { const an = rnd(i) * 6.28, e = rnd(i + 5) * 1.3 - 0.1, v = speed * (0.4 + rnd(i + 9)); a[i * 3] = c.x + Math.cos(an) * Math.cos(e) * v * b; a[i * 3 + 1] = c.y + Math.sin(e) * v * b - grav * b * b; a[i * 3 + 2] = c.z + Math.sin(an) * Math.cos(e) * v * b; }
    p.geometry.attributes.position.needsUpdate = true; p.visible = true; };
  const add = (id, at, draw) => S.push({ id, at, draw });
  const [C1, C2, C3, C4, C5] = TL.C.map((c) => c[0]), CW = TL.C.map((c) => c[1]), T0 = TL.TR;
  const sky = (scene, stops) => { scene.background = D.gradTex(stops); scene.environment = E.envMap; scene.environmentIntensity = 0.4; };

  // ═════ YARD: lawn, a wooden fence with a narrow gap, trees, bushes, a stone pillar ═════
  const YARD = new THREE.Scene(); sky(YARD, [[0, '#4F9BEA'], [0.6, '#A7D3F7'], [1, '#E8F4FC']]); YARD.fog = new THREE.Fog('#DCEBF7', 25, 90);
  const ysun = N.bounceLights(YARD, { sunPos: [5, 8, 6], box: 7 });
  const yg = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), N.groundMat()); yg.rotation.x = -Math.PI / 2; yg.receiveShadow = true; YARD.add(yg);
  const fence = new THREE.Group(); YARD.add(fence);
  for (let i = -16; i <= 16; i++) { const x = i * 0.17 + (i > 0 ? 0.07 : i < 0 ? -0.07 : 0); if (i === 0) continue; const h = 1.25 + (i % 2) * 0.05;
    const pl = box(0.15, h, 0.03, N.woodMat([0.075, h / 2, 0.015], { tone: ['#C8A27A', '#BC966E', '#D2AE86'][(i + 30) % 3], seed: i * 1.7 }), x, h / 2, 0, fence); pl.rotation.z = (rnd(i) - 0.5) * 0.02; }
  for (const y of [0.3, 1.0]) box(5.8, 0.06, 0.03, N.woodMat([2.9, 0.03, 0.015], { tone: '#A88058', seed: y * 9 }), 0, y, -0.04, fence);
  [[-2.6, -3.2], [2.8, -3.6], [-4.5, -1.5], [4.4, -2.0]].forEach(([x, z], i) => { const t = N.fractalTree(i + 11, { height: 3.6 + rnd(i) * 1.2, depth: 4, sun: V3(5, 8, 6) }); t.position.set(x, 0, z); YARD.add(t); });
  N.poisson(10, 4, 0.7, 3).forEach(([x, z], i) => { const f = N.fern(i + 3, 0.5 + rnd(i) * 0.3, V3(5, 8, 6)); f.position.set(x - 5, 0, z - 2.2 + (z > 1.5 ? -1.4 : 0)); YARD.add(f); });
  const marble = N.rockMat({ stone: '#E4DED2', moss: '#7FA05A', mossAmt: 0.35 });
  const pillar = CT.makePillar(marble, 1.1); pillar.position.set(1.35, 0, 1.7); YARD.add(pillar);
  const bushes = [-2.6, -1.4, -0.2].map((x, i) => { const b = C.makeBerryBush(); b.position.set(x, 0, 3.4); b.scale.setScalar(0.9); YARD.add(b); return b; });
  const leafBits = mkPts(YARD, 160, 0.09, '#4FAE46'), silkBits = mkPts(YARD, 140, 0.07, '#FFFFFF');
  const cat = CT.makeCat(); YARD.add(cat.group);
  const catY = CT.makeCaterpillar(14); YARD.add(catY.group); catY.group.visible = false;
  const coc = CT.makeCocoon(); YARD.add(coc.group); coc.group.visible = false; const fly = CT.makeMeowterfly(); YARD.add(fly.group); fly.group.visible = false;
  const yKey = focusLight(YARD, { pos: [2.5, 4, 4], intensity: 30 });

  // F1: the cat squeezes through the narrow gap in the fence like toothpaste
  add('F1', 0, (lt, d, t) => { cat.group.visible = true; catY.group.visible = false; coc.group.visible = false; fly.group.visible = false; pillar.visible = false; bushes.forEach((b) => (b.visible = false));
    const k = eo(seg(t, 0, 2.9)), z = lerp(-0.35, 0.5, k); cat.group.position.set(0, 0, z); cat.group.rotation.set(0, 0, 0); cat.group.scale.setScalar(1.6);
    // squash: each part of the body thins out as it passes the gap (body z is local; the gap sits at world z = 0)
    const squeeze = (zz) => Math.exp(-((zz) ** 2) / 0.018); cat.body.scale.set(1 - 0.62 * squeeze(z + 0.05), 1 + 0.12 * squeeze(z + 0.05), 1 + 0.25 * squeeze(z));
    cat.neck.scale.set(1 - 0.35 * squeeze(z + 0.45), 1, 1); cat.pose(t * 9, 0.7, [0, -0.05]); cat.mouth(0); cat.expr(0.2, 0.15, 0.3 * squeeze(z + 0.2)); yKey.setTarget(V3(0, 0.4, z));
    shoot(YARD, V3(3.3, 1.15, 3.0), V3(0, 0.45, 0.4), 34); });
  // F2: STUDIO — the cat pours itself into a little glass jar. LIQUID?!
  const STU = K.studio(E); const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.62, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: '#E8F6FF', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
  jar.position.y = STU.TOP + 0.31; STU.scene.add(jar); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.015, 8, 40), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.1, transparent: true, opacity: 0.5 })); rim.rotation.x = Math.PI / 2; rim.position.y = STU.TOP + 0.62; STU.scene.add(rim);
  const jarBase = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshPhysicalMaterial({ color: '#DDEFFF', transparent: true, opacity: 0.4 })); jarBase.rotation.x = -Math.PI / 2; jarBase.position.y = STU.TOP + 0.005; STU.scene.add(jarBase);
  const cat2 = CT.makeCat(); STU.scene.add(cat2.group);
  add('F2', TL.F2, (lt, d, t) => { const k = eio(seg(lt, 0.3, 1.6)); cat2.group.position.set(0, STU.TOP + lerp(0.7, 0.01, k), lerp(0.2, -0.02, k)); cat2.group.rotation.set(lerp(0.6, 0, k), -0.4 + 0.4 * k, 0); cat2.group.scale.setScalar(1.7);
    cat2.body.scale.set(lerp(1, 1.25, k), lerp(1, 0.75, k), lerp(1, 0.62, k)); cat2.neck.position.set(0, lerp(0.33, 0.4, k), lerp(0.24, 0.05, k)); cat2.pose(0, 0, [0, 0.15 * k]); cat2.mouth(0.2 * k); cat2.expr(0, k > 0.9 ? 0.55 : 0.15, 0.5);
    shoot(STU.scene, V3(0, STU.TOP + 1.1, 3.6), V3(0, STU.TOP + 0.45, 0), 30, { exposure: 0.9 }); pill('LIQUID?!', 540, 330, 1.15 * eob(seg(lt, 1.3, 1.55)), '#FFD43B'); });
  // F3a: X-RAY — two floating collarbones slide inward, the shoulders fold
  const XR = ST.xrayStage(E), cat3 = CT.makeCat(); XR.scene.add(cat3.group); cat3.group.scale.setScalar(2.6); cat3.group.rotation.y = 0.75;
  const boneM = new THREE.MeshStandardMaterial({ color: '#F4F1E6', emissive: '#6A7A80', emissiveIntensity: 0.4, roughness: 0.4 }), hotM = new THREE.MeshStandardMaterial({ color: '#FF9A3A', emissive: '#C0500A', emissiveIntensity: 0.9 });
  const bones = []; for (let i = 0; i < 16; i++) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), boneM); v.position.set(0, 0.27 + 0.02 * Math.sin(i * 0.4), 0.22 - i * 0.028); cat3.body.add(v); bones.push(v); }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), boneM); skull.scale.set(1, 0.85, 1.05); cat3.neck.add(skull); bones.push(skull);
  const clav = [-1, 1].map((s) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.06, 4, 8), hotM); c.rotation.z = Math.PI / 2 - s * 0.3; cat3.body.add(c); return c; });
  const legBones = cat3.legs.map((h) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8), boneM); b.position.y = -0.1; h.add(b); return b; });
  { const keep = [...bones, ...clav, ...legBones]; cat3.group.traverse((o) => { if (o.isMesh && !keep.includes(o)) { o.material = ST.xrayMaterial('#4FD1E8', 0.9); o.castShadow = false; } }); }
  const F3b = TL.F3 + (TL.G - TL.F3) * 0.5;
  add('F3a', TL.F3, (lt, d, t) => { const fold = eio(seg(lt, 0.7, 1.6)) * (1 - eio(seg(lt, d - 0.5, d - 0.1)));
    clav.forEach((c, i) => c.position.set((i ? 1 : -1) * lerp(0.075, 0.03, fold), 0.29, 0.17)); cat3.legs.forEach((h, i) => { if (i < 2) h.position.x = (i ? -1 : 1) * lerp(0.075, 0.035, fold); });
    cat3.body.scale.set(1 - 0.35 * fold, 1, 1); cat3.pose(0, 0, [0, 0]); cat3.expr(0, 0.1, 0); cat3.group.rotation.y = 0.75 + 0.15 * Math.sin(lt * 0.5);
    shoot(XR.scene, V3(0.4, 1.4, 3.4), V3(0, 0.62, 0), 32, { bloom: 0.25, bloomThreshold: 0.6, exposure: 0.95, aperture: 0.0002 });
    const cp = scr(clav[1].getWorldPosition(V3(0, 0, 0))); label('COLLARBONES', 770, 520, cp[0], cp[1], eob(seg(lt, 0.4, 0.65))); pill('FLOATING BONES!', 540, 1560, eob(seg(lt, 1.0, 1.25)), '#FFD43B'); });
  // F3b: STUDIO — if the head fits, the body follows: into a crate through a tiny hole
  const crate = new THREE.Group(); STU.scene.add(crate); crate.position.set(0, STU.TOP, -0.35);
  box(1.1, 0.55, 0.6, N.woodMat([0.55, 0.275, 0.3], { tone: '#B88A5A', seed: 3 }), 0, 0.275, 0, crate);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), mat('#1A0F08', { roughness: 1 })); hole.position.set(0, 0.2, 0.302); crate.add(hole);
  const cat4 = CT.makeCat(); STU.scene.add(cat4.group);
  add('F3b', F3b, (lt, d, t) => { jar.visible = rim.visible = jarBase.visible = false; cat2.group.visible = false; crate.visible = true; cat4.group.visible = true;
    const k = eio(seg(lt, 0.3, d - 0.3)), z = lerp(1.2, -0.75, k); cat4.group.position.set(0, STU.TOP, z); cat4.group.rotation.set(0, Math.PI, 0); cat4.group.scale.setScalar(1.5);
    const wall = -0.05, sq = (zz) => Math.exp(-((zz - wall) ** 2) / 0.02); cat4.body.scale.set(1 - 0.6 * sq(z - 0.05), 1 - 0.45 * sq(z - 0.05), 1 + 0.3 * sq(z)); cat4.pose(t * 8, 0.6, [0, -0.25]); cat4.expr(0, 0.1, 0.3);
    shoot(STU.scene, V3(1.6, STU.TOP + 0.8, 2.6), V3(0, STU.TOP + 0.3, -0.1), 32, { exposure: 0.9 }); jar.visible = rim.visible = jarBase.visible = true; cat2.group.visible = true; crate.visible = false; cat4.group.visible = false; });
  STU.scene.add(crate); crate.visible = false; cat4.group.visible = false;
  // G: YARD — the cat spots the pillar, unhinges its jaw like a snake and swallows the whole thing
  const GL = TL.TR - TL.G, P0 = V3(1.35, 0, 1.7);
  const catG = (lt) => V3(lerp(-0.3, 0.75, eio(seg(lt, 0, GL * 0.3))), 0, lerp(0.6, 1.45, eio(seg(lt, 0, GL * 0.3))));
  add('G', TL.G, (lt, d, t) => { bushes.forEach((b) => (b.visible = false)); cat.group.visible = true; catY.group.visible = false; pillar.visible = true; cat.body.scale.set(1, 1, 1); cat.neck.scale.set(1, 1, 1); cat.group.scale.setScalar(1.6);
    const p = catG(lt); cat.group.position.copy(p); cat.group.rotation.set(0, Math.atan2(P0.x - p.x, P0.z - p.z), 0); cat.pose(t * 9, 1 - seg(lt, 0, GL * 0.3), [0, 0.6 * seg(lt, GL * 0.3, GL * 0.4)]);
    const wide = eio(seg(lt, GL * 0.42, GL * 0.52)) * (1 - seg(lt, GL * 0.7, GL * 0.76)), fly = eio(seg(lt, GL * 0.5, GL * 0.7)), gul = seg(lt, GL * 0.72, GL * 0.9), stretch = seg(lt, GL * 0.55, GL * 0.8);
    cat.mouth(0, wide); cat.expr(0.4, gul > 0 && gul < 1 ? 0.9 : 0.15, 0.7 * seg(lt, GL * 0.3, GL * 0.42)); cat.gulp(gul); cat.body.scale.set(1 + 0.15 * stretch, 1, 1 + 0.9 * stretch); cat.body.position.x = 0.01 * Math.sin(t * 90) * seg(lt, GL * 0.85, GL);
    cat.group.updateMatrixWorld(true); const mp = cat.head.localToWorld(V3(0, -0.06, 0.12)); pillar.position.copy(P0.clone().lerp(mp, fly)); pillar.position.y = lerp(0, mp.y - 0.5 * (1 - fly), fly); pillar.rotation.set(fly * 1.4, 0, 0); pillar.scale.setScalar(1 - 0.88 * fly); pillar.visible = fly < 1;
    yKey.setTarget(p.clone().add(V3(0, 0.4, 0))); shoot(YARD, V3(1.1, 1.35, 5.6).add(shake(0.006 * seg(lt, GL * 0.85, GL), t)), V3(0.95, 0.55, 1.5), 36); });
  // TR: CAT-ERPILLAR! segments pop out one by one behind the head, 28 little paws, ears curl into antennae
  const lineY = (head) => (s) => head.clone().add(V3(-s, 0, 0));
  const yardSlither = (t) => { const u = Math.max(0, t - (T0 + 0.95)); return V3(0.9 - 2.6 * u - 1.2 * u * u, 0, 1.45); };
  add('TR', TL.TR - 0.03, (lt, d, t) => { pillar.visible = false; bushes.forEach((b) => (b.visible = false)); const k = seg(t, T0, T0 + 0.6); cat.group.visible = k < 0.35; cat.group.scale.setScalar(1.6 * (1 - k * 1.5)); catY.group.visible = k > 0.15;
    catY.group.scale.setScalar(1.6); const hp = yardSlither(t).multiplyScalar(1 / 1.6); catY.place((s) => hp.clone().add(V3(s, 0, 0)), t, { grow: 14 * eo(seg(t, T0 + 0.1, T0 + 0.75)), walk: t > T0 + 0.9 ? 1.4 : 0.3 });
    catY.antenna(seg(t, T0 + 0.25, T0 + 0.6)); catY.expr(0.7, 0.2, 0.6); catY.mouth(0.5 + 0.4 * Math.sin(t * 12) * seg(t, T0, T0 + 2));
    burst(silkBits, V3(0.9, 0.4, 1.45), t, T0 + 0.15, 2.5, 2); yKey.setTarget(V3(0.3, 0.4, 1.45));
    const hx = yardSlither(t).x; shoot(YARD, V3(hx - 2.4, 1.3, 3.9).add(shake(0.025 * seg(t, T0, T0 + 0.6) * (1 - seg(t, T0 + 0.6, T0 + 1)), t)), V3(hx + 0.6, 0.45, 1.45), 40, { zoom: 2.0 }); flash(1 - clamp(lt / 0.2)); pun('CAT-ERPILLAR!', seg(t, T0, T0 + 0.18), t); });

  // ═════ C1 WIGGLE: living room — slinks in an S under the coffee table, knocks the lamp over ═════
  const ROOM = new THREE.Scene(); sky(ROOM, [[0, '#F3E3C8'], [1, '#F7EBD8']]); N.bounceLights(ROOM, { sky: '#FFF4E0', ground: '#C89A6A', water: '#FFD8A0', sunCol: '#FFE2B0', sunPos: [3, 6, 5], box: 6 });
  box(30, 0.02, 30, N.woodMat([15, 0.01, 15], { tone: '#A8723F', seed: 5 }), 0, 0.005, 0, ROOM); box(30, 6, 0.1, new THREE.MeshStandardMaterial({ color: '#EBD9BE', roughness: 0.95 }), 0, 3, -1.95, ROOM);
  for (let i = 0; i < 26; i++) box(0.24, 0.04, 9, N.woodMat([0.12, 0.02, 4.5], { tone: ['#B07A4A', '#A8723F', '#B88352'][i % 3], seed: i * 2.3 }), -3.1 + i * 0.245, 0.02, 0, ROOM);
  const wallM = new THREE.MeshStandardMaterial({ color: '#EBD9BE', roughness: 0.95 }); box(7, 3, 0.1, wallM, 0, 1.5, -1.9, ROOM); box(0.1, 3, 6, wallM, -3.2, 1.5, 0.8, ROOM);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), N.woodMat([1.4, 1.4, 0.01], { tone: '#7A3A6A', seed: 9 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.4, 0.045, 0.2); ROOM.add(rug);
  const sofaM = CT.makeCat ? new THREE.MeshPhysicalMaterial({ color: '#3F7FA8', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#9FD0F0') }) : null;
  box(2.4, 0.42, 0.9, sofaM, -0.6, 0.25, -1.3, ROOM); box(2.4, 0.6, 0.25, sofaM, -0.6, 0.7, -1.7, ROOM); for (const s of [-1, 1]) box(0.25, 0.6, 0.9, sofaM, -0.6 + s * 1.2, 0.45, -1.3, ROOM);
  const table = new THREE.Group(); ROOM.add(table); table.position.set(0.5, 0, 0.15); box(1.1, 0.06, 0.6, N.woodMat([0.55, 0.03, 0.3], { tone: '#6A4224', seed: 4 }), 0, 0.52, 0, table);
  for (const [x, z] of [[-0.48, -0.24], [0.48, -0.24], [-0.48, 0.24], [0.48, 0.24]]) box(0.05, 0.5, 0.05, N.woodMat([0.025, 0.25, 0.025], { tone: '#5A361C', seed: x * 7 + z }), x, 0.25, z, table);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 16), mat('#F2F2F2', { clearcoat: 0.5 })); mug.position.set(0.2, 0.6, 0.05); table.add(mug);
  const lamp = new THREE.Group(); ROOM.add(lamp); lamp.position.set(1.9, 0, -0.9); box(0.3, 0.04, 0.3, mat('#2A2A2A'), 0, 0.02, 0, lamp); box(0.03, 1.3, 0.03, mat('#2A2A2A', { metalness: 0.6 }), 0, 0.67, 0, lamp);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.3, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#F6E2B0', roughness: 0.9, side: THREE.DoubleSide, emissive: '#FFC870', emissiveIntensity: 0.4 })); shade.position.y = 1.35; lamp.add(shade);
  const catR = CT.makeCaterpillar(14); ROOM.add(catR.group); catR.group.scale.setScalar(1.3);
  const sCurve = (q) => V3(-3 + q * 0.92, 0, 0.75 * Math.sin(q * 1.5) + 0.2).multiplyScalar(1 / 1.3);
  add('C1', C1, (lt, d, t) => { const q0 = 1.0 + 2.6 * lt; catR.place((s) => sCurve(q0 - s * 1.2), t, { walk: 1.6 }); catR.antenna(1); catR.expr(0.5, 0.1, 0.8); catR.mouth(0.4 + 0.3 * Math.sin(t * 14));
    const hx = sCurve(q0).x * 1.3, fall = eio(seg(hx, 1.45, 1.9)); lamp.rotation.z = -1.45 * fall; lamp.position.x = 1.9 + 0.25 * fall; table.rotation.z = 0.04 * follow(t, C1 + 0.7, { freq: 25, damp: 6 }); mug.position.y = 0.6 + 0.02 * Math.abs(follow(t, C1 + 0.7, { freq: 25 }));
    const hp = sCurve(q0).multiplyScalar(1.3); shoot(ROOM, V3(0.4 + hp.x * 0.3, 2.6, 5.8), V3(0.2 + hp.x * 0.3, 0.45, -0.3), 46); });

  // ═════ C2 NOM-NOM: garden — chomps through three bushes, leaves everywhere ═════
  const bushLine = (q) => V3(-4.6 + q, 0, 3.4).multiplyScalar(1 / 1.6);
  add('C2', C2, (lt, d, t) => { bushes.forEach((b) => (b.visible = true)); cat.group.visible = false; pillar.visible = false; catY.group.visible = true; catY.group.scale.setScalar(1.6); const q0 = 1.2 + 2.6 * lt;
    catY.place((s) => bushLine(q0 - s * 1.6), t, { walk: 1.4 }); catY.antenna(1); catY.expr(0.6, 0.1, 0.4); catY.mouth(Math.abs(Math.sin(t * 16)));
    const hx = bushLine(q0).x * 1.6; bushes.forEach((b, i) => { const eat = seg(hx, b.position.x - 0.45, b.position.x + 0.35); b.scale.setScalar(0.9 * (1 - 0.92 * eat)); b.visible = eat < 1; });
    const near = bushes.find((b) => Math.abs(hx - b.position.x) < 0.5); if (near) burst(leafBits, V3(hx + 0.2, 0.5, 3.4), t, t - ((t * 4) % 1) * 0.25, 2.2, 3); else leafBits.visible = false;
    yKey.setTarget(V3(hx, 0.4, 3.4)); shoot(YARD, V3(hx + 1.6, 1.5, 7.4), V3(hx - 0.3, 0.45, 3.4), 40); bushes.forEach((b) => { b.scale.setScalar(0.9); b.visible = true; }); });

  // ═════ C3 MEOOOW: city — coils up a skyscraper ═════
  const CS = D.cityStreet(E); X.cityDetails(CS.scene); const wtex = X.canvasTex(256, 1024, (g, w, h) => { g.fillStyle = '#7C93A8'; g.fillRect(0, 0, w, h); for (let y = 0; y < 40; y++) for (let x = 0; x < 8; x++) { g.fillStyle = rnd(x * 40 + y) > 0.7 ? '#FFE9A8' : '#2E4256'; g.fillRect(8 + x * 31, 8 + y * 25.4, 22, 16); } }, 1, 1);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 16, 1.0), new THREE.MeshPhysicalMaterial({ map: wtex, roughness: 0.4, metalness: 0.3 })); tower.position.set(0, 8, -2.4); tower.castShadow = tower.receiveShadow = true; CS.scene.add(tower);
  const catC = CT.makeCaterpillar(30); CS.scene.add(catC.group); catC.group.scale.setScalar(1.6);
  const RR = 0.8, helix = (q) => { const a = q / RR; return V3(RR * Math.sin(a), Math.max(0, q * 0.32), -2.4 + RR * Math.cos(a)).multiplyScalar(1 / 1.6); };
  const helixUp = (q) => { const a = q / RR; return V3(Math.sin(a), 0.15, Math.cos(a)).normalize(); };
  add('C3', C3, (lt, d, t) => { const q0 = 8.5 + 7 * eio(lt / d); catC.place((s) => helix(q0 - s * 1.55), t, { up: (s) => helixUp(q0 - s * 1.55), walk: 1.5, lift: 0.1 }); catC.antenna(1); catC.expr(0.3, 0.0, 1); catC.mouth(0.9);
    const hp = helix(q0).multiplyScalar(1.6); shoot(CS.scene, V3(3.2, 0.5 + hp.y * 0.55, 4.2).add(shake(0.012, t)), V3(0, Math.max(1.4, hp.y * 0.75), -2.4), 48); });

  // ═════ C4 STRETCHHH: river — becomes a living bridge, two cars drive over its back ═════
  const RIV = new THREE.Scene(); sky(RIV, [[0, '#5AA4EC'], [0.6, '#B0D8F6'], [1, '#EAF5FC']]); RIV.fog = new THREE.Fog('#DCEBF7', 25, 90); N.bounceLights(RIV, { sunPos: [-4, 8, 5], box: 7 });
  const rg = new THREE.PlaneGeometry(60, 60, 160, 160); rg.rotateX(-Math.PI / 2); const rp = rg.attributes.position;
  
  rg.computeVertexNormals(); const rground = new THREE.Mesh(rg, N.groundMat()); rground.receiveShadow = true; RIV.add(rground);
  const river = N.lakeWater(60, 3.6, { tint: '#3E9CB0', deep: '#1B5A72', flow: [0.5, 0] }); river.position.set(0, 0.012, 0); RIV.add(river);
  N.poisson(30, 3, 1.2, 9).forEach(([x, z], i) => { const r = new THREE.Mesh(N.rockGeo(0.2 + rnd(i) * 0.25, i + 7), N.rockMat()); r.position.set(x - 15, 0.02, (z < 1.5 ? -1 : 1) * (1.75 + z * 0.25)); RIV.add(r); });
  [[-5, -5], [-1.5, -6], [3, -5.5], [6, -4], [-6, 4.5], [-9, 9]].forEach(([x, z], i) => { const t = N.fractalTree(i + 21, { height: 3.8, depth: 4, sun: V3(-4, 8, 5) }); t.position.set(x, 0, z); RIV.add(t); });
  const catB = CT.makeCaterpillar(14); RIV.add(catB.group); const BS = 1.7; catB.group.scale.setScalar(BS);
  const cars = ['#E8443A', '#2F6FC9'].map((c) => { const k = C.makeCar({ style: 'pickup', color: c, len: 1.75, wid: 0.84 }); k.group.scale.setScalar(0.22); RIV.add(k.group); return k; });
  add('C4', C4, (lt, d, t) => { const st = eio(seg(lt, 0, 0.55)), gap = lerp(0.1, 0.19, st), Lb = 14.7 * gap * BS;
    const arch = (s) => { const q = clamp(1 - s / Lb); return V3(0, 0.3 + 0.45 * Math.sin(Math.PI * q), -Lb / 2 + q * Lb).multiplyScalar(1 / BS); };
    catB.place(arch, t, { gap, walk: 0.3 }); catB.antenna(1); catB.expr(0.8, 0.2, 0.2); catB.mouth(0.9); river.setTime(t);
    cars.forEach((cr, i) => { const s = Lb * clamp(1 - seg(lt, 0.45 + i * 0.25, d) ), a = arch(s).multiplyScalar(BS), b = arch(Math.max(0, s - 0.05)).multiplyScalar(BS);
      cr.group.visible = lt > 0.45 + i * 0.25; cr.group.position.copy(a).add(V3(0, 0.36, 0)); cr.group.lookAt(b.clone().add(V3(0, 0.36, 0))); cr.spin(t * 40); });
    shoot(RIV, V3(5.2, 1.7, 4.8), V3(0, 0.55, 0), 44, { ao: 0 }); });

  // ═════ C5 MEOW-TERFLY: cocoon wraps up, shakes, bursts, the cat-butterfly flies INTO the lens ═════
  const CC = V3(0.2, 0, 2.2);
  add('C5', C5, (lt, d, t) => { bushes.forEach((b) => (b.visible = false)); cat.group.visible = false; pillar.visible = false; const wrap = eio(seg(lt, 0, 0.55)), shk = seg(lt, 0.5, 1.15), b = Math.max(0, lt - 1.15);
    catY.group.visible = wrap < 0.95; catY.group.scale.setScalar(1.6); const spiral = (s) => { const a = s * 2.2; const r = 0.15 + s * 0.13 * (1 - wrap * 0.6); return V3(CC.x + r * Math.cos(a), 0, CC.z + r * Math.sin(a)).multiplyScalar(1 / 1.6); };
    catY.place(spiral, t, { walk: 0.4 }); catY.antenna(1); catY.expr(0, 0.6, 0);
    coc.group.visible = wrap > 0.05 && b < 1.2; coc.group.position.set(CC.x, 0.62, CC.z); coc.group.scale.setScalar(Math.max(0.05, wrap)); coc.group.rotation.set(0.12 * Math.sin(t * 40) * shk, 0, 0.12 * Math.cos(t * 37) * shk); coc.strand.visible = false; coc.burst(b * 0.9);
    burst(silkBits, V3(CC.x, 0.8, CC.z), t, C5 + 1.15, 3.5, 2.5);
    fly.group.visible = b > 0; const fk = eio(clamp(b / (d - 1.15))); fly.group.position.copy(V3(CC.x, 0.7, CC.z).lerp(V3(0.1, 1.25, 6.2), fk)); fly.group.position.y += 0.15 * Math.sin(t * 9);
    fly.group.rotation.set(-0.35, 0, 0.1 * Math.sin(t * 5)); fly.group.scale.setScalar(0.4 + 0.6 * eo(clamp(b * 2.5))); fly.flap(t, 18); fly.expr(0.2, 0.0, 1); fly.mouth(0.7);
    yKey.setTarget(V3(CC.x, 0.6, CC.z)); shoot(YARD, V3(0.15, 1.3, 7.0).add(shake(0.04 * seg(lt, 0.9, 1.2) * (1 - seg(lt, 1.2, 1.5)), t)), V3(0.15, 0.8, 2.4), 38); flash(seg(t, TL.END - 0.22, TL.END)); });
  add('END', TL.END, () => flash(1));
  return { shots: S.map((s) => ({ id: s.id, at: s.at, draw: (lt, d, t, blit) => { BL = blit; s.draw(lt, d, t); } })), cues: [] };
}
