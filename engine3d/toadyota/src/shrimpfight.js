// MANTIS SHRIMP vs PISTOL SHRIMP (?mod=shrimpfight). Wide shots throughout.
// A pistol intro → SNAP (sun-hot bubble) → B 220 dB rings knock a fish out → C mantis intro + aquarium → POW cracks the glass
// → D cavitation flashes on a snail shell → E face-off → KA-BOOM (both fire) → F the crab walks off with both. Winner: the crab.
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as SH from './core/shrimp.js';
import { follow } from './core/direct.js';
import { pill } from './core/look2d.js';
import { TLS } from './tl.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function buildShots(E) {
  const TL = TLS.sh, S = [], cam = camera(30), dot = K.softDot(); cam.near = 0.05; cam.far = 400; cam.updateProjectionMatrix(); let BL = () => {};
  const LOOK = { aperture: 0.0003, maxblur: 0.003, bloom: 0.12, bloomThreshold: 0.88, vignette: 0.4, warm: 0, grain: 0.008, exposure: 0.88, sat: 1.18, con: 1.1, lift: -0.015, ao: 0 };
  const shoot = (scene, pos, look, fov = 40, x = {}) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.copy(pos); cam.lookAt(look); E.render(scene, cam, { ...LOOK, focus: pos.distanceTo(look), ...x }); BL(); };
  const shake = (a, t) => V3(Math.sin(t * 71) * a, Math.cos(t * 63) * a, Math.sin(t * 57) * a * 0.5);
  const flash = (k, c = '255,255,255') => { if (k <= 0) return; ctx.save(); ctx.fillStyle = `rgba(${c},${Math.min(1, k)})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); };
  const big = (txt, k, t, y = 1440, size = 170, g = ['#FFF2B0', '#FFC21E', '#FF4A1E', '#C3121B']) => { if (k <= 0) return; const sh = 7 * Math.sin(t * 70); ctx.save(); ctx.translate(540 + sh, y + Math.cos(t * 63) * sh * 0.6); const sc = eob(clamp(k)); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const w = Math.min(1, 1000 / ctx.measureText(txt).width); ctx.scale(w, w);
    ctx.lineWidth = 34; ctx.strokeStyle = '#3A0608'; ctx.strokeText(txt, 0, 10); ctx.strokeText(txt, 0, 0); const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.forEach((c, i) => gr.addColorStop([0, 0.45, 0.55, 1][i], c));
    ctx.fillStyle = gr; ctx.fillText(txt, 0, 0); ctx.restore(); };
  const add = (id, at, draw) => S.push({ id, at, draw });
  const glowM = (c) => new THREE.SpriteMaterial({ map: dot, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

  // ═════ REEF ═════
  const R = SH.makeReef(E, D.gradTex), RS = R.scene;
  const pistol = SH.makePistolShrimp(); RS.add(pistol.group);
  const mantis = SH.makeMantisShrimp(); RS.add(mantis.group);
  const crab = SH.makeCrab(); RS.add(crab.group); crab.group.scale.setScalar(1.4); crab.group.visible = false;
  // bubble + flash
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55, roughness: 0, clearcoat: 1, emissive: '#FFF4C0', emissiveIntensity: 0 })); RS.add(bub);
  const glow = new THREE.Sprite(glowM('#FFE7A0')); RS.add(glow); const glow2 = new THREE.Sprite(glowM('#9FE8FF')); RS.add(glow2);
  const pl = new THREE.PointLight('#FFE2A0', 0, 6, 1.5); RS.add(pl);
  const shock = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: '#DDF6FF', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); RS.add(shock);
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: '#E8FCFF', transparent: true, opacity: 0, depthWrite: false })); r.rotation.y = Math.PI / 2; RS.add(r); return r; });
  const victim = new THREE.Group(); RS.add(victim); { const m = new THREE.MeshStandardMaterial({ color: '#F2C23A', roughness: 0.6 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 12), m); b.scale.set(0.5, 0.85, 1.4); victim.add(b);
    const tl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 3), m); tl.rotation.x = -Math.PI / 2; tl.scale.x = 0.3; tl.position.z = -0.14; victim.add(tl);
    for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); e.position.set(k * 0.035, 0.02, 0.07); victim.add(e); const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.025, 0.004), new THREE.MeshBasicMaterial({ color: '#111' })); x1.position.set(k * 0.043, 0.02, 0.078); x1.rotation.z = 0.8; victim.add(x1); const x2 = x1.clone(); x2.rotation.z = -0.8; victim.add(x2); } }
  const sparks = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, color: '#CFF6FF', size: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sparks.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(240 * 3), 3)); sparks.frustumCulled = false; RS.add(sparks);
  const sand = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, color: '#E8D6AA', size: 0.07, transparent: true, opacity: 0.9, depthWrite: false }));
  sand.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(300 * 3), 3)); sand.frustumCulled = false; RS.add(sand);
  const burstPts = (P, c, t, t0, { speed = 2, grav = 1, n, dur = 1.5, flicker = false } = {}) => { if (t < t0 || t > t0 + dur) { P.visible = false; return; } const b = t - t0, a = P.geometry.attributes.position.array, cnt = n ?? a.length / 3;
    for (let i = 0; i < a.length / 3; i++) { if (i >= cnt || (flicker && rnd(i + Math.floor(t * 30)) > 0.55)) { a[i * 3 + 1] = -99; continue; } const an = rnd(i) * 6.28, e = rnd(i + 5) * 1.4 - 0.2, v = speed * (0.3 + rnd(i + 9)); a[i * 3] = c.x + Math.cos(an) * Math.cos(e) * v * b; a[i * 3 + 1] = c.y + Math.sin(e) * v * b - grav * b * b; a[i * 3 + 2] = c.z + Math.sin(an) * Math.cos(e) * v * b; }
    P.geometry.attributes.position.needsUpdate = true; P.visible = true; P.material.opacity = 1 - seg(b, dur * 0.6, dur); };
  // snail shell for the mantis demo
  const snail = new THREE.Group(); RS.add(snail); const shellM = new THREE.MeshPhysicalMaterial({ color: '#D9A36A', roughness: 0.6 });
  const pieces = []; for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.16 - i * 0.017, 16, 12), shellM); p.position.set(Math.cos(i * 1.6) * 0.05 * i * 0.3, 0.1 + i * 0.035, Math.sin(i * 1.6) * 0.05 * i * 0.3); p.castShadow = true; snail.add(p); pieces.push(p); }
  const stars = [0, 1, 2, 3, 4, 5].map((i) => { const s = new THREE.Sprite(glowM('#FFE14A')); s.scale.setScalar(0.12); RS.add(s); return s; });
  const reset = () => { R.placed.forEach((c) => (c.visible = true)); bub.visible = glow.visible = glow2.visible = false; pl.intensity = 0; shock.material.opacity = 0; rings.forEach((r) => (r.material.opacity = 0)); victim.visible = false; sparks.visible = false; sand.visible = false; snail.visible = false; stars.forEach((s) => (s.visible = false));
    crab.group.visible = false; pistol.group.visible = mantis.group.visible = true; pistol.group.rotation.set(0, Math.PI / 2, 0); mantis.group.rotation.set(0, -Math.PI / 2, 0); pistol.group.position.set(-1.6, 0, 0); mantis.group.position.set(1.6, 0, 0); pistol.cock(0); mantis.punch(0); };
  const flashAt = (p, k, col = '#FFE7A0', size = 2.2) => { glow.visible = k > 0.01; glow.position.copy(p); glow.material.color.set(col); glow.scale.setScalar(size * k); pl.position.copy(p); pl.color.set(col); pl.intensity = 40 * k; };

  // A: pistol shrimp walks into its corner, cocks the claw
  add('A', 0, (lt, d, t) => { reset(); R.update(t); const w = 1 - seg(t, 2.2, 3.0); pistol.group.position.x = lerp(-3.2, -1.6, eo(seg(t, 0, 2.6))); pistol.pose(t, w); pistol.expr(0.6 * seg(t, 3, 4), 0.25, [0.2, 0]); pistol.cock(eio(seg(t, TL.N1e - 1.8, TL.N1e - 0.3)));
    mantis.group.visible = false; shoot(RS, V3(-0.6, 1.25, 4.3), V3(-1.25, 0.35, 0), 40); pill('PISTOL SHRIMP', 540, 360, eob(seg(lt, 0.8, 1.05)), '#FF8A5A'); });
  // SNAP: claw slams shut → a bubble shoots out and collapses with a flash
  const S1 = TL.S1;
  add('SNAP', S1, (lt, d, t) => { reset(); R.update(t); mantis.group.visible = false; pistol.pose(t, 0); pistol.expr(1, 0.35, [0, 0]); pistol.cock(lt < 0.12 ? 1 - lt / 0.12 : 0);
    pistol.group.updateMatrixWorld(true); const tip = pistol.tip(), bt = seg(lt, 0.12, 0.32), bp = tip.clone().add(V3(0.9 * eo(bt), 0, 0));
    bub.visible = lt > 0.12 && lt < 0.4; bub.position.copy(bp); bub.scale.setScalar(lt < 0.32 ? 1 + 1.2 * bt : Math.max(0.01, 2.2 * (1 - (lt - 0.32) / 0.08)));
    const f = lt > 0.38 ? Math.exp(-(lt - 0.38) * 3.2) : 0; flashAt(bp, f, '#FFE7A0', 2.6); bub.material.emissiveIntensity = 3 * f;
    burstPts(sparks, bp, t, S1 + 0.38, { speed: 1.4, grav: 0, dur: 0.9, flicker: true });
    shoot(RS, V3(-0.6, 1.25, 4.3).add(shake(0.03 * f, t)), V3(-1.0, 0.35, 0), 40); flash(f * 0.6, '255,240,200');
    big('SNAP!', seg(lt, 0, 0.12), t, 1440); pill("HOT AS THE SUN'S SURFACE", 540, 360, eob(seg(lt, 0.45, 0.7)), '#FFD43B'); });
  // B: 220 dB — sound rings blast out, the fish school scatters, one fish is knocked out
  add('B', TL.N2, (lt, d, t) => { reset(); R.update(t, TL.N2 + 0.2); mantis.group.visible = false; pistol.pose(t, 0); pistol.expr(0.8, 0.3, [0, 0]); pistol.cock(lt > 0.6 && lt < 0.9 ? 1 : 0);
    pistol.group.updateMatrixWorld(true); const c = pistol.tip(); rings.forEach((r, i) => { const k = seg(lt, 0.9 + i * 0.18, 2.4 + i * 0.18); r.position.copy(c); r.scale.setScalar(0.1 + 3.2 * eo(k)); r.material.opacity = 0.7 * (1 - k) * (k > 0 ? 1 : 0); });
    victim.visible = true; const hit = seg(lt, 1.1, 1.5); victim.position.set(-0.2 + 0.6 * eo(hit), 0.55 + 0.4 * eo(seg(lt, 1.3, d)), 0.2); victim.rotation.set(0, -Math.PI / 2 + 0.3 * Math.sin(t * 2) * (1 - hit), Math.PI * eio(hit)); victim.position.y += 0.02 * Math.sin(t * 3);
    const f = lt > 0.9 ? Math.exp(-(lt - 0.9) * 5) : 0; flashAt(c.clone().add(V3(0.3, 0, 0)), f, '#FFE7A0', 1.2);
    shoot(RS, V3(0.6, 1.6, 5.6).add(shake(0.02 * f, t)), V3(-0.6, 0.45, 0), 42); pill('220 dB', 540, 330, eob(seg(lt, 1.0, 1.25)), '#FFD43B'); pill('LOUDER THAN A GUNSHOT', 540, 440, eob(seg(lt, 2.0, 2.25)), '#FFFFFF'); });
  // C: mantis shrimp strolls into the other corner (first part of N3)
  const CA = TL.N3 + (TL.N3e - TL.N3) * 0.48;
  add('C', TL.N3, (lt, d, t) => { reset(); R.update(t); pistol.group.visible = false; mantis.group.position.x = lerp(3.4, 1.6, eo(seg(lt, 0, 2.2))); mantis.pose(t, 1 - seg(lt, 1.8, 2.4)); mantis.expr(0.7 * seg(lt, 2, 2.6), 0.2, [-0.2, 0]);
    mantis.punch(lt > 2.6 && lt < 2.8 ? 1 : 0, 1); const mx = mantis.group.position.x; shoot(RS, V3(mx - 0.6, 1.25, 4.3), V3(mx - 0.2, 0.38, 0), 40); pill('MANTIS SHRIMP', 540, 360, eob(seg(lt, 0.8, 1.05)), '#5BE07A'); });
  // C2 + POW: AQUARIUM — mantis inside a tank, winds up, punches the glass, cracks spread
  const AQ = new THREE.Scene(); AQ.background = D.gradTex([[0, '#3A3F4A'], [1, '#1E2128']]); AQ.environment = E.envMap; AQ.environmentIntensity = 0.5;
  AQ.add(new THREE.HemisphereLight('#E6F2FF', '#3A3028', 0.8)); const aqs = new THREE.DirectionalLight('#FFFFFF', 2.2); aqs.position.set(2, 6, 4); aqs.castShadow = true; AQ.add(aqs);
  const table = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 2.6), new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.7 })); table.position.y = -0.1; table.receiveShadow = true; AQ.add(table);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshStandardMaterial({ color: '#4A5060', roughness: 0.95 })); wall.position.set(0, 3, -2); AQ.add(wall);
  const W = 2.6, H = 1.5, Dp = 1.3; const glassM = new THREE.MeshPhysicalMaterial({ color: '#EAF8FF', roughness: 0.03, transmission: 0, transparent: true, opacity: 0.07, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const tank = new THREE.Group(); AQ.add(tank); const water = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, H * 0.9, Dp - 0.02), new THREE.MeshPhysicalMaterial({ color: '#3FA9D6', transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false })); water.position.y = H * 0.45; tank.add(water);
  for (const [w, h, x, y, z, ry] of [[W, H, 0, H / 2, Dp / 2, 0], [W, H, 0, H / 2, -Dp / 2, 0], [Dp, H, W / 2, H / 2, 0, Math.PI / 2], [Dp, H, -W / 2, H / 2, 0, Math.PI / 2]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); g.position.set(x, y, z); g.rotation.y = ry; tank.add(g); }
  const frameM = new THREE.MeshStandardMaterial({ color: '#1A1A1E', roughness: 0.5 }); for (const y of [0.02, H]) for (const z of [-Dp / 2, Dp / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.04, 0.04), frameM); b.position.set(0, y, z); tank.add(b); }
  for (const x of [-W / 2, W / 2]) for (const z of [-Dp / 2, Dp / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, H, 0.04), frameM); b.position.set(x, H / 2, z); tank.add(b); }
  const aqSand = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.1, Dp - 0.04), new THREE.MeshStandardMaterial({ color: '#E3CFA2', roughness: 1 })); aqSand.position.y = 0.05; aqSand.receiveShadow = true; tank.add(aqSand);
  const aqRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 1), new THREE.MeshStandardMaterial({ color: '#7A7468', roughness: 0.9, flatShading: true })); aqRock.position.set(-0.8, 0.2, -0.3); tank.add(aqRock);
  const mantis2 = SH.makeMantisShrimp(); tank.add(mantis2.group); mantis2.group.position.set(0.15, 0.1, 0.2);
  const crackTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
    const lines = []; for (let i = 0; i < 16; i++) { let a = (i / 16) * 6.28 + rnd(i) * 0.3, x = 512, y = 512; const pts = [[x, y]]; for (let s = 0; s < 9; s++) { a += (rnd(i * 9 + s) - 0.5) * 0.7; const L = 30 + rnd(i * 3 + s) * 40; x += Math.cos(a) * L; y += Math.sin(a) * L; pts.push([x, y]); } lines.push(pts); }
    return { c, g, lines, tex: new THREE.CanvasTexture(c), draw(k) { g.clearRect(0, 0, 1024, 1024); lines.forEach((pts) => { const n = Math.floor(pts.length * k); g.lineWidth = 10; g.beginPath(); pts.slice(0, Math.max(1, n)).forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
      for (let r = 1; r <= 3; r++) { if (k < r / 3) break; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 16; i++) { const p = lines[i % 16][Math.min(lines[i % 16].length - 1, r * 2)]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); } this.tex.needsUpdate = true; } }; })();
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: crackTex.tex, transparent: true, depthWrite: false })); crack.position.set(0.15, 0.32, Dp / 2 + 0.01); crack.renderOrder = 20; tank.add(crack);
  const aqGlow = new THREE.Sprite(glowM('#CFF6FF')); aqGlow.position.set(0.15, 0.32, Dp / 2); tank.add(aqGlow);
  add('C2', CA, (lt, d, t) => { mantis2.group.rotation.y = 0; mantis2.pose(t, 0); mantis2.expr(0.9, 0.35, [0, 0]); mantis2.punch(0); crackTex.draw(0); aqGlow.visible = false;
    shoot(AQ, V3(1.5, 1.3, 4.6), V3(0.1, 0.5, 0), 40); pill('HITS LIKE A BULLET', 540, 360, eob(seg(lt, 0.4, 0.65)), '#FFD43B'); });
  add('POW', TL.S2, (lt, d, t) => { const pk = lt < 0.06 ? lt / 0.06 : 1 - seg(lt, 0.5, 0.8); mantis2.punch(pk); mantis2.pose(t, 0); mantis2.expr(1, 0.4, [0, 0]);
    const ck = eo(seg(lt, 0.06, 0.5)); crackTex.draw(ck); const f = lt > 0.06 ? Math.exp(-(lt - 0.06) * 6) : 0; aqGlow.visible = f > 0.02; aqGlow.scale.setScalar(1.6 * f);
    shoot(AQ, V3(1.5, 1.3, 4.6).add(shake(0.05 * f, t)), V3(0.1, 0.5, 0), 40); big('POW!', seg(lt, 0, 0.12), t, 1440); pill('CRACKS THE GLASS', 540, 360, eob(seg(lt, 0.4, 0.65)), '#FFD43B'); });
  // D: back on the reef — mantis smashes a snail shell, the water flashes with cavitation bubbles
  const N4 = TL.N4; const hits = [N4 + 1.2, N4 + 2.4, N4 + 3.4];
  add('D', N4, (lt, d, t) => { reset(); R.update(t); pistol.group.visible = false; mantis.group.position.x = 1.1; mantis.pose(t, 0); mantis.expr(0.9, 0.3, [0, -0.2]);
    let pk = 0, last = -1; hits.forEach((h, i) => { const u = t - h; if (u > -0.25 && u < 0.4) pk = u < 0 ? -0.25 * (1 + u / 0.25) * 0 + 0 : u < 0.04 ? u / 0.04 : 1 - seg(u, 0.15, 0.4); if (t >= h) last = h; }); mantis.punch(pk);
    snail.visible = true; snail.position.set(0.35, 0, 0); const broke = t > hits[2]; pieces.forEach((p, i) => { const b = broke ? t - hits[2] : 0; p.position.set(Math.cos(i * 1.6) * 0.015 * i - b * (0.6 + rnd(i) * 0.8), 0.1 + i * 0.035 + b * (1.2 * rnd(i + 2)) - b * b * 1.5, Math.sin(i * 1.6) * 0.015 * i + b * (rnd(i + 4) - 0.5) * 1.4); p.rotation.set(b * 5 * i, b * 3, 0); });
    mantis.group.updateMatrixWorld(true); const fp = V3(0.45, 0.17, 0); if (last > 0) { const f = Math.exp(-(t - last) * 7); flashAt(fp, f, '#BFF4FF', 1.3); glow2.visible = f > 0.05; glow2.position.copy(fp); glow2.scale.setScalar(0.6 * f); burstPts(sparks, fp, t, last, { speed: 0.6, grav: 0, dur: 0.6, flicker: true, n: 90 }); }
    shoot(RS, V3(1.2, 1.15, 4.0), V3(0.85, 0.32, 0), 40); pill('BUBBLES FLASH WITH LIGHT', 540, 360, eob(seg(lt, 1.4, 1.65)), '#9FE8FF'); });
  // E: face-off — both walk to the middle, cock up, a beat of silence
  const N5 = TL.N5, S3 = TL.S3;
  add('E', N5, (lt, d, t) => { reset(); R.update(t); const k = eio(seg(t, N5, N5 + 2.4)); pistol.group.position.x = lerp(-1.6, -0.55, k); mantis.group.position.x = lerp(1.6, 0.55, k); const w = seg(t, N5, N5 + 0.2) * (1 - seg(t, N5 + 2.2, N5 + 2.5));
    pistol.pose(t, w); mantis.pose(t, w); pistol.expr(1, 0.45, [0, 0]); mantis.expr(1, 0.45, [0, 0]); pistol.cock(eio(seg(t, N5 + 2.6, N5 + 3.4))); mantis.punch(-0.15 * seg(t, N5 + 2.6, N5 + 3.4));
    const push = eio(seg(t, N5, S3)); shoot(RS, V3(lerp(0.4, 0.2, push), lerp(1.7, 1.2, push), lerp(6.2, 4.6, push)), V3(0, 0.38, 0), 40);
    big('VS', eob(seg(lt, 0.3, 0.6)) * (1 - seg(lt, 2.2, 2.5)), t, 520, 200, ['#FFFFFF', '#E8F4FF', '#9FD2FF', '#3A7AD9']); });
  // KA-BOOM: both fire at once — huge flash, shockwave, sand burst, both blasted onto their backs
  add('BOOM', S3, (lt, d, t) => { reset(); R.update(t, S3); const c = V3(0, 0.25, 0); const f = Math.exp(-lt * 2.6);
    const fl = eo(seg(lt, 0.05, 0.75)), land = lt > 0.75; for (const [s, k] of [[pistol, -1], [mantis, 1]]) { s.group.position.set(k * lerp(0.55, 1.05, fl), 0.7 * Math.sin(Math.PI * fl) + 0.34 * eio(seg(lt, 0.05, 0.75)), 0); s.group.rotation.z = k * Math.PI * eio(seg(lt, 0.05, 0.75)); s.pose(t, land ? 1.6 : 0.5); s.expr(0, land ? 0.7 : 0.1, [Math.sin(t * 9) * 0.4, 0]); }
    pistol.cock(lt < 0.04 ? 1 : 0); mantis.punch(lt < 0.1 ? 1 : 0); flashAt(c, f, '#FFFFFF', 5); shock.position.copy(c); shock.scale.setScalar(0.2 + 4 * eo(seg(lt, 0, 0.8))); shock.material.opacity = 0.35 * (1 - seg(lt, 0, 0.8));
    burstPts(sand, V3(0, 0.05, 0), t, S3, { speed: 2.4, grav: 1.6, dur: 2.0 }); burstPts(sparks, c, t, S3, { speed: 2.2, grav: 0, dur: 0.8, flicker: true });
    if (land) stars.forEach((s, i) => { s.visible = true; const P = i < 3 ? pistol : mantis, a = t * 6 + (i % 3) * 2.1; s.position.copy(P.group.position).add(V3(Math.cos(a) * 0.18, 0.55, Math.sin(a) * 0.18)); });
    shoot(RS, V3(0.2, 1.3, 4.8).add(shake(0.08 * f, t)), V3(0, 0.38, 0), 42); flash(Math.max(0, 1 - lt / 0.25)); big('KA-BOOM!', seg(lt, 0, 0.12), t, 1440, 170); });
  // F: the crab scuttles in sideways, scoops up both knocked-out shrimps and walks off. Winner: the crab.
  const N6 = TL.N6, GRAB = N6 + 1.25;
  add('F', N6 - 0.55, (lt, d, t) => { reset(); R.update(t, S3); crab.group.visible = true; R.placed.forEach((c) => (c.visible = !(c.position.z > 0.3 && c.position.x > 0.8)));
    const cx = t < GRAB ? lerp(4.2, 0, eo(seg(t, N6 - 0.55, GRAB))) : lerp(0, 4.5, eio(seg(t, GRAB + 0.6, TL.END + 0.4))); crab.group.position.set(cx, 0, 0.35); crab.pose(t, t < GRAB - 0.15 || t > GRAB + 0.6 ? 1 : 0, t < GRAB ? seg(t, GRAB - 0.5, GRAB - 0.2) : 1 - seg(t, GRAB, GRAB + 0.15));
    crab.expr(0, 0.25, [t < GRAB ? -0.3 : 0.2, -0.2]); crab.group.updateMatrixWorld(true);
    for (const [s, k, i] of [[pistol, -1, 0], [mantis, 1, 1]]) { s.group.rotation.set(0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k * Math.PI); s.pose(t, 1.4); s.expr(0, 0.7, [Math.sin(t * 9) * 0.4, 0]);
      const ground = V3(k * 1.05, 0.34, 0); const hand = crab.claws[i].hand.getWorldPosition(V3(0, 0, 0)).add(V3(k * 0.35, 0.62, 0.1)); const g = eio(seg(t, GRAB, GRAB + 0.35)); s.group.position.copy(ground.lerp(hand, g)); }
    stars.forEach((s, i) => { s.visible = t < GRAB; const P = i < 3 ? pistol : mantis, a = t * 6 + (i % 3) * 2.1; s.position.copy(P.group.position).add(V3(Math.cos(a) * 0.18, 0.55, Math.sin(a) * 0.18)); });
    const fx = t > GRAB ? Math.max(0, cx) * 0.7 : 0; shoot(RS, V3(0.6 + fx, 1.6, 6.4), V3(0.3 + fx, 0.5, 0), 42); pill('WINNER: THE CRAB', 540, 380, eob(seg(t, N6 + 1.3, N6 + 1.55)), '#FF7A5A'); });
  return { shots: S.map((s) => ({ id: s.id, at: s.at, draw: (lt, d, t, blit) => { BL = blit; s.draw(lt, d, t); } })), cues: [] };
}
