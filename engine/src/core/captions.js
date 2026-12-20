// Captions: 1-3 words, Poppins Bold, white with a thick ink outline, ONE yellow word, lower third (y ~1345).
// Each line has "caps": "*10,000 करोड़ | सिर्फ *30 दिन"  ("|" = next caption, "*" = the yellow word).
// Captions may show digits while the voice reads words: a chunk is placed on its first word if it is spoken,
// otherwise by its position in the line.
import { T, lineWords, norm } from './timing.js';

const CAP = { y: 1345, size: 92, maxW: 920 };
let caps = [];

export function buildCaptions(script) {
  caps = [];
  script.lines.forEach((ln, i) => {
    const chunks = (ln.caps || ln.tts).split('|').map((s) => s.trim()).filter(Boolean);
    const ws = lineWords(i); if (!ws.length) return;
    const counts = chunks.map((c) => c.split(/\s+/).length), N = counts.reduce((a, b) => a + b, 0);
    let acc = 0, from = 0;
    chunks.forEach((c, j) => {
      const first = norm(c.split(/\s+/)[0].replace('*', ''));
      let idx = j === 0 ? 0 : ws.findIndex((w, k) => k > from && first && (norm(w.w) === first || (first.length > 2 && norm(w.w).startsWith(first))));
      if (idx < 0) idx = Math.max(from + (j ? 1 : 0), Math.min(ws.length - 1, Math.round(acc * ws.length / N)));
      idx = Math.min(idx, ws.length - 1);
      acc += counts[j]; from = idx;
      caps.push({ line: i, s: ws[idx].s - 0.05, words: c.split(/\s+/).map((w) => ({ txt: w.replace('*', ''), hi: w.startsWith('*') })) });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.35 : next.s) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

export function drawCaption(ctx, t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const lt = t - c.s, size = CAP.size, sp = size * 0.28;
  ctx.font = `700 ${size}px Poppins`;
  c.words.forEach((w) => (w.w = ctx.measureText(w.txt).width));
  const width = (ws) => ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  let rows = [c.words];
  if (width(c.words) > CAP.maxW && c.words.length > 1) {
    let best = null;
    for (let i = 1; i < c.words.length; i++) { const a = c.words.slice(0, i), b = c.words.slice(i), m = Math.max(width(a), width(b)); if (!best || m < best.m) best = { m, l: [a, b] }; }
    rows = best.l;
  }
  const fit = Math.min(1, CAP.maxW / Math.max(...rows.map(width)));
  const sc = (lt < 0.16 ? 0.7 + 0.3 * backOut(Math.min(1, lt / 0.16)) : 1) * fit;
  ctx.save(); ctx.translate(540, CAP.y); ctx.scale(sc, sc);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const y0 = -(rows.length - 1) * size * 1.15 / 2;
  rows.forEach((row, ri) => {
    let x = -width(row) / 2; const y = y0 + ri * size * 1.15;
    for (const w of row) {
      ctx.lineWidth = 17; ctx.strokeStyle = '#111'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
      ctx.strokeText(w.txt, x, y); ctx.shadowColor = 'transparent';
      ctx.fillStyle = w.hi ? '#ffd43b' : '#ffffff'; ctx.fillText(w.txt, x, y); x += w.w + sp;
    }
  });
  ctx.restore();
}
