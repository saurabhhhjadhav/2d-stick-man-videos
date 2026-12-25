// HYDROGEN BOMB vs COUGHING BABY — anime battle, 17 s. Four beats: bomb intro → baby → Six-Warhead Storm → "keh."
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/dent.js';

// ───────────── TWEAK HERE ─────────────
// SONG: Ogryzek – AURA, used from 8.382 s → video 0 = song 8.382. Beat = 0.3367 s. Drop 1 = 15.0, break = 34.5, drop 2 = 37.0
export const CFG = {
  SONG_START: 8.382, END: 50.0, BEAT: 0.3367,
  B1: 0, B1B: 3.55, B2: 6.58, B3: 12.98,               // flyover · cruise · baby stillness · bomb looms overhead
  IGNITE0: 15.0, C1: 16.01,                           // DROP 1: round 1 dive → COUGH 1 (knock-back)
  IGNITE: 18.37, HANG: [19.7, 20.39], WAVE_HIT: 21.39, // round 2: split into six warheads, formation, staggered hits every BEAT
  C2: 23.75,                                           // COUGH 2: smoke blown away, bomb knocked back
  ROUND2: 25.77, SPIRAL: 28.5, FREEZE: 34.5,           // round 3: plasma charge → spiral dive → frozen at the song break
  SNAP: 35.66, SQUEEZE: 36.2, CA: 37.0,                // break hits: snap-zoom, eye squeeze, DROP 2 = cough 3 (the bomb tanks it)
  SNAP2: 39.69, SQUEEZE2: 40.1, COUGH: 40.37,         // second snap-zoom → cough 4 destroys it
  SKYBOOM: 43.06,                                      // the bomb detonates high in the sky
  HOLD_BEFORE_COUGH: 0.2, IMPACT_FRAMES: 4, IGNITE_IMPACT_FRAMES: 2, HITSTOP_FRAMES: 3,
  SHOCK_INTENSITY: 1.0, SHOCK_SPEED: 7.5, RGB_SPLIT: 12, SKY_DARK: 0.25,
  LIGHTNING: [1.85, 4.6, 9.1, 11.5, 22.4, 27.0],
};
// ──────────────────────────────────────
const ei = (x) => x * x * x;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const FR = 1 / 24;

export function buildShots(E) {
  const S = [], add = (o) => (S.push(o), o), cam = camera(30), dot = K.softDot();
  const LOOK = { aperture: 0.0004, maxblur: 0.004, bloom: 0.35, bloomThreshold: 0.8, vignette: 0.65, warm: 0.04, grain: 0.03, exposure: 1.0, sat: 1.0, con: 1.25, lift: -0.02 };
  const F = D.animeField(E, dot), baby = D.makeRealBaby(), bomb = D.makeHBomb(); F.scene.add(baby.group, bomb.group);
  const minis = Array.from({ length: 6 }, () => { const m = D.makeHBomb(); m.group.scale.setScalar(0.3); F.scene.add(m.group); return m; });
  const pts = (n, size, color, blend = THREE.NormalBlending, op = 0.8) => { const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: op, depthWrite: false, blending: blend })); p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.frustumCulled = false; F.scene.add(p); return p; };
  const contrail = pts(500, 0.9, '#F4F4F4', THREE.NormalBlending, 0.5), mtrails = pts(900, 0.45, '#FFFFFF', THREE.NormalBlending, 0.45);
  const pollen = pts(120, 0.025, '#FF8A3A', THREE.AdditiveBlending, 0.9), dust = pts(700, 0.16, '#8A7A68', THREE.NormalBlending, 0.35), embers = pts(260, 0.06, '#FFB04A', THREE.AdditiveBlending, 1);
  const fire = pts(600, 0.12, '#FFE08A', THREE.AdditiveBlending, 1);
  const flares = Array.from({ length: 7 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#FFD8A0', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 })); F.scene.add(s); return s; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 128), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; F.scene.add(ring);
  const ring2 = ring.clone(); ring2.material = ring.material.clone(); ring2.material.color.set('#FF9A5A'); F.scene.add(ring2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFB080', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); F.scene.add(dome);
  const setPts = (p, f) => { const a = p.geometry.attributes.position.array, n = a.length / 3; for (let i = 0; i < n; i++) { const v = f(i); if (v) { a[i * 3] = v[0]; a[i * 3 + 1] = v[1]; a[i * 3 + 2] = v[2]; } else a[i * 3 + 1] = -99; } p.geometry.attributes.position.needsUpdate = true; p.visible = true; };
  const hideFX = () => { [contrail, mtrails, pollen, dust, embers, fire].forEach((p) => (p.visible = false)); flares.forEach((f) => (f.visible = false)); ring.visible = ring2.visible = dome.visible = false; minis.forEach((m) => (m.group.visible = false)); bomb.group.visible = false; };
  // world clock with hitstops: frozen during the impact frames + hitstop after the cough, and briefly at ignition
  const W = (t) => { let w = t; const a = CFG.COUGH, da = (CFG.IMPACT_FRAMES + CFG.HITSTOP_FRAMES) * FR; if (t > a) w -= Math.min(t - a, da); const b = CFG.IGNITE, db = CFG.IGNITE_IMPACT_FRAMES * FR; if (t > b) w -= Math.min(t - b, db); return w; };
  const flash = (t) => CFG.LIGHTNING.reduce((m, l) => { const d = t - l; return d < 0 || d > 0.25 ? m : Math.max(m, 1.6 * Math.exp(-d * 18) * (d > 0.08 && d < 0.12 ? 0.3 : 1)); }, 0);
  const darkK = (t) => CFG.SKY_DARK * seg(t, CFG.B3, CFG.B3 + 1.5) * (1 - seg(t, CFG.COUGH + 0.4, CFG.COUGH + 2.6));
  const render = (f, x = {}, t = 0) => { const k = darkK(t); E.render(F.scene, cam, { ...LOOK, focus: cam.position.distanceTo(f), exposure: LOOK.exposure * (1 - 0.35 * k) * (1 + flash(t)), sat: LOOK.sat + 0.35 * k, con: LOOK.con + 0.15 * k, vignette: LOOK.vignette + 0.35 * k, t, ...x }); };
  // ── 2D VFX ──
  const tmp = document.createElement('canvas'); tmp.width = 1080; tmp.height = 1920; const tctx = tmp.getContext('2d');
  const tint = document.createElement('canvas'); tint.width = 1080; tint.height = 1920; const ictx = tint.getContext('2d');
  const rgbSplit = (px) => { if (px <= 0) return; tctx.clearRect(0, 0, 1080, 1920); tctx.drawImage(ctx.canvas, 0, 0);
    for (const [col, dx] of [['#FF0000', px], ['#0040FF', -px]]) { ictx.globalCompositeOperation = 'source-over'; ictx.clearRect(0, 0, 1080, 1920); ictx.drawImage(tmp, 0, 0); ictx.globalCompositeOperation = 'multiply'; ictx.fillStyle = col; ictx.fillRect(0, 0, 1080, 1920);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(tint, dx, 0); ctx.restore(); } };
  const inkFrame = (cx, cy, invert, seed) => { tctx.clearRect(0, 0, 1080, 1920); tctx.drawImage(ctx.canvas, 0, 0); ctx.save(); ctx.filter = `grayscale(1) contrast(3.2) brightness(1.1) ${invert ? 'invert(1)' : ''}`; ctx.drawImage(tmp, 0, 0); ctx.restore(); ctx.filter = 'none';
    ctx.save(); ctx.fillStyle = invert ? '#FFFFFF' : '#000000'; for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283 + rnd(i + seed) * 0.06, r0 = 160 + 160 * rnd(i + seed + 1), w = 0.012 + 0.03 * rnd(i + seed + 2); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - w) * r0, cy + Math.sin(a - w) * r0); ctx.lineTo(cx + Math.cos(a) * 1600, cy + Math.sin(a) * 1600); ctx.lineTo(cx + Math.cos(a + w) * r0, cy + Math.sin(a + w) * r0); ctx.fill(); }
    ctx.strokeStyle = invert ? '#000' : '#FFF'; ctx.lineWidth = 9; ctx.lineJoin = 'miter'; for (let k = 0; k < 5; k++) { let x = cx, y = cy, a = k * 1.256 + seed; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 9; j++) { a += (rnd(k * 9 + j + seed) - 0.5) * 1.3; x += Math.cos(a) * 95; y += Math.sin(a) * 95; ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore(); };
  const focusIn = (cx, cy, k) => { if (k <= 0) return; ictx.save(); ictx.globalCompositeOperation = 'source-over'; ictx.clearRect(0, 0, 1080, 1920); const g = ictx.createRadialGradient(cx, cy, 120, cx, cy, 900); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.7 * k})`); ictx.fillStyle = g; ictx.fillRect(0, 0, 1080, 1920); ictx.restore(); ctx.drawImage(tint, 0, 0);
  };
  const edgeStreaks = (k, t) => { return; if (k <= 0) return; ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.5 * k})`; for (let i = 0; i < 40; i++) { const y = (rnd(i) * 1920 + t * 2400 * (0.6 + rnd(i + 1))) % 1920, L = 120 + 220 * rnd(i + 2), side = i % 2; ctx.lineWidth = 2 + 4 * rnd(i + 3); ctx.beginPath(); const x = side ? 1080 - 40 * rnd(i + 5) : 40 * rnd(i + 5); ctx.moveTo(x, y); ctx.lineTo(x + (side ? -1 : 1) * 30, y + L); ctx.stroke(); } ctx.restore(); };
  const card = (txt, sub, y, col, k, t, jitter = 0, rot = -0.07, size = 128) => { if (k <= 0) return; ctx.save(); const j = jitter * 6; ctx.translate(540 + Math.sin(t * 90) * j, y + Math.cos(t * 83) * j); ctx.rotate(rot); const sc = eob(clamp(k)); ctx.scale(sc, sc);
    ctx.font = `900 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w); ctx.lineWidth = size * 0.22; ctx.strokeStyle = '#0A0A12'; ctx.strokeText(txt, 0, 0); ctx.fillStyle = col; ctx.fillText(txt, 0, 0);
    if (sub) { ctx.font = '800 48px Poppins'; ctx.lineWidth = 12; ctx.strokeText(sub, 0, size * 0.78); ctx.fillStyle = '#FFFFFF'; ctx.fillText(sub, 0, size * 0.78); } ctx.restore(); };
  const toScreen = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * 1080, (1 - p.y) / 2 * 1920]; };
  const shake = (amp, t) => V3(Math.sin(t * 73) * amp, Math.cos(t * 67) * amp, Math.sin(t * 59) * amp * 0.5);
  const BP = V3(0, 0, 0); baby.group.position.copy(BP);
  // ── extra FX for the song cut ──
  const boomFire = pts(6 * 140, 0.6, '#FFB24A', THREE.AdditiveBlending, 1), smoke = pts(6 * 160, 1.2, '#6A5A50', THREE.NormalBlending, 0.6);
  const skyFire = pts(900, 0.9, '#FFC070', THREE.AdditiveBlending, 1);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#FFE2B0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); F.scene.add(glow);
  const bombMats = []; bomb.group.traverse((o) => { if (o.material && o.material.emissive && !bombMats.includes(o.material)) { o.material = o.material.clone(); bombMats.push(o.material); } });
  const heat = (k) => bombMats.forEach((m) => { m.emissive.setRGB(1.0 * k, 0.45 * k, 0.12 * k); m.emissiveIntensity = 0.7 * k; });
  const hideAll = () => { hideFX(); baby.head.rotation.x = 0; contrail.material.opacity = 0.5; [boomFire, smoke, skyFire].forEach((p) => (p.visible = false)); glow.visible = false; heat(0); bomb.group.scale.setScalar(1); };
  const FOV = (f) => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
  const babyIdle = (t) => { baby.root.scale.set(1, 1 + 0.012 * Math.sin(t * 2.6), 1); const bl = (a) => seg(t, a, a + 0.05) * (1 - seg(t, a + 0.09, a + 0.14)); baby.blink(Math.max(bl(1.6), bl(8.5), bl(11.2), bl(17.6), bl(24.6), bl(24.95), bl(33.9))); };
  const B = CFG.BEAT, UP = V3(0, 1, 0);
  const aim = (obj, dir, roll = 0) => { obj.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); if (roll) obj.rotateY(roll); };
  const gaze = (target, k = 1) => { // head + eyes toward a world point (baby faces +z when group rotation is 0)
    const d = target.clone().sub(V3(0, 0.45, 0)); const ry = baby.group.rotation.y; const lx = Math.sin(-ry) * d.z + Math.cos(-ry) * d.x, lz = Math.cos(-ry) * d.z - Math.sin(-ry) * d.x;
    const az = Math.atan2(lx, lz), el = Math.atan2(d.y, Math.hypot(lx, lz)); baby.look(clamp(az / 1.0, -1, 1) * k, clamp(el / 0.8, -1, 1) * k); baby.head.rotation.x = -clamp(el, -0.2, 0.6) * 0.5 * k; };
  // ── bomb flight path through the intro (world time), a smooth spline: far away → over-the-shoulder approach → low pass over the baby → circles back → parks overhead
  const KT = [0, 2.7, 4.4, 5.4, 6.6, 9.0, 11.2, 12.98];
  const KP = [V3(-10, 12, -75), V3(-6, 9.5, -38), V3(-2.5, 5.8, -11), V3(0.3, 3.4, -0.6), V3(9, 5.5, 9), V3(17, 8.5, -10), V3(-4, 12, -19), V3(0, 11.5, -0.8)];
  const curve = new THREE.CatmullRomCurve3(KP, false, 'centripetal');
  const flyU = (t) => { t = clamp(t, 0, KT[KT.length - 1]); let i = 0; while (i < KT.length - 2 && t > KT[i + 1]) i++; const s = clamp((t - KT[i]) / (KT[i + 1] - KT[i])); return (i + s) / (KT.length - 1); };
  const flyP = (t) => curve.getPoint(flyU(t));
  const flyBomb = (t) => { const p = flyP(t), v = flyP(t + 0.05).sub(p); bomb.group.position.copy(p); const nose = v.lengthSq() > 1e-6 ? v : V3(0, -1, 0);
    const park = seg(t, 12.2, 12.98); aim(bomb.group, nose.normalize().lerp(V3(0, -1, 0), park), t * 1.2); bomb.burn(t, 1); return p; };
  // Round 1: from the hover, straight dive → COUGH 1 knocks it flying → it recovers to the hover again
  const HOV = V3(0, 11.5, -0.8), HIT1 = V3(0, 4.7, 0), FLUNG1 = V3(1.5, 15, -9), HOV2 = V3(0, 11, -2);
  const r1P = (w) => { const C1 = CFG.C1; if (w < CFG.IGNITE0) return HOV.clone().add(V3(0, 0.12 * Math.sin(w * 2), 0));
    if (w < C1) { const k = clamp((w - CFG.IGNITE0) / (C1 - CFG.IGNITE0)); return lerpV(HOV, HIT1, k * k); }
    const q = w - C1; if (q < 1.3) return lerpV(HIT1, FLUNG1, eo(clamp(q / 1.3))); return lerpV(FLUNG1, HOV2, eio(clamp((q - 1.3) / (CFG.IGNITE - C1 - 1.3)))); };
  // Round 2: six warheads split off at IGNITE, ring formation, staggered dives onto the baby, COUGH 2 blows the smoke away and knocks the bomb back
  const ang = (i) => i / 6 * 6.283 + 0.3;
  const hitP = (i) => V3(Math.cos(ang(i)) * (0.55 + 0.2 * (i % 2)), 0.05, Math.sin(ang(i)) * (0.5 + 0.15 * (i % 3)));
  const wh = (i, w) => { const out = V3(Math.cos(ang(i)) * 3.0, 11.8 + 0.3 * Math.sin(ang(i) * 2), Math.sin(ang(i)) * 2.2 - 2);
    const p = lerpV(HOV2, out, eo(clamp((w - CFG.IGNITE) / 0.9))); const hit = CFG.WAVE_HIT + i * B, d0 = hit - 1.0, dk = clamp((w - d0) / 1.0);
    return { p: lerpV(p, hitP(i), dk * dk), dive: dk, hit, done: w >= hit }; };
  const FLUNG2 = V3(-1.5, 16, -11);
  const r2P = (w) => { const C2 = CFG.C2; if (w < C2) return HOV2.clone().add(V3(0, 0.15 * Math.sin(w * 2), 0)); const q = w - C2;
    if (q < 1.0) return lerpV(HOV2, FLUNG2, eo(clamp(q / 1.0))); return lerpV(FLUNG2, HOV, eio(clamp((q - 1.0) / (CFG.ROUND2 - C2 - 1.0)))); };
  const boomAt = (w) => {
    setPts(boomFire, (n) => { const i = Math.floor(n / 140), age = w - (CFG.WAVE_HIT + i * B); if (age < 0 || age > 1.1) return null; const c = hitP(i), a = rnd(n) * 6.283, b = rnd(n + 1) * 1.57, r = (0.4 + 1.1 * rnd(n + 2)) * eo(clamp(age / 0.35));
      return [c.x + Math.cos(a) * Math.cos(b) * r, c.y + Math.sin(b) * r * 1.2 + age * 0.8, c.z + Math.sin(a) * Math.cos(b) * r]; });
    const clear = seg(w, CFG.C2, CFG.C2 + 0.9);
    setPts(smoke, (n) => { const i = Math.floor(n / 160), age = w - (CFG.WAVE_HIT + i * B) - 0.1; if (age < 0 || clear >= 1) return null; const c = hitP(i), a = rnd(n + 7) * 6.283, r = (0.3 + 1.6 * rnd(n + 8)) * eo(clamp(age / 1.4)) + 0.2;
      const push = eo(clear) * 9; return [c.x + Math.cos(a) * (r + push), 0.2 + rnd(n + 9) * 1.6 * eo(clamp(age / 1.2)) + age * 0.2 + clear * 1.5, c.z + Math.sin(a) * (r + push)]; });
    smoke.material.opacity = 0.7 * (1 - clear); };
  // a non-final cough: mini shockwave, grass bend, ink frames, chromatic split
  const miniCough = (t, C, strength) => { const dt = t - C; if (dt < 0) return 0; baby.cough(seg(t, C, C + FR) * (1 - seg(t, C + 0.4, C + 0.7)));
    if (dt < 1.6) { ring.visible = ring2.visible = true; dome.visible = false; ring.position.set(0, 0.04, 0); ring.scale.set(Math.max(0.01, 6 * dt), Math.max(0.01, 6 * dt), 1); ring.material.opacity = 0.6 * Math.exp(-dt * 2.2);
      ring2.position.set(0, 0.6, 0); ring2.scale.set(Math.max(0.01, 4.5 * dt), Math.max(0.01, 4.5 * dt), 1); ring2.material.opacity = 0.6 * Math.exp(-dt * 2); dome.scale.set(5 * dt + 0.01, 2.5 * dt + 0.01, 5 * dt + 0.01); dome.material.opacity = 0.16 * Math.exp(-dt * 3); }
    return strength * Math.exp(-dt * 1.2); };
  const coughFX = (t, C, scr) => { const fi = Math.floor((t - C) / FR); if (t >= C && fi < 2) { inkFrame(scr[0], scr[1], fi === 1, 11 + fi); rgbSplit(CFG.RGB_SPLIT * 1.2); } else if (t >= C && t < C + 0.25) rgbSplit(CFG.RGB_SPLIT * 0.5); };
  const mouthScr = () => toScreen(baby.mouth.getWorldPosition(new THREE.Vector3()));
  const grade = (t, x = {}) => ({ exposure: LOOK.exposure * (1 - 0.35 * darkK(t)) * (1 + flash(t)) * (x.boost || 1), ...x });

  // 0 · TITLE — two-shot: the baby in the field, the bomb a tiny streak far away in the sky
  add({ id: 'TITLE', at: 0, note: 'title two-shot: baby + distant bomb', draw(lt, d, t, blit) {
    hideAll(); FOV(40); baby.group.visible = true; baby.group.rotation.set(0, -0.25, 0); baby.cough(0); babyIdle(t); F.updateGrass(t);
    const p = flyBomb(t); bomb.group.visible = true; gaze(p, 0.9); baby.wind(0.1 * Math.sin(t * 2));
    setPts(contrail, (i) => { const a = i / 500 * 2.5; const q = flyP(t - a); return [q.x + (rnd(i) - 0.5) * (0.3 + a), q.y + (rnd(i + 1) - 0.5) * (0.3 + a), q.z + (rnd(i + 2) - 0.5) * 0.6]; });
    setPts(pollen, (i) => [(rnd(i) - 0.5) * 3, 0.1 + ((rnd(i + 1) + t * 0.03) % 1) * 1.4, (rnd(i + 3) - 0.5) * 2]);
    const k = eio(clamp(lt / 2.7)); cam.position.set(lerp(1.5, 1.2, k), 0.42, lerp(3.6, 3.1, k)); const f = V3(-0.9, 1.25, -4); cam.lookAt(f); render(V3(0, 0.4, 0), { aperture: 0.0002 }, t); blit();
    const tk = (a) => seg(lt, a, a + 0.2) * (1 - seg(lt, 2.4, 2.65));
    card('COUGHING BABY', null, 330, '#4FC3FF', tk(0.15), t, 0.4, -0.06, 120); card('vs', null, 470, '#FFFFFF', tk(0.3), t, 0.4, -0.06, 90); card('HYDROGEN BOMB', null, 610, '#FF4F4F', tk(0.45), t, 0.4, -0.06, 120);
  } });
  // 1 · OVER THE SHOULDER — behind the baby, the bomb grows from a dot to huge
  add({ id: 'OTS', at: 2.7, note: 'over-the-shoulder: bomb approaches, gets bigger', draw(lt, d, t, blit) {
    hideAll(); FOV(40); baby.group.visible = true; baby.group.rotation.set(0, Math.PI - 0.15, 0); baby.cough(0); babyIdle(t); F.updateGrass(t);
    const p = flyBomb(t); bomb.group.visible = true; gaze(p, 1);
    setPts(contrail, (i) => { const a = i / 500 * 2.0; const q = flyP(t - a); return [q.x + (rnd(i) - 0.5) * (0.2 + a * 0.6), q.y + (rnd(i + 1) - 0.5) * (0.2 + a * 0.6), q.z + (rnd(i + 2) - 0.5) * 0.4]; });
    const sh = 0.04 * seg(t, 3.8, 4.4); cam.position.set(0.5, 0.8, 0).add(shake(sh, t)); cam.position.z = lerp(2.1, 1.7, eio(clamp(lt / 1.7)));
    const f = lerpV(V3(-0.2, 1.6, -12), p, 0.35); cam.lookAt(f); render(V3(0, 0.5, 0), { aperture: 0.0002 }, t); blit(); edgeStreaks(seg(t, 3.9, 4.4) * 0.7, t);
  } });
  // 2 · THE PASS — low angle in front of the baby, the bomb screams right over its head and past the camera
  add({ id: 'PASS', at: 4.4, note: 'low angle: bomb roars over the baby, head tracks it', draw(lt, d, t, blit) {
    hideAll(); FOV(50); baby.group.visible = true; baby.group.rotation.set(0, 0, 0); baby.cough(0); babyIdle(t);
    const p = flyBomb(t); bomb.group.visible = true; gaze(p, 1); const near = Math.exp(-((t - 5.4) ** 2) / 0.08);
    F.updateGrass(t, { r: 99, s: 0.5 * near }); baby.wind(0.9 * near * Math.sin(t * 40));
    setPts(contrail, (i) => { const a = i / 500 * 1.5; const q = flyP(t - a); return [q.x + (rnd(i) - 0.5) * (0.2 + a * 0.8), q.y + (rnd(i + 1) - 0.5) * (0.2 + a * 0.8), q.z + (rnd(i + 2) - 0.5) * 0.4]; });
    contrail.material.opacity = 0.28; cam.position.set(1.3, 0.22, 2.6).add(shake(0.02 + 0.12 * near, t)); const f = lerpV(V3(0, 1.6, -2), p, 0.25); f.y = Math.max(f.y, 1.4); cam.lookAt(f);
    render(V3(0, 0.5, 0), { aperture: 0.0002, bloom: 0.4 + 0.3 * near }, t); blit(); edgeStreaks(0.4 + 0.6 * near, t); if (near > 0.8) rgbSplit(CFG.RGB_SPLIT * 0.4);
  } });
  // 3 · WATCH — the bomb circles back in the background, the baby turns to follow it, then it parks overhead
  add({ id: 'WATCH', at: CFG.B2, note: 'baby turns to watch the bomb circle back and park overhead', draw(lt, d, t, blit) {
    hideAll(); FOV(42); baby.group.visible = true; baby.cough(0); babyIdle(t); F.updateGrass(t);
    const p = flyBomb(t); bomb.group.visible = true; const sp = flyP(t - 0.25), u = V3(sp.x, 0, sp.z).normalize(), az = Math.atan2(u.x, u.z); baby.group.rotation.y = az * 0.55; gaze(p, 1);
    setPts(contrail, (i) => { const a = i / 500 * 2.5; const q = flyP(t - a); if (t - a < 6.0) return null; return [q.x + (rnd(i) - 0.5) * (0.3 + a), q.y + (rnd(i + 1) - 0.5) * (0.3 + a), q.z + (rnd(i + 2) - 0.5) * 0.6]; });
    setPts(pollen, (i) => [(rnd(i) - 0.5) * 3, 0.1 + ((rnd(i + 1) + t * 0.03) % 1) * 1.4, (rnd(i + 3) - 0.5) * 2]);
    FOV(55); const side = V3(-u.z, 0, u.x).multiplyScalar(1.1); cam.position.copy(u.clone().multiplyScalar(-4.0).add(side).add(V3(0, 0.75, 0)));
    const f = lerpV(V3(0, 0.7, 0), p, 0.2); cam.lookAt(f); render(V3(0, 0.5, 0), { aperture: 0.0003 }, t); blit();
  } });
  // 4 · ROUND 1 — the bomb looms, DROP 1: straight dive, COUGH 1 flings it away, it comes back
  add({ id: 'R1', at: CFG.B3, note: 'loom, dive on the drop, cough 1 knock-back', draw(lt, d, t, blit) {
    hideAll(); baby.group.visible = true; baby.group.rotation.set(0, 0, 0); babyIdle(t); const w = t;
    const p = r1P(w); bomb.group.visible = true; bomb.group.position.copy(p);
    if (w < CFG.C1) aim(bomb.group, V3(0, -1, 0), w * (1 + 4 * seg(w, CFG.IGNITE0, CFG.C1))); else { const q = w - CFG.C1; aim(bomb.group, V3(Math.sin(q * 5), -Math.cos(q * 5), 0.3).lerp(V3(0, -1, 0), seg(q, 1.3, 2.2)), q * 6); }
    bomb.burn(w, w < CFG.C1 ? 0.7 + 0.5 * seg(w, CFG.IGNITE0, CFG.C1) : 0.4); baby.cough(0); gaze(p, 1); const kb = miniCough(t, CFG.C1, 0.7);
    F.updateGrass(t, t >= CFG.C1 ? { r: 6 * (t - CFG.C1), s: 0.8 * Math.exp(-(t - CFG.C1) * 0.9) } : { r: 99, s: 0.3 * seg(w, CFG.IGNITE0, CFG.C1) }); baby.wind(t >= CFG.C1 ? kb * Math.sin(t * 30) : 0.3 * seg(w, CFG.IGNITE0, CFG.C1) * Math.sin(t * 25));
    if (w > CFG.IGNITE0 && w < CFG.C1 + 1.3) setPts(contrail, (i) => { const a = i / 500 * 0.8; const q = r1P(Math.max(CFG.IGNITE0, w - a)); return [q.x + (rnd(i) - 0.5) * 0.3, q.y + (w < CFG.C1 ? 2.0 : -0.3) + (rnd(i + 1) - 0.5) * 0.3, q.z + (rnd(i + 2) - 0.5) * 0.3]; });
    let f;
    if (t < CFG.IGNITE0) { FOV(45); const k = eio(clamp((t - CFG.B3) / 2.02)); cam.position.set(lerp(2.4, 1.6, k), 0.9, lerp(14, 12, k)); f = V3(0, 5.4, -0.4); }
    else if (t < CFG.C1 + 0.05) { FOV(50); const k = clamp((t - CFG.IGNITE0) / (CFG.C1 - CFG.IGNITE0)); cam.position.copy(lerpV(V3(9, 1.4, 11), V3(8, 1.2, 10), k)); f = V3(0, 3.8, 0); }
    else { FOV(52); const q = clamp((t - CFG.C1) / (CFG.IGNITE - CFG.C1)); cam.position.copy(lerpV(V3(1.0, 0.5, 9), V3(1.8, 0.8, 12), eio(q))); f = lerpV(V3(0, 3, -1), V3(0, 6.5, -2), eio(clamp(q * 1.5))); }
    cam.position.add(shake(0.012 + (t > CFG.IGNITE0 && t < CFG.C1 ? 0.04 : 0) + 0.15 * kb, t)); cam.lookAt(f);
    const fl = t >= CFG.C1 + 2 * FR ? Math.exp(-(t - CFG.C1) * 7) : 0;
    render(f, grade(t, { aperture: 0.0003, bloom: 0.45 + 0.6 * fl, boost: 1 + 0.9 * fl }), t); blit();
    if (t > CFG.B3 + 0.6 && t < CFG.IGNITE0) { const c = toScreen(V3(0, 0.4, 0)); focusIn(c[0], c[1], seg(t, CFG.B3 + 0.6, CFG.IGNITE0) * 0.6); }
    coughFX(t, CFG.C1, mouthScr()); if (t > CFG.IGNITE0 && t < CFG.C1) edgeStreaks(0.8, t);
  } });
  // 5 · ROUND 2 — split into six warheads, dives + explosions engulf the baby, COUGH 2 blows the smoke away and knocks the bomb back
  add({ id: 'R2', at: CFG.IGNITE, note: 'six-warhead storm, fire + smoke, cough 2', draw(lt, d, t, blit) {
    hideAll(); baby.group.visible = true; baby.group.rotation.set(0, 0, 0); babyIdle(t); const w = W(t);
    const bp = r2P(w); bomb.group.visible = true; bomb.group.position.copy(bp); if (w < CFG.C2) aim(bomb.group, V3(0, -1, 0), w); else { const q = w - CFG.C2; aim(bomb.group, V3(-Math.sin(q * 4), -Math.cos(q * 4), -0.3).lerp(V3(0, -1, 0), seg(q, 1.0, 1.8)), q * 7); }
    bomb.burn(w, 0.6); baby.cough(0); gaze(t < CFG.WAVE_HIT ? bp : V3(0, 3, 2), 1);
    minis.forEach((m, i) => { const s = wh(i, w); if (s.done) return; m.group.visible = true; m.group.position.copy(s.p);
      aim(m.group, s.dive > 0 ? hitP(i).sub(s.p) : V3(0, -1, 0), w * 2 + i); m.group.scale.set(0.3, 0.3 * (1 + 1.4 * s.dive * s.dive), 0.3); m.burn(w + i, 0.7 + 0.3 * s.dive);
      flares[i].visible = true; flares[i].position.copy(m.group.localToWorld(V3(0, -0.6, 0))); flares[i].scale.setScalar(0.8 + 1.4 * s.dive); });
    setPts(mtrails, (n) => { const j = n % 6, a = Math.floor(n / 6) * 0.012; const s = wh(j, w - a); if (w - a < CFG.IGNITE + 0.05 || wh(j, w).done) return null; return [s.p.x + (rnd(n) - 0.5) * (0.05 + a), s.p.y + 0.3 + (rnd(n + 1) - 0.5) * (0.05 + a), s.p.z + (rnd(n + 2) - 0.5) * (0.05 + a)]; });
    boomAt(w);
    let hitK = 0; for (let i = 0; i < 6; i++) { const a = t - (CFG.WAVE_HIT + i * B); if (a >= 0 && a < 0.5) hitK = Math.max(hitK, Math.exp(-a * 7)); }
    const kb = miniCough(t, CFG.C2, 0.8);
    F.updateGrass(t, t >= CFG.C2 ? { r: 6.5 * (t - CFG.C2), s: 0.9 * Math.exp(-(t - CFG.C2) * 0.9) } : { r: 99, s: 0.12 + 0.5 * hitK }); baby.wind(t >= CFG.C2 ? kb * Math.sin(t * 30) : 0.5 * hitK * Math.sin(t * 30));
    let f;
    if (t < CFG.HANG[1]) { FOV(42); const a = lerp(-0.4, 0.6, eio(clamp((t - CFG.IGNITE) / (CFG.HANG[1] - CFG.IGNITE)))); cam.position.set(Math.sin(a) * 15, lerp(2.0, 4.0, eio(clamp((t - CFG.IGNITE) / 2))), Math.cos(a) * 15); f = V3(0, 9.5, -1.5); }
    else if (t < CFG.C2) { FOV(48); const k = eio(clamp((t - CFG.HANG[1]) / 3)); cam.position.copy(lerpV(V3(1.4, 0.9, 12), V3(0.9, 0.7, 9), k)); f = lerpV(V3(0, 6.5, -1), V3(0, 1.5, 0), eio(clamp((t - CFG.HANG[1]) / 1.3))); }
    else { FOV(50); const a = 0.4 + (t - CFG.C2) * 0.15; cam.position.set(Math.sin(a) * 7.5, 0.8, Math.cos(a) * 7.5); f = lerpV(V3(0, 1.2, 0), V3(0, 3.5, -2), eio(clamp((t - CFG.C2 - 0.6) / 1.4))); }
    cam.position.add(shake(0.015 + 0.1 * seg(t, CFG.IGNITE, CFG.IGNITE + 0.05) * Math.exp(-(t - CFG.IGNITE) * 3) + 0.16 * hitK + 0.15 * kb, t)); cam.lookAt(f);
    const fl = t >= CFG.C2 + 2 * FR ? Math.exp(-(t - CFG.C2) * 7) : 0;
    render(f, grade(t, { aperture: 0.0003, bloom: 0.45 + 0.6 * hitK + 0.6 * fl, bloomThreshold: 0.72, boost: (1 + 0.8 * hitK) * (1 + 0.9 * fl) }), t); blit();
    const ig = t - CFG.IGNITE; if (ig >= 0 && ig < CFG.IGNITE_IMPACT_FRAMES * FR) { const c = toScreen(HOV2); inkFrame(c[0], c[1], Math.floor(ig / FR) % 2 === 1, 3); rgbSplit(CFG.RGB_SPLIT); }
    if (t > CFG.HANG[0] && t < CFG.HANG[1] + 0.05) { const c = toScreen(V3(0, 0.4, 0)); focusIn(c[0], c[1], seg(t, CFG.HANG[0], CFG.HANG[1]) * 0.8); }
    if (hitK > 0.5) rgbSplit(CFG.RGB_SPLIT * 0.5 * hitK);
    coughFX(t, CFG.C2, mouthScr());
    edgeStreaks(seg(t, CFG.HANG[1], CFG.HANG[1] + 0.3) * (1 - seg(t, CFG.WAVE_HIT + 6 * B, CFG.WAVE_HIT + 6 * B + 0.3)), t);
  } });
  // Round 2 — the main bomb: overhead, plasma charge, spiral dive, frozen 1 m above the baby's head
  const STOP = V3(0, 4.75, 0);
  const mainP = (w) => { if (w < CFG.SPIRAL) return V3(0, 11.5 + 0.15 * Math.sin(w * 1.7), -0.8);
    const k = clamp((w - CFG.SPIRAL) / (CFG.FREEZE - CFG.SPIRAL)), e = 1 - (1 - k) ** 2.2, r = 4.5 * (1 - e), a = e * 9.4;
    return V3(Math.cos(a) * r, lerp(11.5, STOP.y, e), Math.sin(a) * r - 0.8 * (1 - e)); };
  const blastP = (dt) => { const q = Math.min(dt, CFG.SKYBOOM - CFG.COUGH); return STOP.clone().add(V3(0.6 * q, 6 * q, -7 * q)); };

  // 4 · ROUND 2 — plasma charge overhead, spiral dive, frozen on the song break, snap-zoom, hold, cough on DROP 2, blast, sky detonation, settle
  add({ id: 'ROUND2', at: CFG.ROUND2, note: 'plasma charge, spiral dive, freeze, snap-zoom, keh., sky boom', draw(lt, d, t, blit) {
    hideAll(); baby.group.visible = true; baby.group.rotation.set(0, 0, 0); const C = CFG.COUGH, wraw = W(t), after = t >= C, dt = Math.max(0, wraw - C);
    const w = Math.min(wraw, CFG.FREEZE) + (after ? 0 : 0);   // world frozen from FREEZE until the cough
    const imp = (CFG.IMPACT_FRAMES + CFG.HITSTOP_FRAMES) * FR;
    const CA = CFG.CA, inA = t >= CA && !after, ck = after ? seg(t, C, C + FR) * (1 - seg(t, C + 0.5, C + 0.9)) : inA ? Math.max(seg(t, CA, CA + FR) * (1 - seg(t, CA + 0.4, CA + 0.7)), t > CFG.SQUEEZE2 ? 0.25 : 0) : (t > CFG.SQUEEZE ? 0.25 : 0); baby.cough(ck); babyIdle(t); baby.look(0, t < CFG.FREEZE ? 0.6 + 0.4 * seg(t, CFG.SPIRAL, CFG.SPIRAL + 1) : 0.9);
    const charge = seg(t, CFG.ROUND2 + 0.3, CFG.SPIRAL); heat(Math.min(1, charge * 1.1) * (after ? Math.exp(-dt * 2) : 1));
    const qa = t - CA, TOP = STOP.clone().add(V3(0, 1.7, 0)), LOW = STOP.clone().add(V3(0, -0.35, 0));
    const bp = after ? blastP(dt) : inA ? (qa < 0.35 ? lerpV(STOP, TOP, eo(qa / 0.35)) : lerpV(TOP, LOW, eio(clamp((qa - 1.0) / (C - CA - 1.2))))).add(shake(0.05 * Math.exp(-qa * 1.5), t * 1.7)) : mainP(w); bomb.group.visible = !(after && wraw >= CFG.SKYBOOM); bomb.group.position.copy(bp);
    if (!after) { const tgt = t < CFG.SPIRAL ? bp.clone().add(V3(0, -1, 0)) : V3(0, -2, 0); bomb.group.lookAt(inA ? bp.clone().add(V3(0, -2, 0)) : tgt); bomb.group.rotateX(-Math.PI / 2); bomb.group.rotateY((inA ? t : w) * (1 + 6 * charge)); }
    else { bomb.group.rotation.set(dt * 4, dt * 7, Math.PI + dt * 2); }
    bomb.burn(inA ? t : w, after ? 0.3 : 0.8 + 0.4 * charge + (inA ? 0.8 * Math.exp(-qa * 2) : 0));
    glow.visible = !after; glow.position.copy(bomb.group.localToWorld(V3(0, 1.6, 0))); glow.scale.setScalar((1.2 + 2.0 * charge) * (0.9 + 0.1 * Math.sin(t * 40))); glow.material.opacity = 0.3 * charge; if (inA) { const fl = Math.exp(-qa * 2.5); glow.scale.multiplyScalar(1 + 3 * fl); glow.material.opacity = 0.3 + 0.5 * fl; }
    // energy sucked into the bomb while charging, trail during the spiral
    if (!after && t < CFG.SPIRAL) setPts(embers, (i) => { const ph = (t * 0.8 + rnd(i)) % 1, a = rnd(i + 1) * 6.283, r = 6 * (1 - ph); const c = bp.clone().add(V3(0, 1.6, 0)); return [c.x + Math.cos(a) * r, c.y + (rnd(i + 2) - 0.5) * r, c.z + Math.sin(a) * r]; });
    if (!after && t >= CFG.SPIRAL) setPts(contrail, (i) => { const a = i / 500 * 1.6; const q = mainP(Math.max(CFG.SPIRAL, w - a)); return [q.x + (rnd(i) - 0.5) * 0.3, q.y + 1.8 + (rnd(i + 1) - 0.5) * 0.3, q.z + (rnd(i + 2) - 0.5) * 0.3]; });
    // shockwave after the cough
    const wave = after ? { r: CFG.SHOCK_SPEED * dt, s: CFG.SHOCK_INTENSITY * Math.exp(-dt * 0.55) } : { r: 99, s: t < CFG.FREEZE ? 0.25 * seg(t, CFG.SPIRAL + 2, CFG.FREEZE) : 0 };
    const kbA = inA ? miniCough(t, CA, 0.8) : 0; if (inA) { wave.r = 6.5 * qa; wave.s = 0.9 * Math.exp(-qa * 0.9); }
    F.updateGrass(t < CFG.FREEZE || t >= CA ? t : CFG.FREEZE, wave); baby.wind(inA ? kbA * Math.sin(t * 30) : after ? 1.2 * Math.exp(-dt * 1.5) * Math.sin(dt * 30) : (t < CFG.FREEZE ? 0.4 * seg(t, CFG.SPIRAL + 2, CFG.FREEZE) * Math.sin(t * 25) : 0.2));
    if (after) { ring.visible = ring2.visible = dt < 2.2; dome.visible = dt < 1.4; ring.position.set(0, 0.04, 0); ring.scale.set(Math.max(0.01, wave.r), Math.max(0.01, wave.r), 1); ring.material.opacity = 0.9 * Math.exp(-dt * 1.8);
      ring2.position.set(0, 0.5, 0); ring2.scale.set(Math.max(0.01, wave.r * 0.8), Math.max(0.01, wave.r * 0.8), 1); ring2.material.opacity = 0.6 * Math.exp(-dt * 1.2); dome.scale.set(wave.r * 0.9 + 0.01, wave.r * 0.45 + 0.01, wave.r * 0.9 + 0.01); dome.material.opacity = 0.14 * Math.exp(-dt * 2.0);
      setPts(dust, (i) => { const a = rnd(i) * 6.283, r = Math.min(wave.r, 0.6 + rnd(i + 1) * wave.r), up = rnd(i + 2) * 1.4 * (1 - Math.exp(-dt * 2)); return [Math.cos(a) * r, 0.05 + up, Math.sin(a) * r]; });
      F.clouds.forEach((c) => { const away = c.home.clone().setY(0).normalize(); c.g.position.copy(c.home).addScaledVector(away, CFG.SHOCK_INTENSITY * 14 * eo(clamp((dt - c.home.length() / (CFG.SHOCK_SPEED * 6)) / 2))); }); }
    else F.clouds.forEach((c) => c.g.position.copy(c.home));
    // sky detonation + fireworks
    const sb = wraw - CFG.SKYBOOM, SP = blastP(99);
    if (sb >= 0) setPts(skyFire, (i) => { const a = rnd(i) * 6.283, b = Math.acos(2 * rnd(i + 1) - 1), sp = (i < 400 ? 7 : 14) * (0.6 + 0.4 * rnd(i + 2)), r = sp * eo(clamp(sb / (i < 400 ? 0.6 : 1.4))); if (sb > 4.5 || (i >= 400 && rnd(i + 5) > 1 - sb * 0.1)) return null;
      return [SP.x + Math.sin(b) * Math.cos(a) * r, SP.y + Math.cos(b) * r - sb * sb * 0.6, SP.z + Math.sin(b) * Math.sin(a) * r]; });
    skyFire.material.opacity = sb > 0 ? Math.max(0, 1 - sb / 4.5) : 0;
    // camera
    let f;
    if (t < CFG.SPIRAL) { FOV(45); const k = eio(clamp((t - CFG.ROUND2) / (CFG.SPIRAL - CFG.ROUND2))); cam.position.set(lerp(3, 2, k), 0.6, lerp(15, 13, k)); f = V3(0, 5.6, -0.4); }
    else if (t < CFG.SPIRAL + 3) { FOV(45); const a = 0.3 + (t - CFG.SPIRAL) * 0.25; cam.position.set(Math.sin(a) * 13, 2.2, Math.cos(a) * 13); f = lerpV(V3(0, 7, 0), V3(0, 4.5, 0), eio(clamp((t - CFG.SPIRAL) / 3))); }
    else if (t < CFG.SNAP) { FOV(45); const k = eio(clamp((t - CFG.SPIRAL - 3) / (CFG.FREEZE - CFG.SPIRAL - 3))); cam.position.copy(lerpV(V3(1.4, 0.6, 15), V3(0.8, 0.55, 13), k)); if (t > CFG.FREEZE) cam.position.add(V3(0.05 * (t - CFG.FREEZE), 0, -0.1 * (t - CFG.FREEZE))); f = V3(0, 4.0, 0); }
    else if (t < CA + 0.13) { FOV(30); const z = eo(clamp((t - CFG.SNAP) / 0.25)); cam.position.copy(lerpV(V3(0.8, 0.55, 13), V3(0, 0.47, 1.6), z)); f = lerpV(V3(0, 4.0, 0), V3(0, 0.45, 0), z); }
    else if (t < CFG.SNAP2) { FOV(48); const k = eio(clamp((t - CA) / (CFG.SNAP2 - CA))); cam.position.copy(lerpV(V3(1.2, 0.5, 10.5), V3(0.6, 0.5, 9.0), k)); f = V3(0, 3.7, 0); }
    else if (t < C + imp) { FOV(30); const z = eo(clamp((t - CFG.SNAP2) / 0.25)); cam.position.copy(lerpV(V3(0.8, 0.55, 13), V3(0, 0.47, 1.6), z)); f = lerpV(V3(0, 4.0, 0), V3(0, 0.45, 0), z); if (after) cam.position.add(V3(0, 0, -0.06)).add(shake(0.012, t)); }
    else if (t < 44.4) { FOV(62); const q = clamp((t - C - imp) / 3.7); cam.position.copy(lerpV(V3(0.2, 0.4, 6.5), V3(0.4, 0.45, 7.2), eio(q))); f = lerpV(V3(0, 4.5, -4), V3(0, 9, -12), eio(clamp(q * 1.6))); }
    else { FOV(40); const a = 0.2 + (t - 44.4) * 0.18; cam.position.set(Math.sin(a) * 4.2, 0.8, Math.cos(a) * 4.2); f = V3(0, 0.9, 0); }
    const kick = after ? 0.14 * Math.exp(-(t - C - imp) * 2.2) * (t > C + imp ? 1 : 0) + (sb >= 0 ? 0.1 * Math.exp(-sb * 2.5) : 0) : 0;
    cam.position.add(shake(0.012 + kick + 0.14 * kbA + (t > CFG.SPIRAL + 3 && t < CFG.FREEZE ? 0.03 : 0), t)); cam.lookAt(f);
    const flashX = (after && t > C + imp ? Math.exp(-(t - C - imp) * 6) : 0) + (sb >= 0 ? 1.4 * Math.exp(-sb * 4) : 0);
    const endFade = 1 - seg(t, 49.3, 50.0); const flA = inA && qa > 2 * FR ? Math.exp(-qa * 7) : 0;
    render(f, { aperture: (t >= CFG.SNAP && t < CA + 0.13) || (t >= CFG.SNAP2 && t < C + imp) ? 0.0012 : 0.0003, bloom: 0.4 + 0.8 * (flashX + flA) + 0.3 * charge, sat: t >= CFG.FREEZE && t < CA ? 0.55 : LOOK.sat, exposure: LOOK.exposure * (1 + 1.2 * (flashX + flA)) * (1 - 0.35 * darkK(t)) * (1 + flash(t)) * endFade }, t); blit();
    const mouth = toScreen(baby.mouth.getWorldPosition(new THREE.Vector3()));
    if (t >= CFG.SNAP && t < CA) focusIn(mouth[0], mouth[1], seg(t, CFG.SNAP, CA - CFG.HOLD_BEFORE_COUGH) * 0.9);
    if (t >= CFG.SNAP2 && t < C) focusIn(mouth[0], mouth[1], seg(t, CFG.SNAP2 + 0.05, C - CFG.HOLD_BEFORE_COUGH) * 0.9);
    if (inA) coughFX(t, CA, mouth);
    const fi = Math.floor((t - C) / FR);
    if (after && fi < CFG.IMPACT_FRAMES) { inkFrame(mouth[0], mouth[1], fi % 2 === 1, 7 + fi); rgbSplit(CFG.RGB_SPLIT * 1.4); }
    else if (after && t < C + imp) rgbSplit(CFG.RGB_SPLIT * 0.6);
    if (sb >= 0 && sb < 0.12) rgbSplit(CFG.RGB_SPLIT);
    if (t > CFG.SPIRAL + 3 && t < CFG.FREEZE) edgeStreaks(0.8, t);
  } });
  return { shots: S, cues: [] };
}
