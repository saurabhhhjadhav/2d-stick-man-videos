// What-If scene library. Every scene is a pure function of time, driven by JSON params from the episode.
// make(params, { at, line, st, script }) → { cam, zoom, note, draw(ctx, lt, d, t), cues: [[dt, type, opts]] }
// `at(word)` = seconds from scene start to that spoken word in the same line (null when not given).
// Layout: counter at y 150-340, content y 360-1250, captions y 1250-1450 (keep faces out of it).
// Globals from core/lib.js + core/stick.js: rrect, fillStroke, circle, ellipse, line, text, drawStick, drawCloud, sparkle, sweat, burst, rng, backOut, easeOut, TAU, INK …
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const pop = (lt, a, d = 0.3) => (a == null ? 1 : lt > a ? backOut(cl((lt - a) / d)) : 0);
const on = (lt, a) => a == null || lt >= a;
const HERO = { cols: ['#f2b52a', '#f2b52a'], hat: 'none', belt: false };
const blink = (t) => ((t % 3.3) < 0.1 ? 1 : 0);

// ---------------------------------------------------------------- drawing helpers
const lg = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; };
const fillG = (c, x, y, w, h, g) => { c.fillStyle = g; c.fillRect(x, y, w, h); };
function glow(c, x, y, r, col, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
function addGlow(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, col, a); c.restore(); }
function stars(c, n, y1, seed, t = 0) { const R = rng(seed); for (let i = 0; i < n; i++) { const x = R() * 1080, y = R() * y1, r = R() * 2.4 + 0.5, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); circle(c, x, y, r); c.fillStyle = `rgba(255,255,255,${(0.3 + R() * 0.7) * tw})`; c.fill(); } }
function skyline(c, y, h, col, win, seed, wmin = 60, wmax = 150, lit = 0.35) {
  const R = rng(seed); let x = -20;
  while (x < 1100) { const w = wmin + R() * (wmax - wmin), hh = h * (0.4 + R() * 0.6); c.fillStyle = col; c.fillRect(x, y - hh, w, hh + 600);
    if (R() > 0.7) c.fillRect(x + w * 0.4, y - hh - 30, 6, 30);
    if (win) for (let wy = y - hh + 14; wy < y - 10; wy += 22) for (let wx = x + 8; wx < x + w - 12; wx += 18) if (R() < lit) { c.fillStyle = win; c.fillRect(wx, wy, 8, 11); }
    x += w + 4; }
}
function rays(c, cx, cy, col, n, rot) { c.save(); c.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU + rot; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 2600, a, a + TAU / n / 2); c.closePath(); c.fill(); } c.restore(); }
function chip(c, x, y, label, fill = '#fff', fg = INK, size = 46, sc = 1, rot = 0) { if (sc <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); c.font = `700 ${size}px Poppins`; const w = c.measureText(label).width + size * 1.1; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 14; c.shadowOffsetY = 6; rrect(c, -w / 2, -size * 0.85, w, size * 1.7, size * 0.5); fillStroke(c, fill, 6); c.shadowColor = 'transparent'; text(c, label, 0, 2, size, fg); c.restore(); }
function dayChip(c, day, lt) { if (day == null) return; c.save(); c.translate(190, 470); c.rotate(-0.06); const k = pop(lt, 0.05); c.scale(k, k); rrect(c, -110, -100, 220, 200, 18); fillStroke(c, '#fff', 6); rrect(c, -110, -100, 220, 64, [18, 18, 0, 0]); fillStroke(c, '#e0392f', 6); text(c, 'DAY', 0, -67, 34, '#fff'); text(c, String(day), 0, 30, 96, INK); c.restore(); }
function stamp(c, x, y, label, k, rot = -0.2, col = '#e0392f') { if (k <= 0) return; const sc = 2.4 - 1.4 * easeOut(Math.min(1, k * 1.6)); c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = Math.min(1, k * 3); rrect(c, -180, -66, 360, 132, 16); c.lineWidth = 13; c.strokeStyle = col; c.stroke(); text(c, label, 0, 4, 84, col); c.restore(); }
function note(c, x, y, w, rot, a = 1) { const h = w * 0.46; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); rrect(c, -w / 2, -h / 2, w, h, w * 0.05); fillStroke(c, '#c9e3b4', w * 0.035); rrect(c, -w / 2 + w * 0.06, -h / 2 + h * 0.12, w * 0.88, h * 0.76, w * 0.03); c.lineWidth = w * 0.012; c.strokeStyle = 'rgba(60,90,50,.5)'; c.stroke(); circle(c, w * 0.18, 0, h * 0.26); fillStroke(c, 'rgba(255,255,255,.6)', w * 0.02); text(c, '500', -w * 0.2, 0, h * 0.3, '#3d5a33'); c.restore(); }
function bag(c, x, y, w, h, col, logo) { const p = () => { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w * 0.44, y - h); c.lineTo(x + w * 0.44, y - h); c.lineTo(x + w / 2, y); c.closePath(); }; c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 14; c.shadowOffsetY = 8; p(); c.fillStyle = col; c.fill(); c.restore(); p(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(x, y - h, w * 0.2, Math.PI, 0); c.stroke(); c.save(); p(); c.clip(); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w * 0.1, y - h, w, h); c.restore(); if (logo) text(c, logo, x, y - h * 0.5, w * 0.2, 'rgba(255,255,255,.85)'); }
function box(c, x, y, w, h, col) { rrect(c, x - w / 2, y - h, w, h, 6); fillStroke(c, col, 5); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x + w * 0.15, y - h + 3, w * 0.35 - 3, h - 6); rrect(c, x - w / 2 - 6, y - h - 4, w + 12, 26, 6); fillStroke(c, col, 5); }
function palm(c, x, y, s, sway = 0) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30 * s, y - 200 * s, x + 10 * s, y - 380 * s); c.lineWidth = 18 * s; c.strokeStyle = '#8a6a48'; c.stroke(); for (let i = 0; i < 7; i++) { c.save(); c.translate(x + 10 * s, y - 380 * s); c.rotate(-Math.PI / 2 + (i - 3) * 0.5 + Math.PI / 2 + sway); ellipse(c, 0, -90 * s, 22 * s, 95 * s); fillStroke(c, i % 2 ? '#3f9a4a' : '#4fb35a', 4 * s); c.restore(); } }
function tiny(c, x, y, s, col, armUp, t = 0) { const b = armUp ? Math.abs(Math.sin(t * 8 + x)) * 6 * s : 0; y -= b; line(c, x - 8 * s, y, x, y - 30 * s, 5 * s); line(c, x + 8 * s, y, x, y - 30 * s, 5 * s); rrect(c, x - 11 * s, y - 62 * s, 22 * s, 36 * s, 9 * s); fillStroke(c, col, 3 * s); if (armUp) { line(c, x - 10 * s, y - 55 * s, x - 22 * s, y - 80 * s, 4 * s); line(c, x + 10 * s, y - 55 * s, x + 22 * s, y - 80 * s, 4 * s); } circle(c, x, y - 75 * s, 14 * s); fillStroke(c, '#f6f2ea', 3 * s); circle(c, x - 4 * s, y - 76 * s, 2.5 * s); circle(c, x + 4 * s, y - 76 * s, 2.5 * s); c.fillStyle = INK; c.fill(); }
function confetti(c, t, n = 70, seed = 9) { const R = rng(seed), cols = ['#e0392f', '#2f63c9', '#f2b52a', '#3fa35b', '#ff6f91', '#7a4bc4']; for (let i = 0; i < n; i++) { const x0 = R() * 1080, sp = 260 + R() * 380, y = ((R() * 1600 + t * sp) % 1700) - 100; c.save(); c.translate(x0 + Math.sin(t * 3 + i) * 40, y); c.rotate(t * 5 + i); c.fillStyle = cols[i % 6]; c.fillRect(-11, -5, 22, 10); c.restore(); } }
function shades(c, x, y, s) { const hy = y - 0.765 * s, ex = 0.072 * s; for (const sd of [-1, 1]) { rrect(c, x + sd * ex - 0.055 * s, hy - 0.045 * s, 0.11 * s, 0.07 * s, 0.025 * s); fillStroke(c, '#1a1620', 0.012 * s); } line(c, x - ex + 0.055 * s, hy - 0.02 * s, x + ex - 0.055 * s, hy - 0.02 * s, 0.014 * s); }
function coin(c, x, y, r, t) { const sx = Math.cos(t * 6); c.save(); c.translate(x, y); c.scale(Math.max(0.08, Math.abs(sx)), 1); circle(c, 0, 0, r); fillStroke(c, sx > 0 ? '#f2c230' : '#d9a620', r * 0.08); circle(c, 0, 0, r * 0.78); fillStroke(c, null, r * 0.04); if (sx > 0) text(c, '₹1', 0, 4, r * 0.7, '#7a5a10'); c.restore(); }
function hero(c, x, y, s, o, t) { const f = { ...(o.face || {}) }; if (blink(t) && !f.eyes) f.blink = 1; if (o.invisible) { c.save(); c.globalAlpha = 0.16 + 0.06 * Math.sin(t * 5); drawStick(c, { ...HERO, ...o, x, y, s, face: f, t, shadow: false }); c.restore(); for (let i = 0; i < 4; i++) sparkle(c, x + Math.sin(t * 2 + i * 1.7) * s * 0.2, y - s * (0.3 + i * 0.18), 14 + 6 * Math.sin(t * 6 + i), 0.6); return; } drawStick(c, { ...HERO, ...o, x, y, s, face: f, t }); if (o.shades) shades(c, x, y, s); }
function grade(c, col, a) { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, 1080, 1920); c.restore(); }
function floor(c, y, top, bot) { fillG(c, 0, y, 1080, 1920 - y, lg(c, y, 1920, [[0, top], [1, bot]])); for (let i = 0; i < 10; i++) line(c, i * 140 - 160, 1920, 160 + i * 100, y, 3, 'rgba(0,0,0,.18)'); }

// ---------------------------------------------------------------- backgrounds
function nightRoom(c, t) {
  fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#2a2446'], [1, '#17132a']]));
  c.save(); rrect(c, 600, 380, 400, 520, 10); c.clip(); fillG(c, 600, 380, 400, 520, lg(c, 380, 900, [[0, '#0e1a3a'], [1, '#3a2a5a']])); stars(c, 50, 700, 3, t);
  circle(c, 920, 450, 34); c.fillStyle = '#fff6d8'; c.fill(); glow(c, 920, 450, 120, 'rgba(255,240,200,A)', 0.35);
  skyline(c, 900, 300, '#1c1738', '#ffd27a', 11, 50, 110, 0.4); skyline(c, 920, 180, '#120f26', '#ffb85a', 21, 60, 130, 0.25); c.restore();
  rrect(c, 600, 380, 400, 520, 10); c.lineWidth = 14; c.strokeStyle = '#5a4a6a'; c.stroke(); line(c, 800, 380, 800, 900, 10, '#5a4a6a'); line(c, 600, 640, 1000, 640, 10, '#5a4a6a');
  for (const [x, d] of [[575, 1], [1025, -1]]) { c.beginPath(); c.moveTo(x - 40 * d, 360); c.quadraticCurveTo(x + 30 * d, 650, x - 10 * d, 940); c.lineTo(x - 60 * d, 940); c.quadraticCurveTo(x - 20 * d, 650, x - 70 * d, 360); c.closePath(); fillStroke(c, '#8a3a5a', 5); }
  line(c, 300, 0, 300, 120, 8); ellipse(c, 300, 130, 40, 16); fillStroke(c, '#9a8aa8', 5); for (const a of [0, 2.1, 4.2]) { c.save(); c.translate(300, 130); c.rotate(a + t * 4); ellipse(c, 120, 0, 110, 18); fillStroke(c, '#7a6a88', 4); c.restore(); }
  const R = rng(4); c.beginPath(); c.moveTo(20, 360); c.quadraticCurveTo(290, 450, 560, 340); c.lineWidth = 3; c.strokeStyle = '#2a2230'; c.stroke();
  for (let i = 1; i < 12; i++) { const k = i / 12, x = (1 - k) ** 2 * 20 + 2 * (1 - k) * k * 290 + k * k * 560, y = (1 - k) ** 2 * 360 + 2 * (1 - k) * k * 450 + k * k * 340 + 8; const col = ['rgba(255,210,120,A)', 'rgba(255,150,170,A)', 'rgba(150,220,255,A)'][Math.floor(R() * 3)]; addGlow(c, x, y, 34, col, 0.4 + 0.2 * Math.sin(t * 4 + i)); circle(c, x, y, 7); c.fillStyle = col.replace('A', 1); c.fill(); }
  rrect(c, 60, 800, 420, 22, 6); fillStroke(c, '#8a5a3a', 5); for (let i = 0; i < 6; i++) { rrect(c, 80 + i * 34, 720, 28, 80, 4); fillStroke(c, ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a', '#7a4bc4', '#ff6f91'][i], 4); } rrect(c, 345, 720, 70, 62, 10); fillStroke(c, '#c9ced6', 5); ellipse(c, 380, 718, 40, 12); fillStroke(c, '#b8bcc4', 4);
  floor(c, 1080, '#3a2a3a', '#22182a');
  rrect(c, 80, 960, 920, 180, 20); fillStroke(c, '#5a3a6a', 6); rrect(c, 100, 900, 880, 120, 26); fillStroke(c, '#e6d8f0', 6);
  c.save(); rrect(c, 100, 900, 880, 120, 26); c.clip(); for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? 'rgba(224,57,47,.35)' : 'rgba(47,99,201,.3)'; c.fillRect(100 + i * 46, 900, 22, 120); } c.restore();
}
function cityDay(c, t, top = '#2a7ad8', bot = '#bfe6ff') { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1200, [[0, top], [1, bot]])); drawCloud(c, 160 + Math.sin(t * 0.2) * 20, 420, 100, 2); drawCloud(c, 900 - t * 6, 380, 80, 5); }
function sunset(c, t, sunX = 760, sunY = 1040) {
  fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1300, [[0, '#2a4aa0'], [0.45, '#f08a5a'], [0.8, '#ffd27a'], [1, '#ffe6a8']]));
  rays(c, sunX, sunY, 'rgba(255,240,200,.12)', 22, t * 0.05); addGlow(c, sunX, sunY, 520, 'rgba(255,220,140,A)', 0.7); circle(c, sunX, sunY, 90); c.fillStyle = '#fff6d0'; c.fill();
}
function sea(c, y, t, top = '#2a8ad8', bot = '#0a4a8a') { fillG(c, 0, y, 1080, 1920 - y, lg(c, y, 1920, [[0, top], [1, bot]])); for (let i = 0; i < 14; i++) { const yy = y + 30 + i * 60, off = (t * 40 + i * 70) % 200; for (let x = -200 + off; x < 1100; x += 200) line(c, x, yy, x + 70, yy, 4, 'rgba(255,255,255,.35)'); } }

// ---------------------------------------------------------------- items you can buy (drawn around (x, groundY))
const ITEMS = {
  cars(c, t, k) { cityDay(c, t, '#3a6ad8', '#ffd6a8'); skyline(c, 1000, 320, '#8a9ac8', '#ffe9a8', 3, 60, 140, 0.2); floor(c, 1000, '#d9dde6', '#9aa0aa'); for (let i = 0; i < 6; i++) line(c, i * 200 + 40, 1180, i * 200 + 140, 1180, 8, '#fff'); const cols = ['#e0392f', '#f2b52a', '#2f63c9', '#1e1a20', '#3fa35b'];
    cols.forEach((col, i) => { const x = 140 + i * 200, y = 1110 - (i % 2) * 20, s = 1, sc = pop(k, i * 0.12); if (sc <= 0) return; c.save(); c.translate(x, y); c.scale(sc, sc);
      c.beginPath(); c.moveTo(-95, 0); c.lineTo(-95, -30); c.quadraticCurveTo(-60, -40, -30, -70); c.lineTo(35, -70); c.quadraticCurveTo(70, -45, 95, -38); c.lineTo(95, 0); c.closePath(); fillStroke(c, col, 5);
      c.beginPath(); c.moveTo(-22, -64); c.lineTo(30, -64); c.quadraticCurveTo(52, -48, 58, -40); c.lineTo(-40, -40); c.closePath(); fillStroke(c, '#9fd8f5', 4);
      for (const wx of [-55, 58]) { circle(c, wx, 0, 24); fillStroke(c, '#222', 5); circle(c, wx, 0, 10); c.fillStyle = '#ccc'; c.fill(); }
      addGlow(c, 92, -24, 50, 'rgba(255,240,180,A)', 0.6); c.restore(); }); },
  penthouse(c, t, k) { sunset(c, t, 860, 1020); sea(c, 1060, t, '#f08a5a', '#2a4a8a'); rrect(c, 380, 330, 320, 760, 8); fillStroke(c, '#d9dde6', 7);
    for (let r = 0; r < 12; r++) for (let q = 0; q < 4; q++) { rrect(c, 405 + q * 74, 470 + r * 50, 56, 34, 4); fillStroke(c, r === 0 ? '#ffe9a8' : '#9fc8e8', 3); }
    rrect(c, 360, 330, 360, 120, 10); fillStroke(c, '#f2c230', 7); for (let q = 0; q < 5; q++) { rrect(c, 380 + q * 66, 352, 52, 76, 6); fillStroke(c, '#fff2b0', 3); }
    addGlow(c, 540, 390, 300, 'rgba(255,220,120,A)', 0.5 * k); palm(c, 300, 1090, 0.9, Math.sin(t) * 0.05); palm(c, 800, 1090, 0.8, Math.sin(t + 1) * 0.05); },
  jet(c, t, k) { sunset(c, t, 300, 960); skyline(c, 1000, 200, '#6a4a7a', null, 9, 80, 160); fillG(c, 0, 1000, 1080, 920, lg(c, 1000, 1920, [[0, '#6a6870'], [1, '#3a3842']])); for (let i = 0; i < 6; i++) rrect(c, 60 + i * 180, 1150, 110, 14, 4), (c.fillStyle = '#f2f2f2'), c.fill();
    const x = 540 + (1 - easeOut(cl(k))) * 600, y = 900; c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-330, 0); c.quadraticCurveTo(-330, -60, -250, -70); c.lineTo(250, -70); c.quadraticCurveTo(360, -60, 380, 0); c.quadraticCurveTo(360, 40, 250, 40); c.lineTo(-250, 40); c.quadraticCurveTo(-330, 40, -330, 0); fillStroke(c, '#f6f6f8', 7);
    c.beginPath(); c.moveTo(-280, -60); c.lineTo(-340, -200); c.lineTo(-260, -200); c.lineTo(-200, -64); c.closePath(); fillStroke(c, '#f2b52a', 6);
    c.beginPath(); c.moveTo(-40, 20); c.lineTo(-160, 150); c.lineTo(-60, 150); c.lineTo(90, 30); c.closePath(); fillStroke(c, '#dfe3ea', 6);
    for (let i = 0; i < 9; i++) { rrect(c, -170 + i * 44, -40, 26, 30, 10); fillStroke(c, '#2a3a5a', 3); } c.beginPath(); c.moveTo(300, -50); c.quadraticCurveTo(350, -40, 360, -10); c.lineTo(300, -10); c.closePath(); fillStroke(c, '#2a3a5a', 4);
    line(c, -240, -6, 260, -6, 8, '#f2b52a'); rrect(c, -220, -110, 140, 50, 22); fillStroke(c, '#c9ced6', 5);
    for (const wx of [-150, 200]) { line(c, wx, 40, wx, 90, 8); circle(c, wx, 96, 16); fillStroke(c, '#222', 4); } c.restore(); },
  yacht(c, t, k) { cityDay(c, t); sea(c, 1000, t); const x = 540, y = 1010 + Math.sin(t * 1.6) * 8; c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.2) * 0.01);
    c.beginPath(); c.moveTo(-420, -60); c.lineTo(440, -60); c.lineTo(360, 40); c.lineTo(-360, 40); c.closePath(); fillStroke(c, '#f6f6f8', 7); line(c, -380, -14, 410, -14, 10, '#2f63c9');
    rrect(c, -330, -170, 600, 110, 20); fillStroke(c, '#f6f6f8', 6); for (let i = 0; i < 8; i++) { rrect(c, -300 + i * 70, -140, 50, 40, 8); fillStroke(c, '#2a3a5a', 3); }
    rrect(c, -230, -270, 400, 100, 20); fillStroke(c, '#f6f6f8', 6); for (let i = 0; i < 5; i++) { rrect(c, -200 + i * 72, -245, 54, 40, 8); fillStroke(c, '#2a3a5a', 3); }
    rrect(c, -120, -350, 200, 80, 18); fillStroke(c, '#f6f6f8', 6); line(c, -20, -350, -20, -430, 6); c.beginPath(); c.moveTo(-20, -430); c.lineTo(40, -410); c.lineTo(-20, -392); c.closePath(); fillStroke(c, '#e0392f', 4); c.restore();
    for (let i = 0; i < 3; i++) line(c, 100 + i * 70, 1060 + i * 12, 300 + i * 90, 1065 + i * 12, 5, 'rgba(255,255,255,.6)'); },
  island(c, t, k) { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#2ac8d8'], [1, '#0a6ab8']])); for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(540, 760, 380 + i * 40 + (t * 20) % 40, 300 + i * 32 + (t * 16) % 32, 0, 0, TAU); c.lineWidth = 3; c.strokeStyle = `rgba(255,255,255,${0.25 - i * 0.02})`; c.stroke(); }
    ellipse(c, 540, 760, 360, 280); fillStroke(c, '#ffe2a0', 7); ellipse(c, 540, 740, 300, 220); fillStroke(c, '#5ab85a', 6);
    for (const [x, y] of [[400, 640], [470, 860], [660, 620], [700, 820], [580, 700]]) { for (let j = 0; j < 6; j++) { c.save(); c.translate(x, y); c.rotate(j / 6 * TAU + t * 0.2); ellipse(c, 0, -40, 14, 42); fillStroke(c, '#2f8a3a', 3); c.restore(); } circle(c, x, y, 10); c.fillStyle = '#6a4a32'; c.fill(); }
    rrect(c, 500, 730, 120, 90, 8); fillStroke(c, '#fff', 5); rrect(c, 490, 720, 140, 26, 6); fillStroke(c, '#e0392f', 4); rrect(c, 760, 900, 30, 170, 4); fillStroke(c, '#a8673a', 4); },
  stadium(c, t, k) { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1300, [[0, '#0e1a3a'], [1, '#3a2a6a']])); stars(c, 40, 500, 8, t);
    for (const x of [140, 940]) { line(c, x, 1000, x, 430, 12, '#9aa0aa'); rrect(c, x - 70, 380, 140, 60, 8); fillStroke(c, '#dfe3ea', 5); addGlow(c, x, 410, 340, 'rgba(255,250,220,A)', 0.55); }
    ellipse(c, 540, 900, 520, 250); fillStroke(c, '#6a6a7a', 7); ellipse(c, 540, 900, 440, 200); fillStroke(c, '#e0392f', 5); const R = rng(2);
    for (let i = 0; i < 260; i++) { const a = R() * TAU, r = 0.84 + R() * 0.14; circle(c, 540 + Math.cos(a) * 480 * r, 900 + Math.sin(a) * 228 * r - Math.abs(Math.sin(t * 6 + i)) * 3, 5); c.fillStyle = ['#fff', '#f2b52a', '#2f63c9', '#3fa35b'][i % 4]; c.fill(); }
    ellipse(c, 540, 900, 340, 140); fillStroke(c, '#3fa35b', 5); ellipse(c, 540, 900, 60, 24); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); line(c, 540, 770, 540, 1030, 4, '#fff'); },
  hotels(c, t, k) { sunset(c, t, 540, 1000); const R = rng(5);
    for (let i = 0; i < 4; i++) { const x = 90 + i * 240, h = 520 + R() * 200, sc = pop(k, i * 0.18); if (sc <= 0) continue; c.save(); c.translate(x + 90, 1100); c.scale(1, sc); c.translate(-(x + 90), -1100);
      rrect(c, x, 1100 - h, 180, h, 8); fillStroke(c, ['#f6f1e8', '#e8d8c0', '#d9dde6', '#f6e7c8'][i], 6); for (let r = 0; r < Math.floor(h / 60) - 1; r++) for (let q = 0; q < 3; q++) { rrect(c, x + 18 + q * 54, 1100 - h + 70 + r * 60, 38, 34, 4); fillStroke(c, (r + q + i) % 3 ? '#ffe9a8' : '#9fc8e8', 3); }
      rrect(c, x - 6, 1100 - h - 40, 192, 50, 10); fillStroke(c, '#7a3a5a', 5); c.restore(); if (sc > 0.9) for (let st = 0; st < 5; st++) star5(c, x + 30 + st * 30, 1100 - h - 75, 13, 0, '#ffe14d'); } },
  mall(c, t, k) { cityDay(c, t); rrect(c, 90, 420, 900, 740, 20); fillStroke(c, '#eef3f8', 7);
    c.save(); rrect(c, 130, 600, 820, 540, 10); c.clip(); fillG(c, 130, 600, 820, 540, lg(c, 600, 1140, [[0, '#8fd0f5'], [1, '#3a8ac8']]));
    for (let f = 0; f < 4; f++) { line(c, 130, 730 + f * 130, 950, 730 + f * 130, 10, '#dfe8f0'); for (let p = 0; p < 9; p++) tiny(c, 170 + p * 92 + (f * 23) % 40, 722 + f * 130, 0.8, ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a', '#7a4bc4'][(p + f) % 5], (p + f) % 3 === 0, t); }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(130 + i * 200, 600); c.lineTo(220 + i * 200, 600); c.lineTo(80 + i * 200, 1140); c.lineTo(-10 + i * 200, 1140); c.fill(); } c.restore();
    rrect(c, 160, 450, 760, 120, 16); fillStroke(c, '#7a4bc4', 6); text(c, 'CITY MALL', 540, 512, 76, '#fff'); palm(c, 70, 1160, 1.1, Math.sin(t) * 0.04); palm(c, 1010, 1160, 1.0, Math.sin(t + 2) * 0.04); },
  jewellery(c, t, k) { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#3a1f4a'], [1, '#7a3f6a']]));
    for (let i = 0; i < 3; i++) { rrect(c, 60 + i * 330, 520, 300, 260, 16); fillStroke(c, 'rgba(200,235,255,.25)', 6); for (const [dy, s] of [[590, 1.1], [690, 0.75]]) { const x = 210 + i * 330; c.beginPath(); c.arc(x, dy, 50 * s, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = 9 * s; c.strokeStyle = '#f2c230'; c.stroke(); for (let q = 0; q < 5; q++) { const a = (0.25 + q * 0.125) * Math.PI; circle(c, x + Math.cos(a) * 50 * s, dy + Math.sin(a) * 50 * s, 9 * s); fillStroke(c, q === 2 ? '#e0392f' : '#ffe14d', 3); } } }
    for (let i = 0; i < 10; i++) sparkle(c, 90 + (i * 137) % 900, 500 + (i * 71) % 320, 20 + 8 * Math.sin(t * 6 + i), 0.5 + 0.5 * Math.sin(t * 5 + i));
    floor(c, 1080, '#c9a0c8', '#8a5a88'); },
  shopping(c, t, k) { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#ffd6e8'], [1, '#ffeef5']]));
    for (let i = 0; i < 3; i++) { rrect(c, 40 + i * 345, 420, 320, 560, 14); fillStroke(c, ['#fff', '#fdf6e8', '#f6f1ff'][i], 6); rrect(c, 60 + i * 345, 440, 280, 70, 10); fillStroke(c, ['#e0392f', '#2f63c9', '#7a4bc4'][i], 5); text(c, ['SALE', 'SHOES', 'WATCH'][i], 200 + i * 345, 478, 44, '#fff');
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { rrect(c, 70 + i * 345 + q * 90, 540 + r * 140, 70, 110, 8); fillStroke(c, ['#f2b52a', '#ff6f91', '#3fa35b', '#2f63c9'][(r + q + i) % 4], 4); } }
    floor(c, 1080, '#e8dcc8', '#b8a890'); },
};


// ---------------------------------------------------------------- cinematic kit: characters, lighting, close-ups
const CAST = {
  hero: { cols: ['#f2b52a', '#f2b52a'] },
  maa: { cols: ['#7a2f5a', '#b8324a'] },
  chacha: { cols: ['#e8e2d4', '#cfc6b4'] },
};
function drawChar(c, who, x, y, s, o, t) {
  const f = { ...(o.face || {}) }; if (blink(t + (who === 'maa' ? 1.1 : who === 'chacha' ? 2.3 : 0)) && !f.eyes) f.blink = 1;
  if (o.talk) f.mouth = Math.sin(t * 15) > 0.2 ? 'o' : (f.mouth || 'flat');
  drawStick(c, { hat: 'none', belt: false, ...CAST[who], ...o, x, y, s, face: f, t });
  const hx = x, hy = y - 0.765 * s, r = 0.19 * s, lw = Math.max(3, 0.012 * s);
  if (who === 'maa') {                                    // dupatta over the head, bun, bindi
    c.save(); c.beginPath(); c.arc(hx, hy + r * 0.05, r * 1.12, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(hx + r * 1.18, hy + r * 0.9); c.quadraticCurveTo(hx + r * 1.25, hy - r * 0.2, hx + r * 0.92, hy - r * 0.2);
    c.arc(hx, hy, r * 0.95, -0.2, Math.PI + 0.2, true); c.quadraticCurveTo(hx - r * 1.25, hy - r * 0.2, hx - r * 1.18, hy + r * 0.9); c.closePath(); c.fillStyle = '#b8324a'; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(hx, hy + r * 0.05, r * 1.12, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = lw * 1.6; c.strokeStyle = '#f2c230'; c.stroke(); c.restore();
    circle(c, hx, hy - r * 0.42, r * 0.07); c.fillStyle = '#c4142a'; c.fill();
  }
  if (who === 'chacha') {                                 // grey side hair, round glasses, white moustache, forehead lines
    for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(hx + sd * r * 0.92, hy - r * 0.15, r * 0.16, r * 0.3, sd * 0.3, 0, TAU); c.fillStyle = '#cfcfd4'; c.fill(); c.lineWidth = lw * 0.7; c.strokeStyle = INK; c.stroke(); }
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(hx, hy - r * (0.55 + i * 0.1) + r * 0.9, r * 0.95, Math.PI * 1.38, Math.PI * 1.62); c.lineWidth = lw * 0.5; c.strokeStyle = 'rgba(34,28,34,.45)'; c.stroke(); }
    for (const sd of [-1, 1]) { circle(c, hx + sd * 0.072 / 0.19 * r, hy - 0.005 / 0.19 * r, r * 0.3); c.lineWidth = lw * 0.9; c.strokeStyle = '#3a2a22'; c.stroke(); }
    line(c, hx - r * 0.08, hy, hx + r * 0.08, hy, lw * 0.8, '#3a2a22');
    c.beginPath(); c.moveTo(hx, hy + r * 0.36); c.quadraticCurveTo(hx - r * 0.3, hy + r * 0.3, hx - r * 0.42, hy + r * 0.52); c.quadraticCurveTo(hx - r * 0.2, hy + r * 0.44, hx, hy + r * 0.45); c.quadraticCurveTo(hx + r * 0.2, hy + r * 0.44, hx + r * 0.42, hy + r * 0.52); c.quadraticCurveTo(hx + r * 0.3, hy + r * 0.3, hx, hy + r * 0.36);
    c.fillStyle = '#f4f2ee'; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = INK; c.stroke();
  }
  if (o.tears) for (const sd of [-1, 1]) {                // wet eyes + tears running down
    const ex = hx + sd * 0.072 / 0.19 * r, ey = hy + r * 0.12; addGlow(c, ex, hy - r * 0.03, r * 0.22, 'rgba(160,210,255,A)', 0.25);
    const k = ((t * 0.45 + (sd > 0 ? 0.5 : 0)) % 1); c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + sd * r * 0.02, ey + r * 0.55 * k); c.lineWidth = lw * 0.9; c.strokeStyle = 'rgba(150,200,255,.7)'; c.stroke();
    c.beginPath(); c.ellipse(ex + sd * r * 0.02, ey + r * 0.55 * k + r * 0.04, r * 0.035, r * 0.05, 0, 0, TAU); c.fillStyle = 'rgba(190,225,255,.9)'; c.fill();
  }
}
// two-colour cinematic light: a coloured key from one side, deep shadow, rim light. kind: warm | cold | phone | red | dawn
function light(c, kind, t, k = 1) {
  const L = { warm: ['#ffb070', '#2a1020', 900, 600], cold: ['#9fc4ff', '#0a1030', 200, 500], phone: ['#d8ffe8', '#04060c', 540, 1300], red: ['#ff6a5a', '#20040a', 540, 700], dawn: ['#c8d8ff', '#141a3a', 950, 300] }[kind] || null;
  if (!L) return;
  c.save(); c.globalCompositeOperation = 'multiply';
  const g = c.createRadialGradient(L[2], L[3], 80, L[2], L[3], 1500); g.addColorStop(0, L[0]); g.addColorStop(1, L[1]); c.globalAlpha = 0.85 * k; c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.22 * k * (kind === 'red' ? 0.75 + 0.25 * Math.sin(t * 6) : 1); const g2 = c.createRadialGradient(L[2], L[3], 0, L[2], L[3], 700); g2.addColorStop(0, L[0]); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(0, 0, 1080, 1920); c.restore();
  const v = c.createRadialGradient(540, 860, 380, 540, 900, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)'); c.fillStyle = v; c.fillRect(0, 0, 1080, 1920);
}
function dust(c, t, n = 40, col = 'rgba(255,240,210,A)') { const R = rng(31); for (let i = 0; i < n; i++) { const x = (R() * 1080 + t * (8 + R() * 14)) % 1080, y = (R() * 1500 + 200 - t * (6 + R() * 10) + 1500) % 1500 + 200; addGlow(c, x, y, 3 + R() * 6, col, 0.5 + 0.5 * Math.sin(t * 2 + i)); } }
function interior(c, warm = true, t = 0) {
  fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, warm ? [[0, '#4a2a2a'], [1, '#1a0e12']] : [[0, '#1a2240'], [1, '#0a0c18']]));
  for (let i = 0; i < 7; i++) line(c, i * 170 + 30, 0, i * 170 + 30, 1920, 4, 'rgba(0,0,0,.18)');
  const R = rng(warm ? 4 : 8); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) glow(c, R() * 1080, 250 + R() * 900, 40 + R() * 70, warm ? 'rgba(255,170,90,A)' : 'rgba(120,160,255,A)', 0.18 + 0.08 * Math.sin(t + i)); c.restore();
}
function coldStreet(c, t, scroll = 0) {
  fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1300, [[0, '#0e1838'], [0.7, '#3a4a7a'], [1, '#8a9ac8']]));
  c.save(); c.translate(-(scroll * 0.3) % 1100, 0); skyline(c, 1050, 560, '#1a2448', '#ffd8a0', 21, 80, 170, 0.12); c.translate(1100, 0); skyline(c, 1050, 560, '#1a2448', '#ffd8a0', 21, 80, 170, 0.12); c.restore();
  c.save(); c.translate(-(scroll * 0.7) % 1100, 0); for (let r = 0; r < 2; r++) { skyline(c, 1100, 380, '#121a36', null, 5 + r, 120, 220); c.translate(1100, 0); } c.restore();
  fillG(c, 0, 1080, 1080, 840, lg(c, 1080, 1920, [[0, '#2a3050'], [1, '#0c0e1c']])); for (let i = 0; i < 8; i++) { const x = (i * 180 - scroll) % 1440; rrect(c, (x + 1440) % 1440 - 180, 1300, 110, 14, 4); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); }
  for (let i = 0; i < 3; i++) { const x = ((i * 520 - scroll * 0.9) % 1560 + 1560) % 1560 - 240; line(c, x, 1090, x, 600, 10, '#0a0c18'); addGlow(c, x + 50, 610, 240, 'rgba(255,200,130,A)', 0.45); }
  c.save(); c.globalAlpha = 0.25; for (let i = 0; i < 4; i++) { fillG(c, 0, 700 + i * 120, 1080, 160, lg(c, 700 + i * 120, 860 + i * 120, [[0, 'rgba(200,210,255,0)'], [0.5, 'rgba(200,210,255,.35)'], [1, 'rgba(200,210,255,0)']])); } c.restore();
}
function newspaper(c, x, y, w, h, rot, o, t) {
  c.save(); c.translate(x, y); c.rotate(rot); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
  rrect(c, -w / 2, -h / 2, w, h, 6); c.fillStyle = '#efe8d6'; c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 5; c.strokeStyle = '#3a3226'; c.stroke();
  const R = rng(7); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(120,100,70,${0.03 + R() * 0.05})`; c.beginPath(); c.arc(-w / 2 + R() * w, -h / 2 + R() * h, 20 + R() * 60, 0, TAU); c.fill(); }
  if (o.blank) { c.restore(); return; }
  if (o.old) { c.save(); rrect(c, -w / 2, -h / 2, w, h, 6); c.fillStyle = 'rgba(200,150,60,.35)'; c.fill(); c.restore(); }
  text(c, 'दैनिक समाचार', 0, -h / 2 + 80, 86, '#1a1612'); line(c, -w / 2 + 30, -h / 2 + 140, w / 2 - 30, -h / 2 + 140, 6, '#1a1612');
  const dk = o.dateK || 0; text(c, 'शहर संस्करण', -w / 2 + 170, -h / 2 + 175, 30, '#3a3226');
  c.save(); c.translate(w / 2 - 170, -h / 2 + 178); c.scale(1 + 0.35 * dk, 1 + 0.35 * dk); text(c, o.date || '24 DECEMBER', 0, 0, 34, dk > 0 ? '#c4142a' : '#3a3226');
  if (dk > 0) { c.beginPath(); c.ellipse(0, 0, 150, 40, -0.05, 0, TAU * Math.min(1, dk * 1.4)); c.lineWidth = 7; c.strokeStyle = '#c4142a'; c.stroke(); } c.restore();
  line(c, -w / 2 + 30, -h / 2 + 205, w / 2 - 30, -h / 2 + 205, 3, '#1a1612');
  const pk = o.photoK || 0;
  // headline + photo of the hero
  text(c, o.headline || 'लापता!', 0, -h / 2 + 285, 80, '#1a1612');
  rrect(c, -w / 2 + 40, -h / 2 + 350, w * 0.48, w * 0.5, 4); c.fillStyle = '#c9c2b0'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#1a1612'; c.stroke();
  c.save(); rrect(c, -w / 2 + 40, -h / 2 + 350, w * 0.48, w * 0.5, 4); c.clip(); c.filter = 'grayscale(1) contrast(1.2)';
  drawStick(c, { ...HERO, ...(o.cols ? { cols: o.cols } : {}), x: -w / 2 + 40 + w * 0.24, y: -h / 2 + 350 + w * 0.5 + 330, s: 640, face: { eyes: 'normal', mouth: 'smile' }, shadow: false }); c.filter = 'none'; c.restore();
  if (pk > 0) { c.save(); c.globalAlpha = pk; c.beginPath(); c.rect(-w / 2 + 40, -h / 2 + 350, w * 0.48, w * 0.5); c.lineWidth = 9; c.strokeStyle = '#c4142a'; c.stroke(); c.restore(); }
  const tx = -w / 2 + 70 + w * 0.48, tw = w / 2 - 40 - tx;
  c.font = '700 30px Poppins'; c.fillStyle = '#1a1612'; c.textAlign = 'left'; c.textBaseline = 'top';
  const body = (o.caption || 'शाम 7 बजे के बाद ये लड़का किसी को नहीं दिखा।').split(' '); let ln = '', yy = -h / 2 + 360;
  for (const wd of body) { const tst = ln ? ln + ' ' + wd : wd; if (c.measureText(tst).width > tw) { c.fillText(ln, tx, yy); ln = wd; yy += 44; } else ln = tst; } c.fillText(ln, tx, yy);
  if (o.stamp && o.stampK > 0) { c.save(); c.translate(-w * 0.1, -h * 0.02); c.rotate(-0.14); const k = backOut(Math.min(1, o.stampK)); c.scale(2.2 - 1.2 * k, 2.2 - 1.2 * k); c.globalAlpha = Math.min(1, o.stampK * 2); rrect(c, -330, -70, 660, 140, 14); c.fillStyle = 'rgba(245,238,222,.96)'; c.fill(); c.lineWidth = 12; c.strokeStyle = '#c4142a'; c.stroke(); text(c, o.stamp, 0, 4, 80, '#c4142a'); c.restore(); }
  for (let i = 0; i < 14; i++) { const yy2 = -h / 2 + 380 + w * 0.5 + i * 34; if (yy2 > h / 2 - 30) break; line(c, -w / 2 + 40, yy2, w / 2 - 40 - (i % 3) * 60, yy2, 9, 'rgba(60,50,40,.28)'); }
  c.restore();
}

// ---------------------------------------------------------------- scenes
export const SCENES = {
  // night room, bank alert on the phone, magic notes
  alert(p, { at }) {
    const tc = at(p.at, 0.3);
    return { cam: [540, 820], zoom: 0.07, note: 'bank alert', cues: [[tc, 'pop'], [tc + 0.1, 'sparkle']],
      draw(c, lt, d, t) {
        nightRoom(c, t);
        const R = rng(14); for (let i = 0; i < 11; i++) { let x = 80 + R() * 920; const y0 = 420 + R() * 640, w = 110 + R() * 50, r = (R() - 0.5) * 1.6; if (x > 300 && x < 640) x = x < 470 ? x - 220 : x + 220; if (lt > tc) note(c, x + Math.sin(t * 1.5 + i) * 20, y0 - (lt - tc) * 30 + Math.sin(t * 2 + i) * 15, w, r + Math.sin(t + i) * 0.2, cl((lt - tc) * 3)); }
        const s = 600, hx = 460, hy = 1230, k = lt > tc;
        hero(c, hx, hy, s, { arms: { L: { ik: [-0.05, -0.5] }, R: { ik: [0.05, -0.5] } }, face: k ? { eyes: 'wide', mouth: 'o', browUp: 1.4, look: [0, 0.6] } : { eyes: 'half', mouth: 'flat', look: [0, 0.6] }, blush: k }, t);
        const px = hx, py = hy - 0.5 * s; if (k) addGlow(c, px, py - 20, 330, 'rgba(90,255,150,A)', 0.5);
        c.save(); c.translate(px, py); c.rotate(-0.08); const ps = 0.72; rrect(c, -70 * ps, -120 * ps, 140 * ps, 240 * ps, 18 * ps); fillStroke(c, '#15121a', 6); rrect(c, -60 * ps, -108 * ps, 120 * ps, 216 * ps, 12 * ps); c.fillStyle = k ? '#c9ffd9' : '#2a2a3a'; c.fill();
        if (k) { text(c, 'CREDITED', 0, -50 * ps, 20 * ps, '#1d7a3e'); text(c, p.top || '₹10,000', 0, -8 * ps, 30 * ps, '#0b4d24'); text(c, p.bottom || 'करोड़', 0, 26 * ps, 26 * ps, '#0b4d24'); } c.restore();
        if (k) { sparkle(c, 250, 760, 30 * (0.7 + 0.3 * Math.sin(t * 5))); sparkle(c, 700, 600, 24); }
        grade(c, '#4a2a8a', 0.25);
      } };
  },
  // rules appear one by one; the last one is the threat
  rules(p, { at }) {
    const items = (p.items || []).map((it) => ({ ...it, t: at(it.at, null) }));
    items.forEach((it, i) => { if (it.t == null) it.t = 0.3 + i * 0.7; });
    return { cam: [540, 760], zoom: 0.04, note: 'rules', cues: items.map((it, i) => [it.t, i === items.length - 1 ? 'slam' : 'pop']),
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#2a3f8f'], [1, '#2a1a4a']])); stars(c, 40, 1900, 6, t);
        items.forEach((it, i) => { const k = pop(lt, it.t); if (k <= 0) return; const last = i === items.length - 1; c.save(); c.translate(540, 470 + i * 165); c.scale(k, k); c.font = '700 56px Poppins'; const w = c.measureText(it.text).width + (last ? 90 : 170);
          rrect(c, -w / 2, -66, w, 132, 30); fillStroke(c, last ? '#e0392f' : '#1e1a20', 7, '#fff');
          if (!last) { line(c, -w / 2 + 40, -22, -w / 2 + 86, 22, 12, '#ff5a4a'); line(c, -w / 2 + 86, -22, -w / 2 + 40, 22, 12, '#ff5a4a'); text(c, it.text, 30, 4, 56, '#fff'); } else text(c, it.text, 0, 4, 56, '#ffe14d'); c.restore(); });
        const scared = items.length && lt > items[items.length - 1].t;
        hero(c, 540, 1235, 330, { arms: { L: [0.5, -1.6], R: [0.5, -1.6] }, face: { eyes: 'wide', mouth: scared ? 'teeth' : 'o', look: [0, -1] }, headTilt: Math.sin(t * 3) * 0.05 }, t);
        if (scared) sweat(c, 660, 860, 28);
      } };
  },
  // whiteboard calculator: big numbers drop in on their words
  calc(p, { at }) {
    const rows = (p.rows || []).map((r, i) => ({ ...r, t: at(r.at, 0.4 + i * 0.8) }));
    return { cam: [540, 760], zoom: 0.05, note: 'calc', cues: rows.map((r) => [r.t, 'pop']),
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#f6f1e8'], [1, '#e2d8c4']]));
        rrect(c, 70, 380, 940, 620, 24); fillStroke(c, '#1f3a2f', 10, '#8a5a3a'); for (let i = 0; i < 30; i++) { const R = rng(i); line(c, 100 + R() * 880, 400 + R() * 580, 120 + R() * 880, 405 + R() * 580, 2, 'rgba(255,255,255,.05)'); }
        rows.forEach((r, i) => { const k = pop(lt, r.t); if (k <= 0) return; c.save(); c.translate(540, 480 + i * 170); c.scale(k, k); text(c, r.label || '', 0, -42, 40, '#bfe8cf'); text(c, r.text, 0, 24, i === rows.length - 1 ? 96 : 80, i === rows.length - 1 ? '#ffd43b' : '#ffffff'); c.restore(); });
        const pale = rows.length && lt > rows[rows.length - 1].t;
        hero(c, 860, 1250, 360, { flip: -1, arms: { L: [0.3, -0.2], R: [2.2, -0.6] }, face: pale ? { eyes: 'wide', mouth: 'o', browUp: 1.3 } : { eyes: 'normal', mouth: 'flat' } }, t);
        if (pale) { sweat(c, 940, 860, 24); c.save(); c.globalAlpha = 0.25; circle(c, 860, 1250 - 0.765 * 360, 0.19 * 360); c.fillStyle = '#9fe8c0'; c.fill(); c.restore(); }
      } };
  },
  // a purchase: backdrop + item, hero reacts, SOLD stamp + price tag on the "at" word (money comes off the counter there)
  buy(p, { at }) {
    const tb = at(p.at, 1.0), item = ITEMS[p.item] || ITEMS.shopping;
    return { cam: [540, 820], zoom: 0.06, note: 'buy ' + p.item, cues: [[tb, 'slam'], [tb + 0.1, 'sparkle']],
      draw(c, lt, d, t) {
        item(c, t, cl(lt / 0.8));
        if (p.item === 'jewellery') {
          const shock = lt > tb;
          drawStick(c, { x: 330, y: 1240, s: 500, cols: ['#7a4bc4', '#e0392f'], hat: 'none', belt: false, face: shock ? { eyes: 'wide', mouth: 'o', browUp: 1.5 } : { eyes: 'normal', mouth: 'smile' }, arms: shock ? { L: [2.6, 0.3], R: [2.6, 0.3] } : null });
          const hy = 1240 - 0.765 * 500; circle(c, 330, hy - 0.2 * 500, 0.07 * 500); fillStroke(c, '#2a1d1a', 6); circle(c, 330, hy - 0.085 * 500, 6); c.fillStyle = '#e0392f'; c.fill();
          hero(c, 760, 1240, 500, { flip: -1, arms: { L: [0.4, -0.2], R: [1.5, -0.3] }, face: { eyes: 'happy', mouth: 'grin' } }, t);
        } else {
          const owned = lt > tb, s = 430, hx = p.heroX || 860;
          hero(c, hx, 1270, s, { flip: -1, invisible: p.invisible, shades: owned && !p.invisible, arms: { L: [0.4, -0.2], R: owned ? [1.9, -0.1] : [0.3, -0.1] }, face: owned ? { eyes: 'normal', mouth: 'smirk' } : { eyes: 'wide', mouth: 'o', look: [-0.8, -0.3] } }, t);
        }
        if (p.stamp !== false) stamp(c, 540, p.stampY || 720, p.stamp || 'SOLD', cl((lt - tb) / 0.3));
        if (p.price) chip(c, 540, 1170, p.price, '#ffe14d', INK, 58, pop(lt, tb + 0.05));
        if (lt > tb && p.item !== 'jewellery' && p.stamp !== false) confetti(c, lt - tb, 40, 3);
        dayChip(c, p.day, lt);
      } };
  },
  // shopping spree inside a mall
  shop(p, { at }) {
    const tb = at(p.at, 1.0);
    return { cam: [540, 840], zoom: 0.06, note: 'shopping', cues: [[0.3, 'pop'], [tb, 'pop']],
      draw(c, lt, d, t) {
        ITEMS.shopping(c, t, 1);
        const sw = Math.sin(lt * 8) * 0.25;
        hero(c, 540, 1240, 560, { shades: true, arms: { L: [0.35 + sw * 0.2, -0.1], R: [0.35 - sw * 0.2, -0.1] }, legs: { L: [0.1 + sw * 0.3, -0.04], R: [0.1 - sw * 0.3, -0.04] }, face: { eyes: 'happy', mouth: 'grin' }, bob: -Math.abs(Math.sin(lt * 8)) * 0.02,
          prop: (cc, k, pt) => { cc.save(); cc.translate(pt[0], pt[1]); const col = k === 'L' ? '#e0392f' : '#2f63c9'; rrect(cc, -0.06, 0.02, 0.12, 0.13, 0.012); fillStroke(cc, col, 0.01); cc.restore(); } }, t);
        const R = rng(3); for (let i = 0; i < 6; i++) { const k = pop(lt, 0.3 + i * 0.25); if (k > 0) bag(c, 140 + i * 160 + R() * 20, 1250, 120 * k, 150 * k, ['#e0392f', '#1e1a20', '#f2b52a', '#2f63c9', '#ff6f91', '#3fa35b'][i], ['SALE', 'STYLE', 'SHOP', 'MALL', 'BUY', 'LUXE'][i]); }
        if (p.price) chip(c, 540, 1530, p.price, '#fff', INK, 50, pop(lt, tb));
        dayChip(c, p.day, lt);
      } };
  },
  // buried in shopping bags, calendar crossed out up to `day`, spiral eyes
  panic(p, { at }) {
    const day = p.day || 25;
    return { cam: [540, 860], zoom: 0.07, note: 'panic', cues: [[0.2, 'tock'], [0.5, 'tock'], [0.8, 'alarm', { dur: 1.2 }]],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#4a3a6a'], [1, '#2a2040']]));
        c.save(); rrect(c, 60, 400, 520, 560, 10); c.clip(); fillG(c, 60, 400, 520, 560, lg(c, 400, 960, [[0, '#5a3a8a'], [0.6, '#e0708a'], [1, '#ffb07a']])); skyline(c, 960, 360, '#3a2a5a', '#ffd27a', 7, 50, 120, 0.3); skyline(c, 970, 220, '#2a1e44', '#ffb85a', 17, 60, 140, 0.2); c.restore();
        rrect(c, 60, 400, 520, 560, 10); c.lineWidth = 14; c.strokeStyle = '#6a5a7a'; c.stroke(); line(c, 320, 400, 320, 960, 10, '#6a5a7a');
        c.save(); c.translate(820, 640); c.rotate(0.03 + Math.sin(t * 20) * 0.01 * cl(1 - lt)); rrect(c, -170, -210, 340, 420, 12); fillStroke(c, '#fff', 6); rrect(c, -170, -210, 340, 80, [12, 12, 0, 0]); fillStroke(c, '#e0392f', 6); text(c, p.month || 'MONTH', 0, -168, 34, '#fff');
        const upto = Math.min(day, Math.floor(1 + lt * 40));
        for (let n = 1; n <= 30; n++) { const col = (n - 1) % 6, row = Math.floor((n - 1) / 6), x = -140 + col * 56, y = -96 + row * 62; text(c, String(n), x, y, 26, n === day ? '#e0392f' : INK); if (n <= upto) { line(c, x - 18, y - 16, x + 18, y + 16, 5, 'rgba(224,57,47,.85)'); line(c, x + 18, y - 16, x - 18, y + 16, 5, 'rgba(224,57,47,.85)'); } if (n === day && upto >= day) { c.beginPath(); c.ellipse(x, y, 28, 24, 0, 0, TAU); c.lineWidth = 5; c.strokeStyle = '#e0392f'; c.stroke(); } }
        c.restore();
        floor(c, 1060, '#5a4258', '#2e2236');
        const R = rng(3); for (let i = 0; i < 9; i++) box(c, 60 + i * 120 + R() * 30, 1100 - (i % 2) * 20, 110 + R() * 30, 90 + R() * 60, ['#e8d8c0', '#c9a27a', '#f6f1e8', '#2a2a30'][i % 4]);
        for (let i = 0; i < 8; i++) bag(c, 90 + i * 130 + R() * 30, 1180 + (i % 2) * 20, 130, 160 + R() * 40, ['#e0392f', '#1e1a20', '#f2b52a', '#2f63c9', '#ff6f91', '#3fa35b'][i % 6], ['LUXE', 'STYLE', 'SHOP', 'MALL', 'BUY', 'SALE'][i % 6]);
        const [sx, sy] = shake(lt, 6 * cl(1 - lt / 1.5), 1.4);
        hero(c, 540 + sx, 1240 + sy, 560, { lean: 0.05, squash: 0.96, arms: { L: [2.9, -0.9], R: [2.9, -0.9] }, face: { eyes: 'spiral', mouth: 'o' }, headTilt: Math.sin(t * 5) * 0.1 }, t);
        sweat(c, 670, 640 + (lt * 60) % 80, 34); sweat(c, 400, 700 + (lt * 50) % 60, 26);
        for (let i = 0; i < 4; i++) bag(c, 100 + i * 300 + (i % 2) * 40, 1440, 190, 230, ['#2f63c9', '#e0392f', '#1e1a20', '#f2b52a'][i], ['SHOP', 'SALE', 'LUXE', 'BUY'][i]);
        grade(c, '#6a3aaa', 0.25);
      } };
  },
  // rooftop at sunset, the light bulb idea
  idea(p, { at }) {
    const tb = at(p.at, 0.5);
    return { cam: [540, 760], zoom: 0.08, note: 'idea', cues: [[tb, 'sparkle']],
      draw(c, lt, d, t) {
        sunset(c, t);
        for (const [x, y, s] of [[200, 470, 1.2], [700, 400, 1], [950, 600, 0.8]]) drawCloud(c, x + Math.sin(t * 0.3 + x) * 15, y, 90 * s, (x | 0) % 7 + 1, 0.85);
        skyline(c, 1120, 520, '#6a4a7a', '#ffe9a8', 31, 70, 160, 0.25); skyline(c, 1150, 340, '#4a3058', '#ffd27a', 41, 80, 170, 0.3);
        fillG(c, 0, 1150, 1080, 770, lg(c, 1150, 1920, [[0, '#8a6a6a'], [1, '#4a3a42']])); line(c, 0, 1150, 1080, 1150, 6);
        for (let x = 40; x < 1080; x += 120) line(c, x, 1060, x, 1150, 8, '#3a2a32'); line(c, 0, 1070, 1080, 1070, 8, '#3a2a32');
        rrect(c, 790, 960, 220, 190, 12); fillStroke(c, '#3a6aa8', 6); ellipse(c, 900, 960, 110, 26); fillStroke(c, '#5a8ac8', 6);
        for (let i = 0; i < 3; i++) { const x = 300 + i * 60 + ((t * 40) % 300), y = 760 + Math.sin(t * 3 + i) * 10; c.beginPath(); c.moveTo(x - 20, y); c.quadraticCurveTo(x - 8, y - 14 * Math.abs(Math.sin(t * 8 + i)), x, y); c.quadraticCurveTo(x + 8, y - 14 * Math.abs(Math.sin(t * 8 + i)), x + 20, y); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
        const lit = lt > tb, s = 680, hx = 430, hy = 1250;
        if (lit) addGlow(c, hx, hy - 0.77 * s, 260, 'rgba(255,200,120,A)', 0.35);
        hero(c, hx, hy, s, { arms: { L: [0.9, -2.2], R: lit ? [2.7, 0.2] : [0.4, -0.2] }, legs: { L: [0.22, -0.04], R: [0.2, -0.04] }, face: lit ? { eyes: 'wide', mouth: 'grin', browUp: 0.6, look: [0.5, -0.4] } : { eyes: 'half', mouth: 'flat' }, blush: lit, headTilt: -0.06 }, t);
        const k = pop(lt, tb - 0.15), bx = 690, by = 540; if (k > 0) { if (lit) addGlow(c, bx, by, 260, 'rgba(255,240,120,A)', 0.8); c.save(); c.translate(bx, by); c.scale(k, k); circle(c, 0, 0, 80); fillStroke(c, lit ? '#fff27a' : '#e8e4d0', 8); rrect(c, -36, 62, 72, 56, 10); fillStroke(c, '#9aa0aa', 7); c.beginPath(); c.moveTo(-24, 40); c.lineTo(-12, -10); c.lineTo(0, 20); c.lineTo(12, -10); c.lineTo(24, 40); c.lineWidth = 6; c.strokeStyle = '#c98a1a'; c.stroke(); if (lit) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(c, Math.cos(a) * 110, Math.sin(a) * 110, Math.cos(a) * (150 + 10 * Math.sin(t * 8)), Math.sin(a) * (150 + 10 * Math.sin(t * 8)), 8, '#fff'); } c.restore(); }
        grade(c, '#ff8a3a', 0.2);
      } };
  },


  // CLOSE-UP of a character. who: hero | maa | chacha. mood: scared | shock | sad | tears | calm | glow. light: warm | cold | phone | red | dawn.
  // bg: room | cold | dark. talk: true when this character speaks the line. at: word where the reaction lands.
  face(p, { at }) {
    const ta = at(p.at, null), who = p.who || 'hero', mood = p.mood || 'scared';
    const moods = { scared: { eyes: 'wide', mouth: 'flat', browUp: 1.2 }, shock: { eyes: 'wide', mouth: 'o', browUp: 1.6 }, sad: { eyes: 'half', mouth: 'frown', browAng: 0.35 }, tears: { eyes: 'half', mouth: 'frown', browAng: 0.45 }, calm: { eyes: 'normal', mouth: 'smile' }, glow: { eyes: 'wide', mouth: 'flat' }, stern: { eyes: 'half', mouth: 'flat', browAng: -0.3 } };
    const after = p.after ? moods[p.after] : null;
    return { cam: [540, 760], zoom: p.zoom ?? 0.12, note: 'face ' + who, cues: ta != null ? [[ta, p.hit || 'thud']] : [],
      draw(c, lt, d, t) {
        if (p.bg === 'cold') coldStreet(c, t * 0.2); else if (p.bg === 'dark') fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#0a0a12'], [1, '#020204']])); else interior(c, p.light !== 'cold', t);
        const f = (ta != null && lt > ta && after) ? after : moods[mood] || moods.scared;
        const sh = ta != null && lt > ta && lt < ta + 0.35 ? shake(lt - ta, 10, 1.2) : [0, 0];
        const s = p.s || 2300, x = (p.x || 540) + sh[0], y = (p.hy || 820) + 0.765 * s + sh[1];
        drawChar(c, who, x, y, s, { face: { ...f, look: p.look || [Math.sin(t * 0.7) * 0.15, 0] }, talk: p.talk, tears: mood === 'tears' || p.tears, headTilt: p.tilt || 0, arms: { L: [0.2, -0.05], R: [0.2, -0.05] }, shadow: false }, t);
        if (mood === 'glow' || p.eyesGlow) for (const sd of [-1, 1]) addGlow(c, x + sd * 0.072 * s, y - 0.77 * s, 0.09 * s, 'rgba(255,220,90,A)', 0.8);
        light(c, p.light || 'warm', t); dust(c, t, 30, p.light === 'cold' ? 'rgba(200,220,255,A)' : 'rgba(255,230,190,A)');
        if (p.sweat) sweat(c, x + 0.14 * s, y - 0.86 * s + (lt * 40) % 60, 0.03 * s);
      } };
  },
  // the newspaper. stage: date (date circled on "at") | photo (photo + caption, red frame on "at") | blank (an empty page held up)
  paper(p, { at }) {
    const ta = at(p.at, 0.8), stage = p.stage || 'date';
    const cam = stage === 'date' ? [790, 560] : stage === 'photo' ? [400, 760] : [540, 900];
    return { cam, zoom: stage === 'blank' ? 0.05 : 0.18, note: 'paper ' + stage, cues: [[ta, p.hit || (stage === 'blank' ? 'scratch' : stage === 'photo' ? 'slam' : 'thud')]],
      draw(c, lt, d, t) {
        if (stage === 'blank') { interior(c, true, t); } else { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#3a2a22'], [1, '#1a120e']])); for (let i = 0; i < 12; i++) line(c, 0, 200 + i * 150, 1080, 230 + i * 150, 30, 'rgba(0,0,0,.12)'); }
        const k = cl((lt - ta) / 0.4);
        if (stage === 'blank') {
          newspaper(c, 540, 820, 760, 980, -0.02 + Math.sin(t) * 0.01, { blank: true }, t);
          for (const sd of [-1, 1]) { c.save(); c.translate(540 + sd * 400, 900); ellipse(c, 0, 0, 52, 70, sd * 0.4); fillStroke(c, HEAD, 6); c.restore(); }
          if (lt > ta) { c.save(); c.globalAlpha = Math.min(1, (lt - ta) * 2); text(c, '?', 540, 820, 300, 'rgba(60,50,40,.18)'); c.restore(); }
        } else newspaper(c, 540, 900, 960, 1300, -0.03, { dateK: stage === 'date' ? k : (p.old ? 0 : 1), photoK: stage === 'photo' && !p.stamp ? k : 0, headline: p.headline, caption: p.caption, date: p.date, old: p.old, cols: p.cols, stamp: p.stamp, stampK: p.stamp ? (lt - ta) / 0.35 : 0 }, t);
        if (p.old) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,200,120,.35)'; c.fillRect(0, 0, 1080, 1920); c.restore(); }
        light(c, p.light || 'warm', t, 0.8);
      } };
  },
  // running through a cold dawn street (side view, tracking camera)
  run(p) {
    return { cam: [540, 900], zoom: 0.04, note: 'run', cues: [[0.1, 'whoosh'], [0.9, 'heartbeat']],
      draw(c, lt, d, t) {
        coldStreet(c, t, lt * 900);
        const ph = lt * 17; hero(c, 560, 1250 - Math.abs(Math.sin(ph)) * 18, 560, { lean: 0.28, arms: { L: [Math.sin(ph) * 1.3, -0.9], R: [-Math.sin(ph) * 1.3, -0.9] }, legs: { L: [Math.sin(ph) * 0.8, -0.5], R: [-Math.sin(ph) * 0.8, -0.5] }, face: { eyes: 'wide', mouth: 'o' } }, t);
        for (let i = 0; i < 6; i++) line(c, 250 - i * 40, 860 + i * 70, 380 - i * 40, 860 + i * 70, 7, 'rgba(220,230,255,.35)');
        light(c, 'dawn', t, 0.7); dust(c, t, 25, 'rgba(210,220,255,A)');
      } };
  },
  // the old newspaper-wala's stall at dawn; hero arrives. p.at = Chacha looks up
  stall(p, { at }) {
    const ta = at(p.at, 0.8);
    return { cam: [600, 860], zoom: 0.08, note: 'stall', cues: [[ta, 'thud']],
      draw(c, lt, d, t) {
        coldStreet(c, t * 0.3);
        rrect(c, 420, 560, 640, 640, 8); fillStroke(c, '#3a2a22', 7);
        rrect(c, 400, 520, 680, 80, 8); fillStroke(c, '#7a2a2a', 6); text(c, 'न्यूज़ पेपर', 740, 562, 48, '#ffe9b0');
        const R = rng(6); for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) { const x = 450 + q * 120, y = 640 + r * 120; rrect(c, x, y, 100, 105, 4); fillStroke(c, ['#efe8d6', '#d8e4f0', '#f6d8c8', '#e8f0d0'][(r + q) % 4], 3); for (let k = 0; k < 4; k++) line(c, x + 10, y + 20 + k * 20, x + 90 - R() * 30, y + 20 + k * 20, 5, 'rgba(0,0,0,.3)'); }
        line(c, 740, 600, 740, 640, 3); circle(c, 740, 660, 22); c.fillStyle = '#ffe9a8'; c.fill(); addGlow(c, 740, 660, 360, 'rgba(255,200,120,A)', 0.55 + 0.1 * Math.sin(t * 9));
        rrect(c, 400, 1040, 680, 170, 8); fillStroke(c, '#5a3a2a', 7); for (let i = 0; i < 5; i++) { rrect(c, 430 + i * 125, 990, 110, 52, 3); fillStroke(c, '#efe8d6', 3); }
        const up = lt > ta; drawChar(c, 'chacha', 760, 1045, 440, { arms: { L: [0.6, -1.4], R: [0.6, -1.4] }, face: up ? { eyes: 'wide', mouth: 'o', browUp: 1.2 } : { eyes: 'half', mouth: 'flat', look: [0, 1] }, shadow: false }, t);
        hero(c, 240, 1270, 560, { flip: 1, arms: { L: [0.3, -0.2], R: [1.6, -0.3] }, face: { eyes: 'wide', mouth: 'o' }, lean: -0.05 }, t);
        light(c, 'cold', t, 0.6);
      } };
  },
  // extreme close-up of a wall clock, ticking (red pulse). p.h, p.m
  clock(p) {
    return { cam: [540, 820], zoom: 0.16, note: 'clock', cues: [[0.1, 'tock'], [1.0, 'tock'], [1.9, 'tock'], [2.8, 'tock']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#2a1212'], [1, '#0a0406']]));
        const cx = 540, cy = 820, R = 420; c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50; circle(c, cx, cy, R + 40); c.fillStyle = '#5a3a2a'; c.fill(); c.restore(); circle(c, cx, cy, R + 40); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
        circle(c, cx, cy, R); fillStroke(c, '#efe8d6', 8);
        for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; const l = i % 5 ? 18 : 46; line(c, cx + Math.sin(a) * (R - 20), cy - Math.cos(a) * (R - 20), cx + Math.sin(a) * (R - 20 - l), cy - Math.cos(a) * (R - 20 - l), i % 5 ? 4 : 10); }
        for (let n = 1; n <= 12; n++) { const a = n / 12 * TAU; text(c, String(n), cx + Math.sin(a) * (R - 100), cy - Math.cos(a) * (R - 100), 64, INK); }
        const H = p.h ?? 6, M = (p.m ?? 50) + Math.floor(lt) / 60, sec = Math.floor(lt * 1) % 60 + 12;
        const hand = (a, l, w, col) => line(c, cx - Math.sin(a) * 40, cy + Math.cos(a) * 40, cx + Math.sin(a) * l, cy - Math.cos(a) * l, w, col);
        hand((H + M / 60) / 12 * TAU, R * 0.5, 22, INK); hand(M / 60 * TAU, R * 0.78, 14, INK); hand(sec / 60 * TAU, R * 0.86, 6, '#c4142a'); circle(c, cx, cy, 24); c.fillStyle = '#c4142a'; c.fill();
        light(c, 'red', t, 0.6);
      } };
  },
  // a lit room; the bulb flickers on "at" and everything goes black (hold)
  blackout(p, { at }) {
    const ta = at(p.at, 1.0);
    return { cam: [540, 820], zoom: 0.06, note: 'blackout', cues: [[ta, 'slam']],
      draw(c, lt, d, t) {
        const off = lt > ta + 0.25, flick = lt > ta - 0.5 && lt < ta + 0.25 && Math.sin(lt * 70) > 0.3;
        if (off) { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#04040a'], [1, '#000']])); dust(c, t, 15, 'rgba(150,170,255,A)'); return; }
        interior(c, true, t);
        line(c, 540, 0, 540, 300, 4); circle(c, 540, 340, 46); c.fillStyle = flick ? '#555' : '#fff3c0'; c.fill(); if (!flick) addGlow(c, 540, 340, 700, 'rgba(255,220,150,A)', 0.6);
        drawChar(c, 'chacha', 330, 1240, 520, { face: { eyes: 'wide', mouth: 'o', look: [0, -1] }, arms: { L: [0.4, -0.2], R: [0.4, -0.2] } }, t);
        hero(c, 760, 1250, 540, { flip: -1, face: { eyes: 'wide', mouth: 'o', look: [0, -1] }, arms: { L: [0.4, -0.2], R: [0.4, -0.2] } }, t);
        if (flick) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, 1080, 1920); }
        light(c, 'warm', t, 0.7);
      } };
  },
  // pitch dark; the phone buzzes and lights his face; a message from "मैं" appears on "at" (p.msg)
  phone(p, { at }) {
    const ta = at(p.at, 1.0);
    return { cam: [540, 860], zoom: 0.1, note: 'phone', cues: [[0.15, 'alarm', { dur: 0.8 }], [ta, 'slam']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, '#020205');
        const s = 1500, hx = 540, hy = 760; const vib = lt < 0.9 ? Math.sin(lt * 90) * 6 : 0;
        drawChar(c, 'hero', hx, hy + 0.765 * s, s, { face: { eyes: 'wide', mouth: lt > ta ? 'o' : 'flat', browUp: lt > ta ? 1.5 : 0.6, look: [0, 1] }, arms: { L: [0.2, -0.05], R: [0.2, -0.05] }, shadow: false }, t);
        light(c, 'phone', t, 1);
        c.save(); c.translate(540 + vib, 1230); c.rotate(-0.04); rrect(c, -270, -300, 540, 600, 50); fillStroke(c, '#101014', 10); rrect(c, -245, -275, 490, 550, 36); c.fillStyle = '#eef6ff'; c.fill();
        rrect(c, -245, -275, 490, 110, [36, 36, 0, 0]); c.fillStyle = '#2a8a5a'; c.fill(); circle(c, -175, -220, 36); fillStroke(c, '#f2b52a', 4);
        c.save(); c.beginPath(); c.arc(-175, -220, 36, 0, TAU); c.clip(); drawStick(c, { ...HERO, x: -175, y: -220 + 0.765 * 150 + 10, s: 150, shadow: false }); c.restore();
        text(c, p.sender || 'मैं', -110, -222, 44, '#fff', INK, 0, 'Poppins', 700, 'left');
        if (lt > ta) { const k = backOut(cl((lt - ta) / 0.3)); c.save(); c.translate(-210, -120); c.scale(k, k); c.font = '700 40px Poppins'; const lines = (p.msg || 'चाचा पर भरोसा मत करना।').split('|'); const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 60; rrect(c, 0, 0, w, 40 + lines.length * 56, 22); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#c8d8e8'; c.stroke(); lines.forEach((l, i) => text(c, l, 30, 50 + i * 56, 40, '#101014', INK, 0, 'Poppins', 700, 'left')); c.restore(); }
        else { for (let i = 0; i < 3; i++) { circle(c, -180 + i * 40, -80, 12 * (0.6 + 0.4 * Math.sin(t * 8 + i))); c.fillStyle = '#9aa0aa'; c.fill(); } }
        c.restore(); addGlow(c, 540, 1230, 700, 'rgba(210,240,255,A)', 0.35);
      } };
  },
  // cinematic end card: eyes close-up, the question, "part 2" follow
  endq(p) {
    return { cam: [540, 900], zoom: 0.08, note: 'endq', cues: [[0.2, 'boing']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, '#030308');
        const s = 4200; drawChar(c, 'hero', 540, 1060 + 0.765 * s, s, { face: { eyes: 'wide', mouth: 'flat', browUp: 0.8, look: [Math.sin(t * 0.5) * 0.3, 0] }, shadow: false }, t);
        light(c, 'cold', t, 1);
        const k = pop(lt, 0.2); c.save(); c.translate(540, 470); c.scale(k, k); text(c, p.question || 'तुम किस पर भरोसा करते?', 0, 0, 64, '#fff', INK, 14); text(c, p.question || 'तुम किस पर भरोसा करते?', 0, 0, 64, '#fff'); text(c, p.sub || 'माँ… चाचा… या खुद पर?', 0, 90, 52, '#ffd43b', INK, 12); text(c, p.sub || 'माँ… चाचा… या खुद पर?', 0, 90, 52, '#ffd43b'); c.restore();
        chip(c, 540, 1560, p.follow || 'भाग 2 के लिए FOLLOW करो', '#c4142a', '#fff', 46, pop(lt, 0.8));
      } };
  },
  // morning bedroom: hero wakes up. p.at = the reaction word. p.mom: mom at the door (shout | scared). p.invisible after the word.
  wake(p, { at }) {
    const ta = at(p.at, 0.8);
    return { cam: [540, 860], zoom: 0.06, note: 'wake', cues: [[0.15, 'tock'], [ta, p.mom ? 'boing' : 'pop']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#ffe8c8'], [1, '#f6d2a8']]));
        c.save(); rrect(c, 600, 380, 400, 480, 10); c.clip(); fillG(c, 600, 380, 400, 480, lg(c, 380, 860, [[0, '#7fd0ff'], [1, '#ffe2a0']])); circle(c, 900, 480, 60); c.fillStyle = '#fff3b0'; c.fill(); addGlow(c, 900, 480, 180, 'rgba(255,240,170,A)', 0.6); skyline(c, 860, 220, '#c9a8b8', '#fff', 6, 60, 120, 0.1); c.restore();
        rrect(c, 600, 380, 400, 480, 10); c.lineWidth = 14; c.strokeStyle = '#fff'; c.stroke(); line(c, 800, 380, 800, 860, 10, '#fff');
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,230,160,.18)'; c.beginPath(); c.moveTo(600, 400); c.lineTo(1000, 400); c.lineTo(700, 1300); c.lineTo(150, 1300); c.closePath(); c.fill(); c.restore();
        rrect(c, 70, 520, 240, 300, 10); fillStroke(c, '#fff', 6); rrect(c, 95, 545, 190, 250, 6); fillStroke(c, p.mirror ? '#cfe8f6' : '#2f63c9', 5); if (!p.mirror) { circle(c, 190, 640, 50); c.fillStyle = '#ffe14d'; c.fill(); }
        floor(c, 1080, '#c98a5a', '#8a5a3a');
        rrect(c, 120, 960, 840, 180, 20); fillStroke(c, '#7a4bc4', 6); rrect(c, 140, 900, 800, 120, 26); fillStroke(c, '#fff', 6); rrect(c, 160, 880, 180, 80, 30); fillStroke(c, '#f6f1e8', 5);
        c.save(); c.translate(860, 1020); circle(c, 0, -60, 50); fillStroke(c, '#e0392f', 6); circle(c, 0, -60, 38); fillStroke(c, '#fff', 4); line(c, 0, -60, 0, -86, 5); line(c, 0, -60, 16, -60, 5); if (lt < 0.8) { const w = Math.sin(lt * 60) * 6; line(c, -46 + w, -110, -26 + w, -96, 5); line(c, 46 - w, -110, 26 - w, -96, 5); } c.restore();
        const up = lt > ta, inv = p.invisible && up;
        hero(c, 480, 1180, 560, { invisible: inv, arms: up ? { L: [2.6, 0.3], R: [2.4, 0.4] } : { L: [2.9, -0.4], R: [2.9, -0.4] }, legs: { L: [1.3, -1.3], R: [1.2, -1.4] }, face: up ? { eyes: 'wide', mouth: 'o', browUp: 1.3 } : { eyes: 'half', mouth: 'o' } }, t);
        if (!up) text(c, 'z z Z', 640, 640 - (lt * 40) % 60, 50, '#7a6a88');
        if (p.mom && lt > ta - 0.2) { const k = pop(lt, ta - 0.2); c.save(); c.translate(lerp(1200, 900, k), 0); drawStick(c, { x: 0, y: 1230, s: 520, flip: -1, cols: ['#7a4bc4', '#e0392f'], hat: 'none', belt: false, arms: p.mom === 'scared' ? { L: [2.6, 0.3], R: [2.6, 0.3] } : { L: [0.9, -2.2], R: [2.2, -0.4] }, face: p.mom === 'scared' ? { eyes: 'wide', mouth: 'o', browUp: 1.6 } : { eyes: 'normal', mouth: 'teeth', browAng: -0.4 } }); const hy = 1230 - 0.765 * 520; circle(c, 0, hy - 0.2 * 520, 36); fillStroke(c, '#2a1d1a', 6); c.restore();
          if (p.bubble) chip(c, 700, 520, p.bubble, '#fff', INK, 50, pop(lt, ta)); }
      } };
  },
  // city street. p.mode: busy | empty | night. p.invisible hero. p.at = reaction word. p.text = a chip.
  street(p, { at }) {
    const ta = at(p.at, 1.0), mode = p.mode || 'busy';
    return { cam: [540, 880], zoom: 0.06, note: 'street ' + mode, cues: [[ta, mode === 'busy' ? 'pop' : 'sparkle']],
      draw(c, lt, d, t) {
        const night = mode === 'night';
        if (night) { fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1200, [[0, '#0b1230'], [1, '#2a1f4a']])); stars(c, 120, 1000, 3, t); circle(c, 860, 470, 46); c.fillStyle = '#fff6d8'; c.fill(); addGlow(c, 860, 470, 180, 'rgba(255,240,200,A)', 0.4); }
        else cityDay(c, t, mode === 'empty' ? '#6a9ac8' : '#2a7ad8', mode === 'empty' ? '#e8e0d0' : '#bfe6ff');
        skyline(c, 1000, 520, night ? '#1a1636' : '#9aa8c8', night ? (p.lights && lt > ta ? '#ffd27a' : null) : '#e8f6ff', 13, 90, 180, night ? 0.5 : 0.3);
        // shops row
        for (let i = 0; i < 4; i++) { const x = 20 + i * 265; rrect(c, x, 760, 245, 300, 8); fillStroke(c, ['#f6e7c8', '#d9e8f0', '#f6d8e0', '#e0f0d8'][i], 5); for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fff' : ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a'][i]; c.fillRect(x + k * 41, 760, 41, 50); } rrect(c, x + 30, 840, 185, 220, 6); fillStroke(c, night ? '#2a2440' : mode === 'empty' ? '#8a8a90' : '#bfe3f5', 5); if (mode === 'empty') for (let k = 0; k < 6; k++) line(c, x + 30, 860 + k * 34, x + 215, 860 + k * 34, 4, 'rgba(0,0,0,.25)'); }
        fillG(c, 0, 1060, 1080, 860, lg(c, 1060, 1920, [[0, night ? '#2a2836' : '#6a6870'], [1, night ? '#14121c' : '#3a3842']])); for (let i = 0; i < 6; i++) { rrect(c, 40 + i * 190, 1300, 110, 16, 4); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); }
        // street lights
        for (const x of [180, 900]) { line(c, x, 1080, x, 640, 10, '#3a3842'); line(c, x, 640, x + (x < 540 ? 60 : -60), 620, 8, '#3a3842'); if (night && (!p.lights || lt > ta)) addGlow(c, x + (x < 540 ? 60 : -60), 630, 260, 'rgba(255,220,140,A)', 0.55); }
        if (mode === 'busy') { const R = rng(5); for (let i = 0; i < 12; i++) { const x = (R() * 1300 + t * (40 + R() * 60) * (i % 2 ? 1 : -1)) % 1300 - 100; tiny(c, (x + 1300) % 1300 - 100, 1110 + (i % 3) * 25, 1.4, ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a', '#7a4bc4', '#ff6f91'][i % 6], p.cheer && lt > ta, t); } }
        if (mode === 'empty') { for (let i = 0; i < 3; i++) { c.save(); c.translate(150 + i * 350, 1200 + i * 30); rrect(c, -90, -60, 180, 60, 18); fillStroke(c, ['#2f63c9', '#e0392f', '#3fa35b'][i], 5); circle(c, -50, 0, 20); fillStroke(c, '#222', 4); circle(c, 50, 0, 20); fillStroke(c, '#222', 4); c.restore(); } const px = (t * 120) % 1300 - 100; c.save(); c.translate(px, 1240 - Math.abs(Math.sin(t * 4)) * 30); c.rotate(t * 3); rrect(c, -30, -22, 60, 44, 6); fillStroke(c, '#fff', 3); c.restore(); }
        const k = lt > ta;
        hero(c, 540, 1250, 540, { invisible: p.invisible, arms: k && p.react !== 'calm' ? (p.react === 'sad' ? { L: [0.15, -0.05], R: [0.15, -0.05] } : { L: [2.5, 0.4], R: [2.4, 0.5] }) : { L: [0.4, -0.2], R: [0.4, -0.2] }, face: k ? (p.react === 'sad' ? { eyes: 'half', mouth: 'frown' } : p.react === 'calm' ? { eyes: 'happy', mouth: 'smile' } : { eyes: 'wide', mouth: p.react === 'happy' ? 'grin' : 'o', browUp: 1.2 }) : { eyes: 'normal', mouth: 'smile', look: [Math.sin(t), 0] }, blush: p.react === 'happy' && k, headTilt: p.react === 'sad' ? 0.2 : 0 }, t);
        if (p.text) chip(c, 540, 560, p.text, '#fff', INK, 56, pop(lt, ta));
        if (p.bike && lt > ta - 0.6) { const bx = lerp(1300, 700, cl((lt - ta + 0.6) / 0.6)); c.save(); c.translate(bx, 1180); circle(c, -60, 0, 34); fillStroke(c, '#222', 6); circle(c, 60, 0, 34); fillStroke(c, '#222', 6); line(c, -60, 0, 0, -50, 8); line(c, 0, -50, 60, 0, 8); line(c, 0, -50, 40, -80, 8); tiny(c, 0, -40, 1.6, '#e0392f', false, t); c.restore(); if (lt > ta) burst(c, 700, 1100, 70, 10, '#ffe14d', 3); }
        if (night) grade(c, '#2a3aaa', 0.25);
      } };
  },
  // TV news: an anchor, a red BREAKING band with p.headline (pops on p.at), a ticker
  news(p, { at }) {
    const ta = at(p.at, 0.4);
    return { cam: [540, 820], zoom: 0.05, note: 'news', cues: [[ta, 'slam'], [ta + 0.1, 'alarm', { dur: 1 }]],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#2a2a3a'], [1, '#151520']]));
        rrect(c, 50, 400, 980, 760, 26); fillStroke(c, '#111', 12, '#3a3a4a');
        c.save(); rrect(c, 70, 420, 940, 720, 16); c.clip(); fillG(c, 70, 420, 940, 720, lg(c, 420, 1140, [[0, '#1a3a8a'], [1, '#2a62c8']])); rays(c, 540, 700, 'rgba(255,255,255,.06)', 16, t * 0.1); skyline(c, 1000, 300, '#13307a', '#7fb0ff', 4, 60, 140, 0.3);
        rrect(c, 280, 860, 520, 180, 10); fillStroke(c, '#c9ced6', 5);
        drawStick(c, { x: 540, y: 1020, s: 380, cols: ['#2a3f8f', '#2a3f8f'], hat: 'none', belt: false, arms: { L: [0.6, -1.2], R: [0.6, -1.2] }, face: { eyes: 'normal', mouth: Math.sin(t * 14) > 0 ? 'o' : 'smile' }, shadow: false });
        const k = pop(lt, ta, 0.25); if (k > 0) { c.save(); c.translate(540, 1040); c.scale(1, k); rrect(c, -470, -60, 940, 120, 6); fillStroke(c, '#e0392f', 5); text(c, p.headline || 'BREAKING', 0, 4, 50, '#fff'); c.restore(); rrect(c, 90, 440, 200, 60, 8); fillStroke(c, '#e0392f', 4); text(c, 'BREAKING', 190, 472, 30, '#fff'); }
        c.fillStyle = '#ffd43b'; c.fillRect(70, 1100, 940, 40); c.fillStyle = INK; c.font = '700 26px Poppins'; c.textAlign = 'left'; c.textBaseline = 'middle'; const tk = (p.ticker || 'LIVE • LIVE • LIVE • ') .repeat(4); c.fillText(tk, 70 - (t * 120) % 600, 1121);
        c.restore();
        if (lt > ta && Math.sin(t * 10) > 0) { circle(c, 980, 380, 16); c.fillStyle = '#e0392f'; c.fill(); }
      } };
  },
  // a big office: desk, phones, a pile of files that grows on p.at, optional speech bubble from an officer (p.bubble on p.bubble_at)
  office(p, { at }) {
    const ta = at(p.at, 0.6), tb = at(p.bubble_at, null);
    return { cam: [540, 860], zoom: 0.06, note: 'office', cues: [[ta, 'thud'], ...(tb != null ? [[tb, 'pop']] : []), ...(p.ring ? [[0.2, 'alarm', { dur: 2 }]] : [])],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#e8dcc8'], [1, '#c9b89a']]));
        for (let i = 0; i < 9; i++) line(c, i * 130, 330, i * 130, 1080, 3, 'rgba(120,90,60,.15)');
        c.save(); rrect(c, 640, 400, 360, 440, 10); c.clip(); fillG(c, 640, 400, 360, 440, lg(c, 400, 840, [[0, '#7fd0ff'], [1, '#d9f2ff']])); skyline(c, 840, 260, '#9aa8c8', '#fff', 8, 50, 110, 0.2); c.restore(); rrect(c, 640, 400, 360, 440, 10); c.lineWidth = 14; c.strokeStyle = '#8a5a3a'; c.stroke();
        rrect(c, 90, 420, 420, 280, 10); fillStroke(c, '#5a3a2a', 6); for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { rrect(c, 110 + q * 64, 440 + r * 86, 50, 72, 4); fillStroke(c, ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a'][(r + q) % 4], 3); }
        floor(c, 1080, '#8a5a3a', '#5a3a2a');
        const n = Math.floor(3 + cl((lt - ta) / 1.2) * (p.files || 14));
        hero(c, 540, 1180, 520, { cols: p.suit ? ['#2a3f8f', '#2a3f8f'] : HERO.cols, arms: { L: [0.8, -1.6], R: p.ring && Math.sin(t * 2) > 0 ? { ik: [0.2, -0.72] } : [0.8, -1.6] }, face: lt > ta ? { eyes: p.tired ? 'half' : 'wide', mouth: p.tired ? 'frown' : 'o', browUp: p.tired ? 0 : 1.2 } : { eyes: 'happy', mouth: 'grin' } }, t);
        rrect(c, 120, 1040, 840, 60, 10); fillStroke(c, '#a8673a', 7); rrect(c, 160, 1100, 760, 200, 8); fillStroke(c, '#8a4f24', 7);
        for (let i = 0; i < n; i++) { const st = i % 2 ? 1 : -1, col = Math.floor(i / 2); const x = 540 + st * (200 + (col % 2) * 60), y = 1030 - Math.floor(col / 2) * 34 - (col % 2) * 10; rrect(c, x - 80, y - 30, 160, 30, 4); fillStroke(c, ['#f6e7b0', '#fff', '#e8d8c0'][i % 3], 3); }
        if (p.name) { rrect(c, 420, 990, 240, 50, 8); fillStroke(c, '#2a2230', 4); text(c, p.name, 540, 1016, 28, '#f2c230'); }
        if (p.ring) { c.save(); c.translate(860, 1000); rrect(c, -50, -30, 100, 40, 8); fillStroke(c, '#e0392f', 4); if (Math.sin(t * 30) > 0) { line(c, -60, -50, -70, -70, 5); line(c, 60, -50, 70, -70, 5); } c.restore(); }
        if (tb != null && lt > tb) { const k = pop(lt, tb); drawStick(c, { x: 920, y: 1230, s: 380, flip: -1, cols: ['#3a3a4a', '#f6f1e8'], hat: 'none', belt: false, arms: { L: [0.3, -0.1], R: [1.2, -0.6] }, face: { eyes: 'half', mouth: 'flat' } }); c.save(); c.translate(700, 520); c.scale(k, k); c.font = '700 44px Poppins'; const w = Math.min(900, c.measureText(p.bubble).width + 70); rrect(c, -w / 2, -60, w, 120, 30); fillStroke(c, '#fff', 6); c.beginPath(); c.moveTo(100, 55); c.lineTo(170, 120); c.lineTo(160, 55); fillStroke(c, '#fff', 6); text(c, p.bubble, 0, 3, 44, INK); c.restore(); }
      } };
  },
  // press conference: podium, mics, camera flashes, reporters
  press(p, { at }) {
    const ta = at(p.at, 0.5);
    return { cam: [540, 880], zoom: 0.07, note: 'press', cues: [[ta, 'pop'], [ta + 0.3, 'pop'], [ta + 0.5, 'pop']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#2a3f8f'], [1, '#1a2050']])); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(i * 135, 330, 135, 900); }
        hero(c, 540, 1080, 460, { cols: p.suit ? ['#2a3f8f', '#2a3f8f'] : HERO.cols, arms: { L: [0.9, -1.4], R: [1.6 + Math.sin(t * 5) * 0.3, -0.4] }, face: { eyes: lt > ta ? 'wide' : 'normal', mouth: Math.sin(t * 12) > 0 ? 'o' : 'smile', browUp: 0.8 } }, t);
        rrect(c, 360, 900, 360, 320, 14); fillStroke(c, '#8a4f24', 7); circle(c, 540, 1010, 50); fillStroke(c, '#f2c230', 5);
        for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; line(c, 540 + Math.sin(a) * 160, 980, 540 + Math.sin(a) * 60, 830, 8, '#2a2a30'); circle(c, 540 + Math.sin(a) * 60, 822, 18); fillStroke(c, ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a', '#7a4bc4'][i], 4); }
        fillG(c, 0, 1180, 1080, 740, lg(c, 1180, 1920, [[0, '#14183a'], [1, '#0a0c20']]));
        const R = rng(7); for (let i = 0; i < 14; i++) { const x = 40 + i * 76 + R() * 20, y = 1260 + (i % 2) * 50; tiny(c, x, y, 1.6, ['#3a3a4a', '#5a5a6a', '#2a3f8f'][i % 3], false, t); if (i % 3 === 0) { rrect(c, x - 24, y - 150, 48, 34, 6); fillStroke(c, '#222', 3); } }
        for (let i = 0; i < 6; i++) { const ph = (t * 2.3 + i * 0.37) % 1; if (lt > ta && ph < 0.08) { const R2 = rng(i + Math.floor(t * 2.3)); addGlow(c, 80 + R2() * 920, 1120 + R2() * 120, 160, 'rgba(255,255,255,A)', 0.9); } }
        if (p.text) chip(c, 540, 520, p.text, '#fff', INK, 56, pop(lt, ta));
      } };
  },
  // last ₹1 race to the kirana shop before midnight; toffee on its word
  race(p, { at }) {
    const tc = at(p.coin_at, 0.8), tt = at(p.at, 1.8);
    return { cam: [600, 880], zoom: 0.06, note: 'race', cues: [[0.1, 'tock'], [0.6, 'tock'], [tc, 'pop'], [tt, 'sparkle'], [tt + 0.2, 'boing']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1200, [[0, '#0e1a3a'], [1, '#3a2a5a']])); stars(c, 60, 900, 12, t);
        circle(c, 160, 480, 46); c.fillStyle = '#fff6d8'; c.fill(); addGlow(c, 160, 480, 160, 'rgba(255,240,200,A)', 0.4);
        skyline(c, 1100, 300, '#1c1738', '#ffd27a', 5, 60, 140, 0.25);
        fillG(c, 0, 1100, 1080, 820, lg(c, 1100, 1920, [[0, '#4a3a4a'], [1, '#22182a']]));
        for (const x of [120, 470]) { line(c, x, 1120, x, 520, 12, '#2a2230'); } c.beginPath(); c.moveTo(-20, 540); c.quadraticCurveTo(300, 600, 470, 530); c.quadraticCurveTo(800, 600, 1100, 540); c.lineWidth = 3; c.strokeStyle = '#2a2230'; c.stroke();
        rrect(c, 560, 520, 520, 700, 8); fillStroke(c, '#7a3a2a', 7); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff' : '#e0392f'; c.fillRect(544 + i * 62, 520, 62, 92); } line(c, 540, 612, 1100, 612, 6);
        rrect(c, 600, 630, 440, 80, 10); fillStroke(c, '#ffe14d', 6); text(c, 'किराना स्टोर', 820, 672, 50, INK);
        addGlow(c, 820, 900, 360, 'rgba(255,200,120,A)', 0.4);
        for (let r = 0; r < 2; r++) { rrect(c, 590, 860 + r * 130, 460, 14, 4); fillStroke(c, '#5a2a1a', 4); for (let i = 0; i < 6; i++) { const x = 625 + i * 75, y = 860 + r * 130; rrect(c, x - 26, y - 84, 52, 84, 10); fillStroke(c, 'rgba(220,240,255,.6)', 4); for (let q = 0; q < 6; q++) { circle(c, x - 14 + (q % 3) * 14, y - 18 - Math.floor(q / 3) * 22, 8); c.fillStyle = ['#ff6f91', '#f2b52a', '#3fa35b', '#2f63c9'][(i + q) % 4]; c.fill(); } } }
        rrect(c, 520, 1060, 560, 200, 10); fillStroke(c, '#a8673a', 7);
        drawStick(c, { x: 900, y: 1060, s: 360, flip: -1, cols: ['#f6f1e8', '#e0392f'], hat: 'none', belt: false, arms: { L: [0.3, -0.1], R: lt > tt - 0.3 ? [1.4, -0.2] : [0.3, -0.1] }, face: { eyes: lt > tt ? 'happy' : 'half', mouth: 'smile' }, shadow: false });
        // clock 11:58 → 11:59
        c.save(); c.translate(260, 760); circle(c, 0, 0, 110); fillStroke(c, '#fff', 8); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU); line(c, 0, -92, 0, -78, 6); c.restore(); } const mm = 58 + cl(lt / d) * 1.8; c.save(); c.rotate((11 + mm / 60) / 12 * TAU); line(c, 0, 8, 0, -56, 12); c.restore(); c.save(); c.rotate(mm / 60 * TAU); line(c, 0, 8, 0, -84, 8, '#e0392f'); c.restore(); c.restore();
        // hero runs in, slams the coin
        const run = cl(lt / Math.max(0.3, tc)), hx = lerp(-150, 360, easeOut(run)), ph = lt * 20;
        const running = lt < tc;
        hero(c, hx, 1250, 560, running ? { arms: { L: [Math.sin(ph) * 1.2, -0.8], R: [-Math.sin(ph) * 1.2, -0.8] }, legs: { L: [Math.sin(ph) * 0.7, -0.4], R: [-Math.sin(ph) * 0.7, -0.4] }, lean: 0.25, face: { eyes: 'wide', mouth: 'teeth' } } : { arms: { L: [0.3, -0.1], R: { ik: [0.5, -0.31] } }, face: lt > tt ? { eyes: 'happy', mouth: 'grin' } : { eyes: 'wide', mouth: 'o' }, blush: lt > tt }, t);
        if (running) for (let i = 0; i < 4; i++) line(c, hx - 200 - i * 40, 1000 + i * 50, hx - 120 - i * 40, 1000 + i * 50, 6, 'rgba(255,255,255,.4)');
        if (lt > tc) { const k = cl((lt - tc) / 0.2); ellipse(c, 640, 1062, 26, 10); fillStroke(c, '#f2c230', 4); addGlow(c, 640, 1060, 70, 'rgba(255,220,120,A)', 0.6 * k); if (lt < tc + 0.4) burst(c, 640, 1050, 60 * (1 - (lt - tc) / 0.4) + 20, 10, '#ffe14d', 3); }
        else coin(c, hx + 120, 940, 36, t);
        const tk = pop(lt, tt, 0.4); if (tk > 0) { c.save(); c.translate(760, 930); c.rotate(-0.2 + Math.sin(t * 4) * 0.1); c.scale(tk * 1.2, tk * 1.2); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 30, 0); c.lineTo(sd * 62, -22); c.lineTo(sd * 62, 22); c.closePath(); fillStroke(c, '#ff6f91', 4); } ellipse(c, 0, 0, 38, 26); fillStroke(c, '#ff6f91', 4); ellipse(c, -8, -8, 14, 5, -0.3); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); c.restore(); }
        if (lt > tt + 0.3) { confetti(c, lt - tt, 80, 5); const k = pop(lt, tt + 0.5, 0.4); c.save(); c.translate(540, 460); c.scale(k, k); c.rotate(-0.05); text(c, p.banner || 'खत्म!', 0, 0, 110, '#fff', INK, 18); text(c, p.banner || 'खत्म!', 0, 0, 110, '#fff'); c.restore(); }
      } };
  },
  // end card: question + follow
  endcard(p) {
    return { cam: [540, 900], zoom: 0.04, note: 'endcard', cues: [[0.2, 'pop'], [0.7, 'boing']],
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, '#ffcf3a'], [1, '#ff8a3d']])); rays(c, 540, 760, 'rgba(255,255,255,.18)', 18, t * 0.1);
        const k = pop(lt, 0.15); c.save(); c.translate(540, 560); c.scale(k, k); rrect(c, -440, -130, 880, 260, 40); fillStroke(c, '#fff', 8); text(c, p.question || 'तुम क्या खरीदते?', 0, -30, 60, INK); text(c, p.sub || 'कमेंट में बताओ 👇', 0, 52, 46, '#e0392f'); c.restore();
        hero(c, 540, 1235, 520, { arms: { L: [0.4, -0.2], R: [2.5 + Math.sin(t * 9) * 0.3, 0.3] }, face: { eyes: 'happy', mouth: 'grin' }, blush: true }, t);
        const f = pop(lt, 0.7); chip(c, 540, 1520, p.follow || 'FOLLOW करो', '#e0392f', '#fff', 54, f);
      } };
  },
  // thumbnail (rendered with ?cover=1)
  cover(p, { script }) {
    const base = p.scene ? SCENES[p.scene](p.params || {}, { at: () => null, line: 0, st: 0, script }) : null;
    return { cam: [540, 900], zoom: 0, note: 'cover',
      draw(c, lt, d, t) {
        if (base) base.draw(c, p.at ?? 2, 4, p.at ?? 2);
        else { nightRoom(c, 0.4);
        const R = rng(14); for (let i = 0; i < 14; i++) note(c, 80 + R() * 920, 420 + R() * 700, 120 + R() * 60, (R() - 0.5) * 1.6, 0.95);
        hero(c, 540, 1500, 700, { arms: { L: [2.5, 0.4], R: [2.4, 0.5] }, face: { eyes: 'wide', mouth: 'grin', browUp: 1.2 }, blush: true }, 0.4); }
        c.save(); c.translate(540, 330); c.rotate(-0.04); text(c, p.title || script.cover?.title || 'WHAT IF?', 0, 0, 120, '#ffd43b', INK, 22); text(c, p.title || 'WHAT IF?', 0, 0, 120, '#ffd43b'); c.restore();
        if (p.sub) { c.save(); c.translate(540, 470); text(c, p.sub, 0, 0, 70, '#fff', INK, 16); text(c, p.sub, 0, 0, 70, '#fff'); c.restore(); }
      } };
  },
  // generic: hero close-up on rays (fallback / filler)
  talk(p) {
    return { cam: [540, 900], zoom: 0.05, note: 'talk',
      draw(c, lt, d, t) {
        fillG(c, 0, 0, 1080, 1920, lg(c, 0, 1920, [[0, p.top || '#7fd0ff'], [1, p.bot || '#d9f2ff']])); rays(c, 540, 700, 'rgba(255,255,255,.2)', 16, t * 0.1);
        hero(c, 540, 1240, 640, { arms: { L: [0.4, -0.2], R: [1.2 + Math.sin(t * 6) * 0.2, -0.6] }, face: { eyes: p.eyes || 'normal', mouth: Math.sin(t * 14) > 0 ? 'o' : 'smile' } }, t);
        if (p.text) chip(c, 540, 520, p.text, '#fff', INK, 60, pop(lt, 0.1));
      } };
  },
};
