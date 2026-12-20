// Turns an episode's lines[].scenes into timed shots using the scene library.
// A scene starts at its "from" word (default: its line start). Events inside a scene use "at" words of the same line.
// A scene with "spend": <rupees> takes that money off the counter at its "at" word (or 60% into the scene).
import { L, Wd, T } from './core/timing.js';
import { SCENES } from './scenes.js';

export function buildShots(script, cover = false) {
  const S = [], CUES = [], EVENTS = [];
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  if (cover) {
    const sc = script.cover || { type: 'cover' };
    const c = SCENES[sc.type || 'cover'](sc, { at: () => null, line: 0, st: 0, script }); c.id = 'cover'; c.at = 0;
    return { shots: [c], cues: [], money: null };
  }
  script.lines.forEach((ln, i) => {
    const scenes = ln.scenes && ln.scenes.length ? ln.scenes : [{ type: 'talk' }];
    scenes.forEach((sc, k) => {
      const make = SCENES[sc.type];
      if (!make) throw new Error(`line ${i}: unknown scene type "${sc.type}"`);
      let st = sc.from ? Wd(sc.from, i) - 0.08 : i === 0 && k === 0 ? 0 : L(i) - 0.08;
      if (S.length && st <= S[S.length - 1].at + 0.3) st = S[S.length - 1].at + 0.3;   // never stack cuts
      const at = (w, dflt = null) => (w == null ? dflt : Wd(String(w), i) - st);
      const shot = make(sc, { at, line: i, st, script });
      shot.id = `L${i}${String.fromCharCode(97 + k)}:${sc.type}`;
      shot.at = st;
      S.push(shot);
      if (!(i === 0 && k === 0)) cue(st, 'whoosh');
      (shot.cues || []).forEach(([dt, type, o]) => cue(st + dt, type, { ...(o || {}), scene: sc.type }));
      if (sc.spend) {
        const lineEnd = T.lines[i].end;
        const ts = sc.at ? st + at(sc.at) : st + 0.6 * Math.max(0.5, lineEnd - st);
        EVENTS.push({ t: ts, amount: Number(sc.spend) });
        cue(ts, 'ching'); cue(ts + 0.02, 'thud', { gain: 0.6 });
      }
    });
  });
  // Pace: a shot longer than MAX s gets jump cuts (same scene, new framing) so the picture changes every ~2-3 s.
  const MAX = script.maxShot || 3.2, out = [];
  S.forEach((sh, j) => {
    const end = j < S.length - 1 ? S[j + 1].at : T.dur, len = end - sh.at;
    out.push(sh);
    const n = Math.floor(len / MAX);
    for (let k = 1; k <= n && len - k * (len / (n + 1)) > 0.9; k++) {
      const off = k * (len / (n + 1)), [cx, cy] = sh.cam || [540, 900];
      const cam = k % 2 ? [cx + (k % 4 === 1 ? 50 : -50), cy - 40] : [cx, cy + 40];
      out.push({ ...sh, id: sh.id + `+${k}`, at: sh.at + off, cam, zoom: (sh.zoom ?? 0.05) + 0.05, cues: [], note: (sh.note || '') + ' (jump cut)',
        draw: (ctx, lt, d, t) => sh.draw(ctx, lt + off, d + off, t) });
    }
  });
  return { shots: out, cues: CUES, money: script.balance != null ? { start: Number(script.balance), events: EVENTS.sort((a, b) => a.t - b.t) } : null };
}
