// The balance counter at the top: starts at script.balance (rupees) and rolls down on every "spend" event.
// money = { start, events: [{ t, amount }] }. Turns red while dropping, green at ₹0.
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const eo = (x) => 1 - Math.pow(1 - x, 3);
export const inr = (n) => '₹' + Math.max(0, Math.round(n)).toLocaleString('en-IN');

export function balanceAt(money, t) {
  let v = money.start;
  for (const e of money.events) v -= e.amount * eo(cl((t - e.t) / 0.7));
  return Math.max(0, Math.round(v));
}

export function drawCounter(ctx, t, money) {
  if (!money || money.start == null) return;
  const a = cl((t - 0.15) / 0.25); if (a <= 0) return;
  const v = balanceAt(money, t), label = inr(v);
  const last = money.events.filter((e) => t >= e.t).pop(), hit = last ? Math.max(0, 1 - (t - last.t) / 0.8) : 0;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(540, 270); const sc = 1 + 0.12 * hit * hit; ctx.scale(sc, sc);
  ctx.font = '700 64px Poppins'; const w = Math.max(560, ctx.measureText(label).width + 120);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 22;
  rrect(ctx, -w / 2, -62, w, 124, 62); fillStroke(ctx, v === 0 ? '#3fa35b' : hit > 0.05 ? '#e0392f' : '#1e1a20', 6, '#fff');
  ctx.shadowColor = 'transparent';
  text(ctx, label, 0, 4, 64, '#fff');
  text(ctx, 'बैलेंस', 0, -92, 38, '#fff', INK, 9); text(ctx, 'बैलेंस', 0, -92, 38, '#fff');
  if (last && hit > 0) {     // the amount flies off under the counter
    const k = 1 - hit, y = 100 + k * 60;
    ctx.globalAlpha = a * Math.min(1, hit * 2);
    text(ctx, '−' + inr(last.amount), 0, y, 46, '#ff6a5a', INK, 10); text(ctx, '−' + inr(last.amount), 0, y, 46, '#ff6a5a');
  }
  ctx.restore();
}
