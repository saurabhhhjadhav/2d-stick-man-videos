# what__the_fact original cast (v1, 26 Dec 2026)

Our own characters, designed from scratch for the channel (not based on any other creator's characters).
Code: `engine3d/toadyota/src/core/cast.js` · sheet: `docs/cast/cast-sheet.jpg` · stills page: `?mod=caststills`.

| Character | Look | Role in videos |
|---|---|---|
| **BLIP** `makeBlip()` | teal felt gumdrop, big indigo eyes, blush, orange sneakers, curly antenna with a glowing fact-bulb | channel mascot / host: opens videos ("Did you know…?"), the bulb lights up on every fact |
| **DR. ZAP** `makeDrZap()` | lanky inventor, wild white hair, brass goggles, cotton lab coat, teal shirt, red tie, glowing green test tube | explains the science, x-ray / lab scenes |
| **GULP** `makeGulp()` | round purple rubber blob, huge mouth, two buck teeth, gold horns, stubby feet | the swallower in "if X swallows Y" formats |
| **PEBBO** `makePebbo()` | tiny blue stone pebble, giant screaming mouth, sweat drops, yellow feet | the face of the screamed chants / reactions |

API: every builder returns `{ group, body, eyes, expr(angry, lid, surprise) }`; BLIP `pose(wave, bulb, t)`, DR. ZAP `pose(raise, t)`.
Look rules: matte materials (felt / cotton / rubber / stone / skin) via `surface()`; NO sculpted bumps (they read as pimples); eyes stay glossy.

## Render features (engine3d/toadyota)
- `src/core/surface.js` → `surface(mat, { kind, scale, bump, rough, grain, sss, sssK })`: procedural texture + normal (bump) + roughness variation + fake subsurface scattering, all per pixel from object-space position.
- `bakeAO(F, colourFn)`: SDF ambient occlusion baked into vertex colours.
- `engine.js`: ACES tone mapping, PCF soft shadows, environment reflections, bloom, DOF, GTAO pass (`look.ao`, 0.6–0.8; radius 0.07).
- `main.js`: motion blur `?mb=3` (3 sub-frames over a 180° shutter, ~3× render time; use for chase scenes / final renders).
