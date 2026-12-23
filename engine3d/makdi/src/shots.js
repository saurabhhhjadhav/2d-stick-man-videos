// अगर मकड़ी नाक में घुस जाए? : the shot list. Bedroom (the sleeper's face) ↔ inside the nose (macro tunnel).
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import { pill } from './core/look2d.js';
import * as K from './core/makdi.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const wob = (t, f = 0.7, a = 1) => a * (Math.sin(t * f * 6.283) * 0.6 + Math.sin(t * f * 2.7 + 1.3) * 0.4);

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = camera(30);
  const BLOOK = { aperture: 0.0024, maxblur: 0.009, bloom: 0.3, bloomThreshold: 0.8, vignette: 0.5, warm: 0.03, grain: 0.01, exposure: 0.95, sat: 1.06, con: 1.06, lift: -0.01 };
  const TLOOK = { aperture: 0.003, maxblur: 0.01, bloom: 0.34, bloomThreshold: 0.8, vignette: 0.6, warm: 0.04, exposure: 1.0, grain: 0.01, sat: 1.08, con: 1.07, lift: -0.01 };

  // ── worlds ──
  const B = K.bedroom(E), hd = B.head;
  const sp = K.makeSpider(); sp.group.scale.setScalar(0.075); hd.group.add(sp.group);
  const TN = K.tunnel(E), msp = K.makeSpider(); msp.group.scale.setScalar(0.55); TN.scene.add(msp.group);
  const web = K.makeWeb(); TN.scene.add(web.group); const thread = K.makeThread(); TN.scene.add(thread.mesh);
  const eggs = K.makeEggs(300); TN.scene.add(eggs.group);
  const NB = 260, swarm = K.makeSwarm(NB); TN.scene.add(swarm.im);
  const FACEN = 420, faceSwarm = K.makeSwarm(FACEN, '#2A1A12'); hd.group.add(faceSwarm.im);
  const burst = K.makeSwarm(160, '#2A1A12'); B.scene.add(burst.im);
  const dot = K.softDot();
  const mist = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size: 0.18, transparent: true, opacity: 0.55, depthWrite: false, color: '#EAF4FF' }));
  const MN = 260; mist.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MN * 3), 3)); mist.frustumCulled = false; B.scene.add(mist);
  const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dot, size: 0.028, transparent: true, opacity: 0.45, depthWrite: false, color: '#FFD8C8' }));
  const DN = 220; dust.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 3), 3)); dust.frustumCulled = false; TN.scene.add(dust);

  // ── helpers ──
  const hdW = (p) => { hd.group.updateMatrixWorld(true); return hd.group.localToWorld(p.clone()); };
  const onFace = (p, lift = 0) => {
    const q = p.clone(), a = [0, 0, 0], g = (dx, dy, dz) => { a[0] = q.x + dx; a[1] = q.y + dy; a[2] = q.z + dz; return K.headSDF(a); };
    const n = V3(0, 0, 1);
    for (let k = 0; k < 5; k++) { const d = g(0, 0, 0), e = 0.004; n.set(g(e, 0, 0) - g(-e, 0, 0), g(0, e, 0) - g(0, -e, 0), g(0, 0, e) - g(0, 0, -e)).normalize(); q.addScaledVector(n, -d); }
    return { p: q.addScaledVector(n, lift), n };
  };
  const placeOn = (obj, p, n, fwd) => { obj.position.copy(p); const y = n.clone().normalize(), z = fwd.clone().addScaledVector(y, -fwd.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const resetB = (mood = 'night') => {
    B.setMood(mood); hd.group.position.set(0, 0, 0); hd.group.rotation.set(-0.32, 0, 0); hd.face({ lid: 1 });
    sp.group.visible = false; faceSwarm.im.visible = false; burst.im.visible = false; mist.visible = false;
  };
  const resetT = () => { msp.group.visible = false; web.grow(0, 0); web.group.visible = false; web.group.position.z = K.WEBZ; web.group.rotation.z = 0; thread.mesh.visible = false; eggs.group.visible = false; swarm.im.visible = false; dust.visible = false; };
  const breathe = (t) => { hd.group.position.y = 0.012 * Math.sin(t * 1.6); hd.group.rotation.x = -0.32 + 0.012 * Math.sin(t * 1.6); };
  const FACE = V3(0, 0.05, 0.35);
  const bed = (focusP, extra = {}) => E.render(B.scene, cam, { ...BLOOK, focus: cam.position.distanceTo(focusP), ...extra });
  const tun = (focusP, extra = {}) => { TN.lamp.position.copy(cam.position).add(V3(0.15, 0.25, 0)); E.render(TN.scene, cam, { ...TLOOK, focus: cam.position.distanceTo(focusP), ...extra }); };
  const mspAt = (a, z, h, fwd, phase, amt = 1, fang = 0) => { const w = K.wallPoint(a, z, h); msp.group.visible = true; placeOn(msp.group, w.p, w.n, fwd); msp.pose(phase, amt, fang); return w.p; };
  const setDust = (t, z0) => { dust.visible = true; const a = dust.geometry.attributes.position.array; for (let i = 0; i < DN; i++) { const r = 1.1 * Math.sqrt(rnd(i)), th = rnd(i + 7) * 6.28 + t * 0.1, z = z0 - ((rnd(i + 3) * 6 + t * (0.25 + rnd(i + 5) * 0.3)) % 6); a[i * 3] = Math.cos(th) * r; a[i * 3 + 1] = Math.sin(th) * r + 0.05 * Math.sin(t + i); a[i * 3 + 2] = z; } dust.geometry.attributes.position.needsUpdate = true; };
  const axisCam = (c, k, up = 0.0, back = 1.0) => { const toAxis = V3(-c.x, -c.y, 0).normalize(); return c.clone().addScaledVector(toAxis, k).add(V3(0, up, back)); };
  const tag = () => { ctx.save(); ctx.font = '700 34px Poppins'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('काल्पनिक  /  FICTION', 540, 120); ctx.restore(); };
  const PATH = new THREE.CatmullRomCurve3([V3(0.47, -0.32, 0.12), V3(0.36, -0.24, 0.33), V3(0.22, -0.26, 0.45), V3(0.11, -0.25, 0.52), V3(0.055, -0.235, 0.535)]);

  // S01 · sleeper, night, push-in
  add({ id: 'S01', at: cut(0), note: 'sleeping face, night, push in', draw(lt, d, t, blit) {
    resetB('night'); breathe(t); hd.face({ lid: 1, mouth: 0.08 });
    cam.position.copy(lerpV(V3(0.55, 1.15, 3.7), V3(0.18, 0.95, 2.75), eio(lt / d))); cam.lookAt(FACE); bed(FACE); blit(); tag();
  } });
  cue(0.1, 'snore', { dur: 2.4 });

  // S02 · spider crosses the cheek and slips into the nostril on घुस
  { const i = 1, st = cut(i), gh = Wd('घुस', i);
    add({ id: 'S02', at: st, note: 'spider walks cheek → nostril, disappears inside on घुस', draw(lt, d, t, blit) {
      resetB('night'); breathe(t); hd.face({ lid: 1, mouth: 0.08 });
      const tt = t - st, k = clamp(tt / (gh - st + 0.25)), u = eio(k), p = PATH.getPointAt(Math.min(0.999, u)), ahead = PATH.getPointAt(Math.min(1, u + 0.02)).sub(p);
      const s = onFace(p, 0.004); sp.group.visible = true; placeOn(sp.group, s.p, s.n, ahead.lengthSq() > 1e-8 ? ahead : V3(-0.3, 0, 1));
      const inK = seg(t, gh - 0.05, gh + 0.45); sp.group.scale.setScalar(0.075 * Math.max(0.001, 1 - eo(inK))); sp.group.position.lerp(K.NOSTRIL[0].clone().add(V3(0, 0.02, -0.03)), eo(inK));
      sp.pose(tt * 14, 1 - inK);
      const tgt = hdW(sp.group.position);
      cam.position.copy(lerpV(V3(1.2, 0.55, 2.7), V3(0.5, -0.1, 1.75), eio(seg(lt, 0, d)))); cam.lookAt(lerpV(hdW(V3(0.2, -0.2, 0.4)), tgt, 0.5)); bed(tgt, { aperture: 0.0025 }); blit();
    } });
    for (let k = 0; k < 6; k++) cue(st + 0.3 + k * 0.32, 'tick', { gain: 0.35 });
    cue(gh, 'slurp'); }

  // S03 · macro: the spider faces us at the nostril, fangs, turns away on नहीं
  { const i = 2, st = cut(i), nh = Wd('नहीं', i);
    add({ id: 'S03', at: st, note: 'macro: spider faces camera, fangs, turns on नहीं', draw(lt, d, t, blit) {
      resetT(); setDust(t, 1);
      const turn = eio(seg(t, nh - 0.1, nh + 0.5)), fwd = V3(Math.sin(turn * Math.PI) * 0.6, 0, 1 - 2 * turn).normalize();
      const p = mspAt(-Math.PI / 2, -0.35 - 0.2 * turn, 0, fwd, lt * 6 * turn, 0.3 + 0.7 * turn, eo(seg(lt, 0.2, 0.6)) * (1 - turn));
      cam.position.copy(lerpV(V3(0.35, -0.15, 1.75), V3(0.15, -0.35, 1.3), eio(lt / d))); cam.lookAt(p.clone().add(V3(0, 0.35, 0))); tun(p, { aperture: 0.0035 }); blit();
    } }); }

  // S04 · tracking shot deeper; arrives in the wide chamber on घर
  { const i = 3, st = cut(i), gh = Wd('घर', i);
    add({ id: 'S04', at: st, note: 'follow the spider deeper; arrives on घर', draw(lt, d, t, blit) {
      resetT(); setDust(t, 0);
      const k = eio(clamp((t - st) / (gh - st + 0.3))), z = lerp(-0.6, K.WEBZ + 0.6, k);
      const p = mspAt(-Math.PI / 2 + 0.15 * Math.sin(lt * 1.5), z, 0, V3(0, 0, -1), lt * 14, 1 - 0.8 * seg(t, gh + 0.2, gh + 0.8));
      cam.position.set(0.2 + wob(lt, 0.2, 0.08), p.y + 1.15 + wob(lt + 3, 0.25, 0.05), z + 3.1 - 0.5 * seg(t, gh, gh + 1)); cam.lookAt(p.clone().add(V3(0, 0.3, -1.6)));
      tun(p); blit();
    } }); }

  // S05 · one shining thread across the chamber
  { const i = 4, st = cut(i);
    add({ id: 'S05', at: st, note: 'one thread spun across the chamber, spider rides it', draw(lt, d, t, blit) {
      resetT(); setDust(t, -3); thread.mesh.visible = true; const k = eio(seg(lt, 0.15, d - 0.1)); thread.draw(k);
      const kk = Math.max(0.001, Math.min(0.999, k)), p = thread.curve.getPointAt(kk), tg = thread.curve.getTangentAt(kk);
      msp.group.visible = true; placeOn(msp.group, p.clone().add(V3(0, -0.02, 0)), V3(0, -1, 0), tg); msp.pose(lt * 12, 0.8);
      cam.position.copy(lerpV(V3(0.6, 0.1, K.WEBZ + 3.6), V3(0.2, -0.05, K.WEBZ + 3.0), eio(lt / d))); cam.lookAt(V3(0, -0.05, K.WEBZ)); tun(V3(0, 0, K.WEBZ)); blit();
    } }); cue(st + 0.2, 'riser', { dur: 1.6, gain: 0.5 }); }

  // S06 · the whole web
  { const i = 5, st = cut(i), jl = Wd('जाला', i);
    add({ id: 'S06', at: st, note: 'full web grows, camera pulls back', draw(lt, d, t, blit) {
      resetT(); setDust(t, -3); web.group.visible = true; web.grow(seg(t, st, jl), seg(t, jl - 0.15, jl + 0.9));
      mspAt(Math.PI / 2 - 0.1, K.WEBZ, 0.05, V3(0, -1, 0), lt * 10, 0.6);
      cam.position.copy(lerpV(V3(0.15, 0.05, K.WEBZ + 3.0), V3(0.05, -0.1, K.WEBZ + 4.0), eio(lt / d))); cam.lookAt(V3(0, 0, K.WEBZ)); tun(V3(0, 0, K.WEBZ), { bloom: 0.45 }); blit();
    } }); cue(st + 0.4, 'shimmer', { dur: 1.2 }); }

  // S07 · the web breathes
  { const i = 6, st = cut(i), tn = Wd('टूटता', i);
    add({ id: 'S07', at: st, note: 'web bulges with each breath; stops on टूटता', draw(lt, d, t, blit) {
      resetT(); web.group.visible = true; web.grow(1, 1);
      const br = Math.sin(lt * 3.2) * (1 - 0.7 * seg(t, tn, tn + 0.4)); web.group.position.z = K.WEBZ + 0.28 * br; web.group.rotation.z = 0.02 * br;
      setDust(t * (2 + 1.2 * br), -2); mspAt(Math.PI / 2 - 0.1, K.WEBZ, 0.05, V3(0, -1, 0), 0, 0.2);
      cam.position.copy(lerpV(V3(-0.5, 0.3, K.WEBZ + 3.8), V3(0.45, 0.1, K.WEBZ + 3.4), eio(lt / d))); cam.lookAt(V3(0, 0, K.WEBZ)); tun(V3(0, 0, K.WEBZ)); blit();
    } }); cue(st + 0.1, 'breath', { dur: Le(6) - st + 0.2 }); cue(tn, 'thud', { gain: 0.5 }); }

  // S08 · first eggs
  { const i = 7, st = cut(i), ad = Wd('अंडे', i);
    add({ id: 'S08', at: st, note: 'first eggs pop out on अंडे', draw(lt, d, t, blit) {
      resetT(); web.group.visible = true; web.grow(1, 1); eggs.group.visible = true;
      eggs.place((j) => (j < 6 ? eob(seg(t, ad + j * 0.18, ad + j * 0.18 + 0.3)) : 0));
      const c = eggs.world(0); mspAt(-Math.PI / 2 + 0.35, K.WEBZ + 0.1, 0, V3(0, 0, 1), lt * 3, 0.25);
      cam.position.copy(lerpV(axisCam(c, 0.95, 0, 1.9), axisCam(c, 0.8, 0, 1.4), eio(lt / d))); cam.lookAt(c.clone().add(V3(0, 0, -0.3))); tun(c, { aperture: 0.0025, exposure: 0.9 }); blit();
    } }); cue(ad, 'plop'); }

  // S09 · 1, 2 … then 300
  { const i = 8, st = cut(i), dd = Wd('दो', i), nh = Wd('नहीं', i), ts = Wd('तीन', i);
    add({ id: 'S09', at: st, note: 'eggs 1, 2, then all 300 pop in on नहीं; "300" pill', draw(lt, d, t, blit) {
      resetT(); web.group.visible = true; web.grow(1, 1); eggs.group.visible = true;
      eggs.place((j) => (j === 0 ? 1 : j === 1 ? eob(seg(t, dd, dd + 0.25)) : eob(seg(t, nh + j * 0.0045, nh + j * 0.0045 + 0.22))));
      const c = eggs.world(0), k = eio(seg(t, nh, nh + 1.2));
      cam.position.copy(lerpV(axisCam(c, 0.6, 0, 0.75), axisCam(c, 1.05, 0, 2.3), k)); cam.lookAt(c.clone().add(V3(0, 0, -0.1))); tun(c, { aperture: 0.0025, exposure: 0.9 }); blit();
      const pk = eob(seg(t, ts - 0.05, ts + 0.3)); if (pk > 0) pill('300', 540, 520, 3.2 * pk, '#FFD43B');
    } }); cue(Wd('एक', 8), 'pop', { gain: 0.5 }); cue(dd, 'pop', { gain: 0.5 }); cue(nh, 'popburst', { dur: 1.3 }); }

  // S10 · the sleeper twitches
  { const i = 9, st = cut(i), gd = Wd('गुदगुदी', i);
    add({ id: 'S10', at: st, note: 'sleeper frowns, head wiggles on गुदगुदी', draw(lt, d, t, blit) {
      resetB('night'); breathe(t); const wig = Math.sin(lt * 30) * Math.exp(-((t - gd - 0.3) ** 2) * 8);
      hd.face({ lid: 1, brow: -0.8 * eo(seg(lt, 0.2, 0.8)), mouth: 0.12 + 0.1 * Math.abs(wig) });
      hd.group.rotation.y = 0.06 * wig; hd.group.rotation.z = 0.03 * wig;
      cam.position.copy(lerpV(V3(-0.45, 0.85, 2.4), V3(-0.2, 0.55, 1.95), eio(lt / d))); const f = hdW(V3(0, -0.1, 0.45)); cam.lookAt(f); bed(f, { aperture: 0.0025 }); blit();
    } }); cue(gd, 'sniff'); }

  // S11 · eggs crack, babies tumble out
  { const i = 10, st = cut(i), ft = Wd('फूट', i);
    add({ id: 'S11', at: st, note: 'eggs wobble then pop from फूट; babies appear', draw(lt, d, t, blit) {
      resetT(); web.group.visible = true; web.grow(1, 1); eggs.group.visible = true; swarm.im.visible = true;
      const hatch = (j) => seg(t, ft + rnd(j) * 1.6, ft + rnd(j) * 1.6 + 0.12);
      eggs.place((j) => { const h = hatch(j); const w = 1 + 0.06 * Math.sin(t * 40 + j) * seg(t, st, ft); return h > 0 ? (1 - h) * 1.15 : w; });
      const up = V3(0, 1, 0).applyQuaternion(eggs.group.quaternion);
      for (let j = 0; j < NB; j++) { const h = hatch(j); if (h <= 0) { swarm.set(j, V3(), up, V3(0, 0, 1), 0); continue; }
        const p = eggs.world(j % eggs.count), out = clamp((t - ft - rnd(j) * 1.6) * 0.6), a = rnd(j + 11) * 6.28;
        swarm.set(j, p.clone().add(V3(Math.cos(a) * out, 0.03, Math.sin(a) * out)), up, V3(Math.cos(a), 0, Math.sin(a)), 0.07 * eo(h)); }
      swarm.commit(); const c = eggs.world(0);
      cam.position.copy(lerpV(axisCam(c, 0.95, 0, 1.6), axisCam(c, 0.8, 0, 1.1), eio(lt / d))); cam.lookAt(c); tun(c, { aperture: 0.0025, exposure: 0.9 }); blit();
    } }); cue(ft, 'crackle', { dur: 2.0 }); }

  // S12 · the swarm runs everywhere
  { const i = 11, st = cut(i);
    add({ id: 'S12', at: st, note: 'hundreds of babies run along the walls, camera rushes', draw(lt, d, t, blit) {
      resetT(); web.group.visible = true; web.grow(1, 1); swarm.im.visible = true; setDust(t, 0);
      for (let j = 0; j < NB; j++) {
        const a0 = rnd(j) * 6.28, z0 = K.WEBZ + 0.4 + rnd(j + 3) * 2.6, va = (rnd(j + 5) - 0.5) * 2.2, vz = (rnd(j + 9) - 0.35) * 1.6, tt = lt;
        const a = a0 + va * tt, z = Math.min(1.2, z0 + vz * tt), w = K.wallPoint(a, z, 0), R = K.TR(z);
        swarm.set(j, w.p, w.n, V3(-Math.sin(a) * va * R, Math.cos(a) * va * R, vz), 0.12 * (0.8 + 0.4 * rnd(j + 1)));
      }
      swarm.commit();
      const z = lerp(K.WEBZ + 4.2, K.WEBZ + 2.8, eio(lt / d)); cam.position.set(0.15 * Math.sin(lt), -0.05, z); cam.lookAt(V3(0.3, -0.5, K.WEBZ + 0.5)); cam.rotateZ(0.12 * Math.sin(lt * 0.8));
      tun(V3(0, 0, z - 1.6)); blit();
    } }); cue(st, 'skitter', { dur: Le(11) - st + 0.4 }); }

  // S13 · morning, the pre-sneeze build-up
  { const i = 12, st = cut(i);
    add({ id: 'S13', at: st, note: 'morning; eyes squeeze, head tips back, mouth opens', draw(lt, d, t, blit) {
      resetB('morning'); const k = eio(seg(t, st + 0.3, Le(12) + 0.2));
      hd.group.rotation.x = -0.32 - 0.22 * k; hd.group.position.y = 0.05 * k;
      hd.face({ lid: lerp(0.55, 0.95, k), brow: 0.9 * k, mouth: 0.15 + 0.5 * k, look: [0, 0.6] });
      cam.position.copy(lerpV(V3(0.3, 0.6, 2.4), V3(0.12, 0.15, 1.6), eio(lt / d))); const f = hdW(V3(0, -0.12, 0.45)); cam.lookAt(f); bed(f); blit();
    } }); cue(st + 0.4, 'inhale', { dur: Le(12) - st }); }

  // S14 · SNEEZE: the army blasts out
  { const i = 13, st = cut(i), T0 = st + 0.12;
    add({ id: 'S14', at: st, note: 'sneeze: head snaps forward, mist + babies shoot at camera', draw(lt, d, t, blit) {
      resetB('morning'); const sn = t - T0, jerk = sn > 0 ? Math.exp(-sn * 4) : 0;
      hd.group.rotation.x = -0.32 + 0.38 * jerk; hd.group.position.set(0, -0.06 * jerk, 0.12 * jerk);
      hd.face({ lid: 1, brow: -0.6 * jerk + 0.3, mouth: 0.75 * jerk + 0.2 });
      const n0 = hdW(K.NOSTRIL[0]), n1 = hdW(K.NOSTRIL[1]), dir = V3(0, -0.25, 1).applyQuaternion(hd.group.quaternion).normalize();
      burst.im.visible = sn > 0; mist.visible = sn > 0;
      for (let j = 0; j < burst.N; j++) { const td = Math.max(0, sn - rnd(j) * 0.35), o = j % 2 ? n0 : n1;
        const sv = V3(rnd(j + 1) - 0.5, rnd(j + 2) - 0.5, rnd(j + 3) - 0.5).multiplyScalar(1.4).add(dir.clone().multiplyScalar(2.2 + rnd(j + 4) * 2));
        burst.set(j, o.clone().addScaledVector(sv, td).add(V3(0, -1.2 * td * td, 0)), V3(rnd(j + 6) - 0.5, 1, rnd(j + 7)), sv, td > 0 ? 0.03 + 0.02 * rnd(j) : 0); }
      burst.commit();
      const mp = mist.geometry.attributes.position.array;
      for (let j = 0; j < MN; j++) { const td = Math.max(0, sn - rnd(j + 50) * 0.2), o = j % 2 ? n0 : n1, sv = V3(rnd(j + 21) - 0.5, rnd(j + 22) - 0.5, rnd(j + 23) - 0.5).multiplyScalar(1.6).add(dir.clone().multiplyScalar(1.5 + rnd(j + 24) * 1.5)), p = o.clone().addScaledVector(sv, td * Math.exp(-td * 0.8)); mp[j * 3] = p.x; mp[j * 3 + 1] = p.y; mp[j * 3 + 2] = p.z; }
      mist.geometry.attributes.position.needsUpdate = true; mist.material.opacity = 0.55 * Math.exp(-Math.max(0, sn) * 1.2);
      const sh = jerk * 0.04; cam.position.copy(lerpV(V3(0.05, 0.05, 1.9), V3(0.25, 0.25, 2.5), eo(seg(lt, 0.1, d)))).add(V3(Math.sin(t * 70) * sh, Math.cos(t * 63) * sh, 0)); const f = hdW(V3(0, -0.1, 0.45)); cam.lookAt(f); bed(f, { aperture: 0.002 }); blit();
    } }); cue(T0 - 0.02, 'sneeze'); cue(T0 + 0.1, 'skitter', { dur: 2.2, gain: 0.8 }); }

  // S15 · wide awake, face covered
  { const i = 14, st = cut(i);
    const spots = []; for (let j = 0; j < FACEN; j++) spots.push(V3((rnd(j * 0.7313 + 0.13) * 2 - 1) * 0.45, -0.18 + (rnd(j * 1.9137 + 5.71) * 2 - 1) * 0.46, 0.6));
    add({ id: 'S15', at: st, note: 'shocked eyes; babies spread from the nostrils over the face', draw(lt, d, t, blit) {
      resetB('morning'); hd.face({ lid: -0.35, brow: 1, mouth: 0.55, look: [Math.sin(lt * 2.2) * 0.5, -0.2] });
      faceSwarm.im.visible = true;
      for (let j = 0; j < FACEN; j++) {
        const s0 = spots[j], when = Math.hypot(s0.x, s0.y + 0.2) * 3.2 - 0.4, k = clamp((lt - when) / 0.6);
        if (k <= 0) { faceSwarm.set(j, V3(), V3(0, 1, 0), V3(0, 0, 1), 0); continue; }
        const a = rnd(j + 99) * 6.28 + lt * (rnd(j + 5) - 0.5), q = V3(lerp(0.05 * Math.sign(s0.x || 1), s0.x, k), lerp(-0.22, s0.y, k), 0.5).add(V3(Math.cos(a) * 0.015, Math.sin(a) * 0.015, 0));
        if (Math.hypot(Math.abs(q.x) - 0.17, q.y - 0.1) < 0.11 || q.y < -0.62) { faceSwarm.set(j, V3(), V3(0, 1, 0), V3(0, 0, 1), 0); continue; }
        const s = onFace(q, 0.003); faceSwarm.set(j, s.p, s.n, V3(Math.cos(a), Math.sin(a), 0), 0.022 + 0.008 * rnd(j));
      }
      faceSwarm.commit();
      cam.position.copy(lerpV(V3(0.1, 0.9, 2.9), V3(0.03, 0.75, 2.2), eio(lt / d))); cam.lookAt(FACE); bed(FACE); blit();
    } }); cue(st, 'skitter', { dur: 3.5, gain: 0.5 }); cue(Wd('जगह', 14), 'boom', { gain: 0.6 }); }

  S.forEach((s, k) => { if (k) cue(s.at, 'whoosh', { gain: 0.35 }); });
  return { shots: S, cues: CUES };
}
