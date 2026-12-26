// Character sheet stills for the what__the_fact cast (?mod=caststills): one hero frame each + the group.
import * as THREE from 'three';
import { camera } from './core/engine.js';
import * as K from './core/bug.js';
import * as D from './core/duck.js';
import * as X from './core/detail.js';
import * as CA from './core/cast.js';
import { pill } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function buildShots(E) {
  const S = [], cam = camera(30); cam.near = 0.05; cam.far = 1600; cam.updateProjectionMatrix(); let BL = () => {};
  const LOOK = { aperture: 0.0004, maxblur: 0.004, bloom: 0.05, bloomThreshold: 0.95, vignette: 0.45, warm: 0.02, grain: 0.008, exposure: 0.9, sat: 1.12, con: 1.1, lift: -0.015, ao: 0.7 };
  const shoot = (scene, pos, look, fov = 30, x = {}) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.copy(pos); cam.lookAt(look); E.render(scene, cam, { ...LOOK, focus: pos.distanceTo(look), ...x }); BL(); };
  const add = (id, draw) => S.push({ id, at: S.length, draw });
  const STU = K.studio(E); const top = STU.TOP;
  const blip = CA.makeBlip(), zap = CA.makeDrZap(), gulp = CA.makeGulp(), peb = CA.makePebbo(), all = [blip, zap, gulp, peb];
  all.forEach((c) => STU.scene.add(c.group));
  const solo = (c, s, ry) => { all.forEach((o) => (o.group.visible = o === c)); c.group.position.set(0, top, 0); c.group.scale.setScalar(s); c.group.rotation.set(0, ry, 0); };
  const card = (name, role, col) => { pill(name, 540, 250, 1.25, col); pill(role, 540, 1600, 0.8, '#FFFFFF'); };
  add('BLIP', () => { solo(blip, 1.35, -0.25); blip.pose(1, 1, 0.3); blip.expr(0, 0.1, 0.6); shoot(STU.scene, V3(0, 1.75, 6.0), V3(0, top + 0.85, 0)); card('BLIP', 'the fact finder 💡', '#2EC4B6'); });
  add('ZAP', () => { solo(zap, 1.05, 0.3); zap.pose(0.75, 0.5); zap.expr(0.1, 0.0, 0.9); shoot(STU.scene, V3(0, 1.95, 6.8), V3(0, top + 0.9, 0)); card('DR. ZAP', 'the crazy inventor ⚡', '#FFD43B'); });
  add('GULP', () => { solo(gulp, 1.6, -0.3); gulp.expr(0.35, 0.1, 0.4); shoot(STU.scene, V3(0, 1.7, 6.0), V3(0, top + 0.7, 0)); card('GULP', 'swallows anything 😋', '#B07CFF'); });
  add('PEBBO', () => { solo(peb, 3.4, 0.2); peb.expr(0.0, 0.0, 1); peb.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 0.4)); shoot(STU.scene, V3(0, 1.6, 5.4), V3(0, top + 0.6, 0)); card('PEBBO', 'screams at everything 😱', '#7FA8D9'); });
  // group: all four in the sunny pond world
  const PT = X.pond(E, D.gradTex); const g2 = [CA.makeBlip(), CA.makeDrZap(), CA.makeGulp(), CA.makePebbo()];
  [[-0.75, 1.1, 1.0, 0.35], [0.05, 0.3, 0.95, 0.05], [0.9, 0.9, 1.05, -0.4], [-0.15, 1.75, 1.6, 0.1]].forEach(([x, z, s, ry], i) => { const c = g2[i]; PT.scene.add(c.group); c.group.position.set(x, 0, z); c.group.scale.setScalar(s); c.group.rotation.y = ry; });
  add('GROUP', () => { g2[0].pose(1, 1, 0.5); g2[0].expr(0, 0.1, 0.6); g2[1].pose(0.8, 0.7); g2[1].expr(0, 0, 0.8); g2[2].expr(0.3, 0.1, 0.5); g2[3].expr(0, 0, 1);
    shoot(PT.scene, V3(0.1, 1.6, 7.6), V3(0.05, 0.85, 0.9), 34); pill('what__the_fact', 540, 260, 1.2, '#FFD43B'); });
  return { shots: S.map((s) => ({ id: s.id, at: s.at, draw: (lt, d, t, blit) => { BL = blit; s.draw(); } })), cues: [] };
}
