// Boot: fonts → script + timing → captions → shots. draw(t) renders film time t (a pure function of t).
// window.OP is the API tools/capture.mjs drives: ready, bootError, duration(), draw(t), frame(t, q), cues(), shots(), captions().
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { buildShots } from './shots.js';
import { drawCounter } from './counter.js';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
window.CTX = ctx;
const OP = (window.OP = { ready: false });
const eo = (x) => 1 - Math.pow(1 - x, 3), eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// film grain tiles (made once)
const grains = [];
for (let k = 0; k < 4; k++) { const g = document.createElement('canvas'); g.width = g.height = 256; const gc = g.getContext('2d'); const id = gc.createImageData(256, 256); const R = rng(k + 11); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - 0.5) * 120; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } gc.putImageData(id, 0, 0); grains.push(g); }

function draw(t) {
  t = cl(t, 0, T.dur - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  // camera: punch-in on the cut + slow push across the shot + gentle handheld drift
  const punch = 1 + 0.1 * (1 - eo(cl(lt / 0.3)));
  const drift = 1 + (sh.zoom ?? 0.05) * eio(cl(lt / d));
  const [cx, cy] = sh.cam || [540, 900];
  const sx = Math.sin(t * 1.3) * 3 + Math.sin(t * 2.9) * 2, sy = Math.cos(t * 1.1) * 3;
  ctx.save(); ctx.translate(cx + sx, cy + sy); ctx.scale(punch * drift, punch * drift); ctx.translate(-cx, -cy);
  sh.draw(ctx, lt, d, t);
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // grade: vignette + grain
  const g = ctx.createRadialGradient(540, 900, 480, 540, 960, 1280); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,4,18,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.06; ctx.fillStyle = ctx.createPattern(grains[Math.floor(t * 30) % 4], 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
  // white flash on cuts
  if (i > 0 && lt < 0.1) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.35 * (1 - lt / 0.1); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (!OP.cover) { drawCounter(ctx, t, OP.money); drawCaption(ctx, t); }
  const fade = Math.min(cl(t / 0.25), cl((T.dur - t) / 0.35));
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

(async () => {
  try {
    await document.fonts.load('700 100px Poppins');
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    OP.cover = location.search.includes('cover=1');
    buildCaptions(script);
    const { shots, cues, money } = buildShots(script, OP.cover);
    shots.sort((a, b) => a.at - b.at);
    OP._shots = shots; OP.script = script; OP.money = money;
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null;
        const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const tt = t0 == null ? 0 : (now - t0) / 1000; draw(tt); if (t0 != null && tt > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String((e && e.stack) || e); console.error(e); }
})();
