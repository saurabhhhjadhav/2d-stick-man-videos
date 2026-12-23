// What would happen if a caterpillar crawled into your ear? : shot list. Bedroom (the sleeper) ↔ inside the ear (macro).
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import * as K from './core/makdi.js';
import * as Q from './core/titli.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = camera(30);
  const BLOOK = { aperture: 0.0024, maxblur: 0.009, bloom: 0.3, bloomThreshold: 0.8, vignette: 0.5, warm: 0.03, grain: 0.01, exposure: 0.95, sat: 1.06, con: 1.06, lift: -0.01 };
  const TLOOK = { aperture: 0.003, maxblur: 0.01, bloom: 0.4, bloomThreshold: 0.75, vignette: 0.6, warm: 0.04, exposure: 1.0, grain: 0.01, sat: 1.08, con: 1.07, lift: -0.01 };

  // ── worlds ──
  const B = K.bedroom(E), hd = B.head;
  const cat = Q.makeCaterpillar(); cat.group.scale.setScalar(0.17); hd.group.add(cat.group);
  const fly = Q.makeButterfly(); fly.group.scale.setScalar(0.16); B.scene.add(fly.group);
  const TN = K.tunnel(E, { c1: '#E6A580', c2: '#B0644A', vein: '#94402F', wax: '#D49A2E' });
  const mc = Q.makeCaterpillar(); mc.group.scale.setScalar(0.8); TN.scene.add(mc.group);
  const silk = Q.makeSilk(); TN.scene.add(silk.mesh);
  const coc = Q.makeCocoon(); TN.scene.add(coc.group);
  const mfly = Q.makeButterfly(); mfly.group.scale.setScalar(0.95); TN.scene.add(mfly.group);
  const dot = K.softDot();
  const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size: 0.028, transparent: true, opacity: 0.45, depthWrite: false, color: '#FFE6C8' }));
  const DN = 220; dust.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 3), 3)); dust.frustumCulled = false; TN.scene.add(dust);
  const spark = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size: 0.05, transparent: true, opacity: 0.9, depthWrite: false, color: '#FFE9A0' }));
  const SN = 90; spark.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3), 3)); spark.frustumCulled = false; B.scene.add(spark);

  // ── helpers ──
  const hdW = (p) => { hd.group.updateMatrixWorld(true); return hd.group.localToWorld(p.clone()); };
  const onFace = (p, lift = 0) => {
    const q = p.clone(), a = [0, 0, 0], g = (dx, dy, dz) => { a[0] = q.x + dx; a[1] = q.y + dy; a[2] = q.z + dz; return K.headSDF(a); };
    const n = V3(0, 0, 1);
    for (let k = 0; k < 6; k++) { const d = g(0, 0, 0), e = 0.004; n.set(g(e, 0, 0) - g(-e, 0, 0), g(0, e, 0) - g(0, -e, 0), g(0, 0, e) - g(0, 0, -e)).normalize(); q.addScaledVector(n, -d); }
    return { p: q.addScaledVector(n, lift), n };
  };
  const placeOn = (obj, p, n, fwd) => { obj.position.copy(p); const y = n.clone().normalize(), z = fwd.clone().addScaledVector(y, -fwd.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const resetB = (mood = 'night') => { B.setMood(mood); hd.group.position.set(0, 0, 0); hd.group.rotation.set(-0.32, 0, 0); hd.face({ lid: 1 }); cat.group.visible = false; fly.group.visible = false; spark.visible = false; };
  const resetT = (mood = 'night') => { mc.group.visible = false; silk.mesh.visible = false; coc.group.visible = false; coc.set(0, 0); coc.group.scale.setScalar(1); coc.group.rotation.set(0, 0, 0); mfly.group.visible = false; dust.visible = false; TN.back.intensity = mood === 'morning' ? 14 : 6; TN.back.color.set(mood === 'morning' ? '#FFD9A0' : '#FF8A4A'); };
  const breathe = (t) => { hd.group.position.y = 0.012 * Math.sin(t * 1.6); hd.group.rotation.x = -0.32 + 0.012 * Math.sin(t * 1.6); };
  const FACE = V3(0, 0.05, 0.35), EAR = V3(0.535, -0.04, 0.01);
  const bed = (f, x = {}) => E.render(B.scene, cam, { ...BLOOK, focus: cam.position.distanceTo(f), ...x });
  const tun = (f, x = {}) => { TN.lamp.position.copy(cam.position).add(V3(0.15, 0.25, 0)); E.render(TN.scene, cam, { ...TLOOK, focus: cam.position.distanceTo(f), ...x }); };
  const setDust = (t, z0) => { dust.visible = true; const a = dust.geometry.attributes.position.array; for (let i = 0; i < DN; i++) { const r = 1.1 * Math.sqrt(rnd(i)), th = rnd(i + 7) * 6.28 + t * 0.1, z = z0 - ((rnd(i + 3) * 6 + t * (0.15 + rnd(i + 5) * 0.2)) % 6); a[i * 3] = Math.cos(th) * r; a[i * 3 + 1] = Math.sin(th) * r + 0.05 * Math.sin(t + i); a[i * 3 + 2] = z; } dust.geometry.attributes.position.needsUpdate = true; };
  const tag = () => { ctx.save(); ctx.font = '700 34px Poppins'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('FICTION', 540, 120); ctx.restore(); };
  const CH = K.WEBZ;
  const axisCam = (target, back, up = 0.15, side = 0.25) => V3(side, up, target.z + back);                                                                     // the chamber deep in the ear canal
  const floor = (z, h = 0) => K.wallPoint(-Math.PI / 2, z, h);
  const sideCam = (k, near = 1) => lerpV(V3(2.6, 0.55, 1.5), V3(2.0, 0.25, 1.05), k * near);
  const PATH = new THREE.CatmullRomCurve3([V3(0.55, -0.42, -0.18), V3(0.56, -0.28, -0.08), V3(0.55, -0.15, 0.0), V3(0.545, -0.06, 0.01)]);

  // S01 · the sleeper, night
  add({ id: 'S01', at: cut(0), note: 'sleeping face, night, push in', draw(lt, d, t, blit) {
    resetB('night'); breathe(t); hd.face({ lid: 1, mouth: 0.05 });
    cam.position.copy(lerpV(V3(0.55, 1.15, 3.7), V3(0.18, 0.95, 2.75), eio(lt / d))); cam.lookAt(FACE); bed(FACE); blit(); tag();
  } });
  cue(0.1, 'snore', { dur: 2.4 });

  // S02 · a caterpillar crawls up to the ear and in, on "into"
  { const i = 1, st = cut(i), inT = Wd('into', i) + 0.3;
    add({ id: 'S02', at: st, note: 'side view: caterpillar crawls up the neck to the ear, slips in', draw(lt, d, t, blit) {
      resetB('night'); breathe(t); hd.face({ lid: 1, mouth: 0.05 });
      const k = eio(clamp((t - st) / (inT - st))), p = PATH.getPointAt(Math.min(0.999, k)), ah = PATH.getPointAt(Math.min(1, k + 0.03)).sub(p);
      const s = onFace(p, 0.004); cat.group.visible = true; placeOn(cat.group, s.p, s.n, ah.lengthSq() > 1e-8 ? ah : V3(0, 1, 0));
      const g = seg(t, inT - 0.1, inT + 0.5); cat.group.scale.setScalar(0.17 * Math.max(0.001, 1 - eo(g))); cat.group.position.lerp(EAR, eo(g)); cat.pose(lt * 9, 1 - g, 0.3 * Math.sin(lt * 2));
      const tg = hdW(cat.group.position); cam.position.copy(sideCam(eio(lt / d))); cam.lookAt(lerpV(hdW(V3(0.45, -0.1, 0.05)), tg, 0.5)); bed(tg, { aperture: 0.004 }); blit();
    } });
    for (let k = 0; k < 5; k++) cue(st + 0.3 + k * 0.4, 'tick', { gain: 0.3 }); cue(inT, 'slurp'); }

  // S03 · macro: it looks around ("it's not lost… it's looking")
  { const i = 2, st = cut(i), lk = Wd('looking', i);
    add({ id: 'S03', at: st, note: 'macro in the ear canal: caterpillar looks left, right, then crawls on', draw(lt, d, t, blit) {
      resetT(); setDust(t, 1);
      const go = seg(t, lk + 0.3, lk + 1.3), w = floor(-0.9 - 0.5 * eio(go)), turn = eio(go); mc.group.visible = true; placeOn(mc.group, w.p, w.n, V3(Math.sin(turn * Math.PI) * 0.5, 0, 1 - 2 * turn)); mc.pose(lt * 7 * go, go, Math.sin(lt * 2.4) * 0.6 * (1 - go));
      const tg = w.p.clone().add(V3(0, 0.25, 0)); cam.position.copy(lerpV(axisCam(tg, 2.2, 0.1, 0.3), axisCam(tg, 1.7, 0.0, 0.2), eio(lt / d))); cam.lookAt(tg); tun(tg, { aperture: 0.004 }); blit();
    } }); }

  // S04 · deeper: warm, dark, quiet… "Perfect" (it smiles, settles)
  { const i = 3, st = cut(i), pf = Wd('Perfect', i);
    add({ id: 'S04', at: st, note: 'tracking deeper to the warm chamber; stops on Perfect', draw(lt, d, t, blit) {
      resetT(); setDust(t, 0);
      const k = eio(clamp((t - st) / (pf - st + 0.2))), z = lerp(-1.2, CH + 0.4, k), w = floor(z); mc.group.visible = true; placeOn(mc.group, w.p, w.n, V3(0, 0, -1)); mc.pose(lt * 9, 1 - 0.85 * seg(t, pf, pf + 0.4), 0);
      cam.position.set(0.2, w.p.y + 1.2, z + 3.0 - 0.8 * seg(t, pf, pf + 1)); cam.lookAt(w.p.clone().add(V3(0, 0.25, -1.2))); tun(w.p); blit();
    } }); cue(Wd('Perfect', 3), 'shimmer', { dur: 1.0, gain: 0.6 }); }

  // S05 · spinning silk
  { const i = 4, st = cut(i);
    add({ id: 'S05', at: st, note: 'it curls up; glowing silk spirals around it', draw(lt, d, t, blit) {
      resetT(); setDust(t, -3); const w = floor(CH + 0.2); mc.group.visible = true; placeOn(mc.group, w.p, w.n, V3(1, 0, 0)); mc.pose(0, 0, 0.2, eo(seg(lt, 0, 0.8)));
      silk.mesh.visible = true; silk.mesh.position.copy(w.p).add(V3(0, 0.05, -0.1)); silk.mesh.scale.setScalar(1.0); silk.draw(eio(seg(lt, 0.2, d + 1.2)) * 0.5);
      const tg = w.p.clone().add(V3(0, 0.3, 0)); cam.position.copy(lerpV(axisCam(tg, 2.6, 0.2), axisCam(tg, 2.0, 0.1), eio(lt / d))); cam.lookAt(tg); tun(tg, { aperture: 0.004 }); blit();
    } }); cue(st + 0.2, 'riser', { dur: 2.0, gain: 0.5 }); }

  // S06 · into a cocoon
  { const i = 5, st = cut(i), cc = Wd('cocoon', i);
    add({ id: 'S06', at: st, note: 'silk closes up into a cocoon on cocoon', draw(lt, d, t, blit) {
      resetT(); setDust(t, -3); const w = floor(CH + 0.2), k = eo(seg(t, cc - 0.1, cc + 0.6));
      mc.group.visible = k < 0.6; placeOn(mc.group, w.p, w.n, V3(1, 0, 0)); mc.pose(0, 0, 0.2, 1);
      silk.mesh.visible = k < 0.9; silk.mesh.position.copy(w.p).add(V3(0, 0.05, -0.1)); silk.mesh.scale.setScalar(1.0); silk.draw(0.5 + 0.5 * seg(lt, 0, cc - st));
      coc.group.visible = k > 0; coc.group.position.copy(w.p).add(V3(0, 0.45, -0.1)); coc.group.scale.setScalar(0.9 * Math.max(0.001, eob(k)));
      const tg = w.p.clone().add(V3(0, 0.4, 0)); cam.position.copy(lerpV(axisCam(tg, 2.0, 0.1), axisCam(tg, 2.8, 0.25), eio(lt / d))); cam.lookAt(tg); tun(tg, { aperture: 0.004 }); blit();
    } }); cue(cc, 'plop'); }

  // S07 · "for days… a strange crinkling sound" (the cocoon shivers)
  { const i = 6, st = cut(i);
    add({ id: 'S07', at: st, note: 'close on the cocoon, it shivers and crinkles', draw(lt, d, t, blit) {
      resetT(); setDust(t * 0.5, -3); const w = floor(CH + 0.2); coc.group.visible = true; coc.group.position.copy(w.p).add(V3(0, 0.45, -0.1)); coc.group.scale.setScalar(0.9);
      const sh = Math.sin(t * 38) * 0.04 * (0.5 + 0.5 * Math.sin(t * 3)); coc.group.rotation.set(sh, 0, sh * 0.6);
      const tg = w.p.clone().add(V3(0, 0.45, -0.1)); cam.position.copy(lerpV(axisCam(tg, 2.4, 0.2, -0.3), axisCam(tg, 1.9, 0.15, -0.2), eio(lt / d))); cam.lookAt(tg); tun(w.p, { aperture: 0.004 }); blit();
    } }); cue(st + 0.1, 'crackle', { dur: Le(6) - st + 0.3, gain: 0.7 }); }

  // S08 · "you think it's just earwax" (he frowns, rubs his ear)
  { const i = 7, st = cut(i);
    add({ id: 'S08', at: st, note: 'sleeper frowns, head twitches toward the ear', draw(lt, d, t, blit) {
      resetB('night'); breathe(t); const wig = Math.sin(lt * 26) * Math.exp(-((lt - 0.7) ** 2) * 6);
      hd.face({ lid: 1, brow: -0.8 * eo(seg(lt, 0.1, 0.6)), mouth: 0.1 }); hd.group.rotation.z = 0.05 * wig; hd.group.rotation.y = -0.05 * wig;
      cam.position.copy(lerpV(V3(0.9, 0.8, 2.2), V3(0.7, 0.55, 1.8), eio(lt / d))); const f = hdW(V3(0.2, 0, 0.3)); cam.lookAt(f); bed(f, { aperture: 0.004 }); blit();
    } }); cue(Wd('earwax', 7), 'sniff'); }

  // S09 · "but inside, something is changing" (the cocoon glows)
  { const i = 8, st = cut(i), ch = Wd('changing', i);
    add({ id: 'S09', at: st, note: 'cocoon glows warm from inside, pulsing; slow orbit', draw(lt, d, t, blit) {
      resetT(); const w = floor(CH + 0.2); coc.group.visible = true; coc.group.position.copy(w.p).add(V3(0, 0.45, -0.1)); coc.group.scale.setScalar(0.9);
      coc.set(0, seg(t, st + 0.2, ch + 0.4) * (0.75 + 0.25 * Math.sin(t * 5)));
      const a = lerp(-0.35, 0.35, eio(lt / d)), c = w.p.clone().add(V3(0, 0.45, -0.1)); cam.position.set(Math.sin(a) * 0.6, 0.15, c.z + 2.3); cam.lookAt(c); tun(c, { aperture: 0.004, bloom: 0.55 }); blit();
    } }); cue(st + 0.2, 'riser', { dur: Le(8) - st, gain: 0.5 }); }

  // S10 · "then one morning… crack"
  { const i = 9, st = cut(i), ck = Wd('crack', i);
    add({ id: 'S10', at: st, note: 'morning light in the canal; a crack splits the cocoon on crack', draw(lt, d, t, blit) {
      resetT('morning'); const w = floor(CH + 0.2), c = w.p.clone().add(V3(0, 0.45, -0.1)); coc.group.visible = true; coc.group.position.copy(c); coc.group.scale.setScalar(0.9);
      const k = seg(t, ck, ck + 0.12); coc.set(0.12 * eob(k), 0.6); const sh = t > ck && t < ck + 0.3 ? Math.sin(t * 90) * 0.03 : 0; coc.group.rotation.z = sh;
      cam.position.copy(lerpV(axisCam(c, 2.6, 0.2), axisCam(c, 2.1, 0.15), eio(lt / d))); cam.lookAt(c); tun(c, { aperture: 0.004, bloom: 0.5 }); blit();
    } }); cue(Wd('crack', 9), 'slam', { gain: 0.6 }); }

  // S11 · "the cocoon splits open"
  { const i = 10, st = cut(i);
    add({ id: 'S11', at: st, note: 'the halves fall open, a warm glow spills out', draw(lt, d, t, blit) {
      resetT('morning'); const w = floor(CH + 0.2), c = w.p.clone().add(V3(0, 0.45, -0.1)); coc.group.visible = true; coc.group.position.copy(c); coc.group.scale.setScalar(0.9);
      const k = eio(seg(lt, 0.1, d)); coc.set(0.12 + 0.88 * k, 0.6 + 0.4 * k);
      mfly.group.visible = k > 0.3; mfly.group.position.copy(c).add(V3(0, -0.1, 0)); mfly.group.rotation.set(-Math.PI / 2, 0, 0); mfly.set(0, 0);
      cam.position.copy(lerpV(axisCam(c, 2.1, 0.15), axisCam(c, 2.7, 0.3), eio(lt / d))); cam.lookAt(c); tun(c, { aperture: 0.004, bloom: 0.6 }); blit();
    } }); cue(st + 0.1, 'crackle', { dur: 1.2 }); }

  // S12 · "and a butterfly unfolds its wings… inside your ear"
  { const i = 11, st = cut(i), uf = Wd('unfolds', i);
    add({ id: 'S12', at: st, note: 'the butterfly rises and unfolds its wings, glowing', draw(lt, d, t, blit) {
      resetT('morning'); setDust(t, -3); const w = floor(CH + 0.2), c = w.p.clone().add(V3(0, 0.45, -0.1)); coc.group.visible = true; coc.group.position.copy(c); coc.group.scale.setScalar(0.9); coc.set(1, 0.5);
      const o = eio(seg(t, uf, uf + 1.4)); mfly.group.visible = true; mfly.group.position.copy(c).add(V3(0, 0.1 + 0.55 * o, 0.25 * o)); mfly.group.rotation.set(-Math.PI / 2 + 1.2 * o, 0, 0); mfly.set(o, Math.sin(t * 2) * 0.3 * o);
      cam.position.copy(lerpV(axisCam(c, 3.0, 0.35, 0), axisCam(c, 2.6, 0.4, 0), eio(lt / d))); cam.lookAt(c.clone().add(V3(0, 0.45, 0))); tun(c, { aperture: 0.003, bloom: 0.6 }); blit();
    } }); cue(uf, 'shimmer', { dur: 1.4 }); }

  // S13 · "it flutters, it tickles…" (he squirms and giggles in his sleep)
  { const i = 12, st = cut(i);
    add({ id: 'S13', at: st, note: 'morning: sleeper squirms, half-giggling, head wiggling', draw(lt, d, t, blit) {
      resetB('morning'); const wig = Math.sin(lt * 18);
      hd.face({ lid: 0.9, brow: 0.4 + 0.3 * Math.sin(lt * 6), mouth: 0.25 + 0.12 * Math.abs(Math.sin(lt * 9)) }); hd.group.rotation.y = 0.07 * wig; hd.group.rotation.z = 0.04 * wig;
      cam.position.copy(lerpV(V3(0.6, 0.6, 2.4), V3(0.35, 0.4, 1.9), eio(lt / d))); const f = hdW(V3(0.1, -0.05, 0.4)); cam.lookAt(f); bed(f); blit();
    } }); cue(st + 0.2, 'breath', { dur: 2.0, gain: 0.6 }); }

  // S14 · "so you shake your head… and out it flies"
  { const i = 13, st = cut(i), sk = Wd('shake', i), fl = Wd('flies', i);
    add({ id: 'S14', at: st, note: 'side view: head shakes, the butterfly flies out of the ear toward camera, sparkles', draw(lt, d, t, blit) {
      resetB('morning'); hd.face({ lid: 0.95, brow: 0.2, mouth: 0.2 }); const sh = seg(t, sk, sk + 0.9) * (1 - seg(t, fl - 0.1, fl + 0.3)); hd.group.rotation.y = 0.18 * Math.sin(t * 22) * sh;
      const e = hdW(EAR), k = clamp((t - fl) / 1.6), dir = V3(2.8, 0.9, 2.4).sub(e).normalize();
      fly.group.visible = k > 0; fly.group.position.copy(e).addScaledVector(dir, 1.4 * eo(k)).add(V3(0, 0.1 * Math.sin(t * 6), 0)); fly.group.lookAt(fly.group.position.clone().add(dir)); fly.group.scale.setScalar(0.1 + 0.22 * eo(k)); fly.set(1, t * 22);
      spark.visible = k > 0; const a = spark.geometry.attributes.position.array; for (let j = 0; j < SN; j++) { const td = Math.max(0, (t - fl) - rnd(j) * 0.8), q = e.clone().addScaledVector(dir, 1.4 * eo(clamp(td / 1.6))).add(V3((rnd(j + 1) - 0.5) * 0.3 * td, (rnd(j + 2) - 0.5) * 0.3 * td - 0.2 * td * td, (rnd(j + 3) - 0.5) * 0.3 * td)); a[j * 3] = q.x; a[j * 3 + 1] = q.y; a[j * 3 + 2] = q.z; } spark.geometry.attributes.position.needsUpdate = true;
      cam.position.copy(lerpV(V3(2.9, 0.7, 2.2), V3(2.7, 0.65, 2.5), eio(lt / d))); cam.lookAt(lerpV(e, fly.group.position, 0.45 * k)); bed(e, { aperture: 0.0015 }); blit();
    } }); cue(sk, 'whoosh', { gain: 0.5 }); cue(fl, 'shimmer', { dur: 1.6 }); }

  // S15 · CTA: wide awake; the butterfly lands on his nose
  { const i = 14, st = cut(i);
    add({ id: 'S15', at: st, note: 'wide-eyed, small smile; the butterfly lands on his nose and flaps slowly', draw(lt, d, t, blit) {
      resetB('morning'); hd.face({ lid: -0.3, brow: 0.9, mouth: 0.25, look: [0, 0.35] });
      const land = eio(seg(lt, 0, 1.4)), nose = hdW(V3(0, -0.02, 0.66)); fly.group.visible = true; fly.group.position.copy(lerpV(nose.clone().add(V3(0.7, 0.6, 0.5)), nose.clone().add(V3(0, 0.05, 0)), land)); fly.group.scale.setScalar(0.32);
      fly.group.lookAt(fly.group.position.clone().add(V3(-0.3, 0.1, 1))); fly.set(1, land < 1 ? t * 20 : Math.sin(t * 3) * 1.2);
      cam.position.copy(lerpV(V3(0.1, 0.9, 2.9), V3(0.03, 0.75, 2.2), eio(lt / d))); cam.lookAt(FACE); bed(FACE); blit();
    } }); cue(Wd('too', 14), 'shimmer', { dur: 1.0, gain: 0.5 }); }

  S.forEach((s, k) => { if (k) cue(s.at, 'whoosh', { gain: 0.3 }); });
  return { shots: S, cues: CUES };
}
