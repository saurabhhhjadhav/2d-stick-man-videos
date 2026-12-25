// "If a pig rolled in mud…" kit: a cute glossy cartoon pig that gets muddy, gets oiled, wears sunglasses, sweats (or fails to)
// and morphs into a curvy pink sports car; a mud puddle, an oil puddle with a tipped can, a red barn and hay bales for the farm.
import * as THREE from 'three';
import { mesh, ellipsoid, smax, smin } from './sdf.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, ...o });
export const PINK = new THREE.Color('#F7A8BA'), MUD = new THREE.Color('#6E4A2C'), OIL = new THREE.Color('#141217'), PAINT = new THREE.Color('#FF4F8B');

/** farm props on top of the garden: a red barn, hay bales, a mud puddle and an oil puddle with a tipped oil can */
export function farm(scene) {
  const barn = new THREE.Group(); barn.position.set(2.6, 0, -4.6); barn.rotation.y = -0.35; scene.add(barn);
  const red = mat('#C8322E', { roughness: 0.7, clearcoat: 0 }), white = mat('#FFFFFF', { roughness: 0.5 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 2.0), red); wall.position.y = 0.85; wall.castShadow = true; barn.add(wall);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.1, 3, 1), mat('#6B2A22', { roughness: 0.6 })); roof.rotation.set(0, 0, Math.PI / 2); roof.rotation.order = 'ZYX'; roof.rotation.y = Math.PI / 2; roof.position.y = 2.15; roof.scale.set(0.62, 1, 0.9); barn.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.05), white); door.position.set(0, 0.55, 1.01); barn.add(door);
  for (const r of [0.78, -0.78]) { const x = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.06), white); x.rotation.z = r; x.position.set(0, 0.55, 1.04); barn.add(x); }
  const hay = mat('#E8C15A', { roughness: 0.9, clearcoat: 0 });
  for (const [x, z, r] of [[-2.2, -3.2, 0.3], [-1.6, -3.6, -0.2], [-1.9, -3.4, 0]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 24), hay); b.rotation.set(0, r, Math.PI / 2); b.position.set(x, 0.32 + (r === 0 ? 0.5 : 0), z); b.castShadow = true; scene.add(b); }
  const puddle = (col, rough, x, z, s) => { const p = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshPhysicalMaterial({ color: col, roughness: rough, clearcoat: rough < 0.2 ? 1 : 0.4, metalness: rough < 0.2 ? 0.3 : 0 }));
    p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, z); p.scale.set(s, s * 0.75, 1); p.receiveShadow = true; scene.add(p); return p; };
  const mudP = puddle('#5E3D22', 0.55, 0, 1.0, 0.75), oilP = puddle('#0B0A0E', 0.06, 0, 1.0, 0.7);
  const can = new THREE.Group(); const cb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.12), mat('#2D6BE0', { roughness: 0.35 })); can.add(cb);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.14, 12), mat('#D9D9D9', { metalness: 1, roughness: 0.25 })); sp.position.set(0.07, 0.19, 0); can.add(sp);
  const lab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.125), mat('#FFD43B')); can.add(lab);
  can.rotation.z = Math.PI / 2 + 0.2; can.position.set(0.75, 0.07, 1.25); can.castShadow = true; scene.add(can);
  return { barn, mudP, oilP, can };
}

export function makePig() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skinM = new THREE.MeshPhysicalMaterial({ color: PINK.clone(), roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25, sheen: 0.5, sheenColor: new THREE.Color('#FFD6E0') });
  const snoutM = mat('#F48BA3', { roughness: 0.4 }), dark = mat('#2A1A1E', { roughness: 0.3, clearcoat: 0.6 });
  const torsoF = (p) => { let d = ellipsoid(p, [0, 0.43, -0.02], [0.35, 0.31, 0.47]); d = smin(d, ellipsoid(p, [0, 0.36, -0.05], [0.33, 0.27, 0.42]), 0.06); return d; };
  const torso = new THREE.Mesh(mesh(torsoF, [[-0.4, 0.08, -0.53], [0.4, 0.78, 0.5]], 0.012), skinM); torso.castShadow = true; body.add(torso);
  const head = new THREE.Group(); head.position.set(0, 0.55, 0.42); body.add(head);
  const headF = (p) => { let d = ellipsoid(p, [0, 0, 0.02], [0.25, 0.23, 0.22]); d = smin(d, ellipsoid(p, [0, -0.05, -0.08], [0.22, 0.2, 0.16]), 0.06);
    for (const s of [-1, 1]) d = smin(d, ellipsoid([p[0] - s * 0.15, p[1] - 0.21, p[2] + 0.02], [0, 0, 0], [0.07, 0.09, 0.03]), 0.03); return d; };
  const skull = new THREE.Mesh(mesh(headF, [[-0.3, -0.27, -0.26], [0.3, 0.33, 0.26]], 0.01), skinM); skull.castShadow = true; head.add(skull);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.09, 32), snoutM); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.04, 0.24); head.add(snout);
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), dark); n.scale.set(0.8, 1.3, 0.5); n.position.set(s * 0.04, -0.04, 0.29); head.add(n); }
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.1, 0.07, 0.17); head.add(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 18), mat('#FFFFFF', { roughness: 0.15 })));
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 12), mat('#0E0A08', { roughness: 0.05 })); pu.position.z = 0.045; e.add(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(0.018, 0.024, 0.08); e.add(hl); eyes.push(e);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 24, Math.PI), dark); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.13, 0.19); head.add(mouth);
  const legs = [];
  for (const [x, z] of [[0.19, 0.24], [-0.19, 0.24], [0.19, -0.26], [-0.19, -0.26]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.22, z); body.add(hip);
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.12, 4, 12), skinM); l.position.y = -0.09; hip.add(l);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.05, 16), dark); hoof.position.y = -0.2; hip.add(hoof); legs.push(hip);
  }
  const tailCurve = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const a = i * 0.9; return V3(Math.cos(a) * 0.045, 0.5 + i * 0.008, -0.47 - i * 0.012 + Math.sin(a) * 0.02); }));
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 48, 0.014, 8), skinM); body.add(tail);
  // mud / oil drips stuck on the body (scale with the coat)
  const drips = [], dripM = new THREE.MeshPhysicalMaterial({ color: MUD.clone(), roughness: 0.7, clearcoat: 0.3 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 0.25 + (i % 5) * 0.09; const dd = new THREE.Mesh(new THREE.SphereGeometry(0.04 + (i % 3) * 0.015, 12, 8), dripM);
    dd.position.set(Math.cos(a) * 0.33, y, Math.sin(a) * 0.4); dd.scale.set(1, 1.6, 1); body.add(dd); drips.push(dd); }
  // sunglasses + sweat drop
  const shades = new THREE.Group(); head.add(shades); shades.position.set(0, 0.075, 0.24);
  for (const s of [-1, 1]) { const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), mat('#0A0A0A', { roughness: 0.05, clearcoat: 1 })); ln.rotation.x = Math.PI / 2; ln.position.x = s * 0.1; shades.add(ln); }
  shades.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.015), mat('#0A0A0A')));
  const sweat = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#9FD8FF', roughness: 0.05, transmission: 0.3, clearcoat: 1 })); sweat.scale.set(1, 1.4, 1); sweat.position.set(0.14, 0.17, 0.1); head.add(sweat);
  // the sports car (hidden until the transformation): curvy pink coupe, dark glass, round lamps, curly-tail spoiler
  const car = new THREE.Group(); body.add(car);
  const paintM = new THREE.MeshPhysicalMaterial({ color: PAINT.clone(), metalness: 0.45, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }), blackM = mat('#0D0D10', { roughness: 0.2, clearcoat: 1, metalness: 0.3 });
  const hyper = new THREE.Group(); car.add(hyper);
  const coupeF = (p) => { let d = ellipsoid(p, [0, 0.27, 0.0], [0.5, 0.17, 0.95]); d = smin(d, ellipsoid(p, [0, 0.38, -0.2], [0.4, 0.17, 0.6]), 0.12);
    for (const s of [-1, 1]) d = smin(d, ellipsoid(p, [s * 0.4, 0.27, 0.55], [0.14, 0.13, 0.28]), 0.06);     // round front fenders
    return smax(d, 0.1 - p[1], 0.03); };
  const coupe = new THREE.Mesh(mesh(coupeF, [[-0.56, 0.08, -1.0], [0.56, 0.58, 1.0]], 0.012), paintM); coupe.castShadow = true; hyper.add(coupe);
  const glass = new THREE.Mesh(mesh((p) => smax(ellipsoid(p, [0, 0.45, -0.18], [0.31, 0.15, 0.42]), 0.4 - p[1], 0.02), [[-0.34, 0.38, -0.62], [0.34, 0.62, 0.26]], 0.01), new THREE.MeshPhysicalMaterial({ color: '#0A0C12', metalness: 0.4, roughness: 0.04, clearcoat: 1 })); hyper.add(glass);
  for (const s of [-1, 1]) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: '#FFF8E0' })); lamp.scale.set(1, 1, 0.4); lamp.position.set(s * 0.38, 0.33, 0.84); hyper.add(lamp); }
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: '#FF2A2A' })); tailL.position.set(0, 0.36, -0.95); hyper.add(tailL);
  const diff = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.08), blackM); diff.position.set(0, 0.15, -0.92); hyper.add(diff);
  const spoilerCurve = new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => { const a = i * 0.8; return V3(-0.3 + i * 0.04, 0.6 + Math.sin(a) * 0.04, -0.78 + Math.cos(a) * 0.04); }));
  const spoiler = new THREE.Mesh(new THREE.TubeGeometry(spoilerCurve, 64, 0.03, 10), paintM); hyper.add(spoiler);
  hyper.scale.setScalar(0.001);
  const wheels = [];
  for (const [x, z] of [[0.47, 0.55], [-0.47, 0.55], [0.48, -0.58], [-0.48, -0.58]]) {
    const w = new THREE.Group(); w.position.set(x, 0.17, z); car.add(w);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.06, 16, 32), mat('#151515', { roughness: 0.7, clearcoat: 0 })); tyre.rotation.y = Math.PI / 2; w.add(tyre);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 24), new THREE.MeshPhysicalMaterial({ color: '#E8E8EE', metalness: 1, roughness: 0.2 })); rim.rotation.z = Math.PI / 2; w.add(rim);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.16), mat('#222')); sp.rotation.x = k / 5 * Math.PI; sp.position.x = Math.sign(x) * 0.04; w.add(sp); }
    wheels.push(w);
  }
  const flames = [], pipes = [];
  for (const x of [-0.14, 0.14]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: '#BBBBBB', metalness: 1, roughness: 0.25, side: THREE.DoubleSide })); pipe.rotation.x = Math.PI / 2; pipe.position.set(x, 0.18, -0.97); car.add(pipe); pipes.push(pipe);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A1E', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(x, 0.18, -1.17); car.add(fl); flames.push(fl);
  }
  const api = {
    group: g, body, head, eyes, skinM, sweat, shades,
    /** trot phase, amount; look [x, y] */
    pose(phase = 0, amt = 0, look = [0, 0]) {
      legs.forEach((h, i) => { h.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 * amt; });
      body.position.y = 0.02 * Math.abs(Math.sin(phase)) * amt; head.rotation.set(-look[1] * 0.3, look[0] * 0.5, 0);
      eyes.forEach((e) => e.rotation.set(-look[1] * 0.3, look[0] * 0.4, 0)); tail.rotation.z = 0.3 * Math.sin(phase * 2);
    },
    /** coat: 0 clean pink · mud 0..1 · oil 0..1 (oil wins) */
    coat(mud = 0, oil = 0) {
      const m = skinM; m.color.copy(PINK).lerp(MUD, mud).lerp(OIL, oil); m.roughness = 0.42 + 0.35 * mud * (1 - oil) - 0.36 * oil; m.clearcoat = 0.45 + 0.55 * oil; m.metalness = 0.35 * oil;
      m.sheen = 0.5 * (1 - Math.max(mud, oil)); snoutM.color.set('#F48BA3').lerp(MUD, mud * 0.8).lerp(new THREE.Color('#2A2630'), oil);
      const k = Math.max(mud, oil); dripM.color.copy(MUD).lerp(OIL, oil); dripM.roughness = 0.7 - 0.62 * oil; dripM.clearcoat = 0.3 + 0.7 * oil;
      drips.forEach((d, i) => d.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.6 - (i % 4) * 0.15))));
    },
    /** roll on its back/side: angle around the long axis */
    roll(a) { body.rotation.z = a; body.position.y = Math.abs(Math.sin(a)) * 0.12; },
    showShades(k) { shades.visible = k > 0.01; shades.scale.setScalar(Math.max(0.001, k)); shades.position.y = 0.075 + 0.25 * (1 - k); },
    showSweat(k, pop = 0) { sweat.visible = k > 0.01 && pop < 1; sweat.scale.set(k * (1 + pop * 0.6), k * 1.4 * (1 - pop * 0.6), k); },
    /** car 0..1 (body morphs, wheels pop, legs tuck), flame flicker, wheel spin */
    setCar(k, t = 0, spin = 0) {
      const pop = (i) => Math.max(0, Math.min(1, k * 5 - i * 0.6));
      wheels.forEach((w, i) => { const s = pop(i); w.scale.setScalar(Math.max(0.001, s < 1 ? s * (1 + 0.3 * Math.sin(s * Math.PI)) : 1)); w.rotation.x = spin; });
      pipes.forEach((q) => q.scale.setScalar(Math.max(0.001, pop(4))));
      flames.forEach((f, i) => { const on = pop(4.5); f.visible = on > 0; f.scale.set(1, (0.6 + 0.5 * Math.abs(Math.sin(t * 40 + i))) * on, 1); });
      legs.forEach((h) => h.scale.setScalar(Math.max(0.001, 1 - Math.min(1, k * 2.5))));
      const m = Math.max(0, Math.min(1, (k - 0.08) / 0.45)), mm = m * m * (3 - 2 * m);
      hyper.scale.setScalar(Math.max(0.001, mm)); torso.visible = tail.visible = mm < 0.98; torso.scale.setScalar(1 - 0.45 * mm);
      head.position.set(0, 0.55 - 0.2 * mm, 0.42 + 0.5 * mm); head.scale.setScalar(1 - 0.35 * mm);
      body.position.y = 0.05 * Math.min(1, k * 3);
    },
  };
  api.pose(0, 0); api.coat(0, 0); api.showShades(0); api.showSweat(0); api.setCar(0); return api;
}
