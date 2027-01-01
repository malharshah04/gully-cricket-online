// The computer player. It uses the same controls as a person: it aims, it times, it misses.
import { play, delivery, LEVELS, SWING, BOWLS, rng, clamp } from './sim.js';
import { PLACES } from './places.js';

const gauss = r => Math.sqrt(-2 * Math.log(1 - r() * 0.9999)) * Math.cos(6.2832 * r());
const pick = (r, a) => a[Math.floor(r() * a.length)];

export function botShot(ctx, bowl, lv, rogue, need = 0) {
  const r = rng(ctx.seed ^ 0xb07), L = LEVELS[lv], d = delivery(ctx, bowl), ideal = d.tc - SWING;
  const wild = rogue && r() < 0.6;
  const err = gauss(r) * L.err * (wild ? 1.25 : 1);
  if (!wild && Math.abs(d.at.p[0]) > 1 && r() < (lv === 'easy' ? 0.4 : 0.9)) return { kind: null, angle: 0, t: null };
  if (wild) return { kind: pick(r, ['loft', 'heli', 'scoop', 'switch', 'heli']), angle: -80 + r() * 160, t: ideal + err, risk: r() < 0.5 };
  // Look at a few shots and take the best. A better bot looks at more of them.
  const tries = { easy: 1, medium: 4, hard: 10 }[lv], kinds = need > 9 ? ['loft', 'loft', 'heli', 'ground'] : d.yorker ? ['ground', 'block', 'heli'] : lv === 'easy' ? ['ground', 'ground', 'loft', 'block'] : ['ground', 'ground', 'ground', 'loft', 'switch'];
  let best = null;
  for (let i = 0; i < tries; i++) {
    const s = { kind: pick(r, kinds), angle: clamp((d.at.p[0] > 0.1 ? 1 : d.at.p[0] < -0.1 ? -1.3 : 0) * (PLACES[ctx.place].aim || 38) * 0.6 + gauss(r) * (PLACES[ctx.place].aim || 38), -95, 95), t: ideal, risk: false };
    let val = 0; for (let k = 0; k < (lv === 'hard' ? 2 : 1); k++) { const o = play({ ...ctx, seed: ctx.seed + 77 + k * 31 }, bowl, { ...s, t: ideal + (k ? 0.03 : 0) }); val += o.runs - (o.out || o.saved ? 7 : 0); }
    if (!best || val > best.val) best = { s, val };
  }
  return { ...best.s, t: ideal + err, risk: r() < (lv === 'hard' ? 0.12 : 0.05) };
}

export function botBowl(seed, lv, rogue, pro) {
  const r = rng(seed ^ 0x77), L = LEVELS[lv];
  let type = pick(r, lv === 'easy' ? ['pace', 'pace', 'off', 'slower'] : lv === 'medium' ? ['pace', 'pace', 'swing', 'off', 'leg', 'slower'] : ['pace', 'swing', 'swing', 'yorker', 'googly', 'leg', 'bouncer', 'slower']);
  const wild = rogue && r() < 0.55;
  if (wild) type = pick(r, ['bouncer', 'yorker', 'googly', 'bouncer', 'swing']);
  const b = { type, tx: (lv === 'easy' ? 0.05 : 0.12) + gauss(r) * 0.16, tz: BOWLS[type].tz ?? -(2.5 + r() * 2), dir: r() < 0.5 ? 1 : -1 };
  return aim(b, gauss(r) * L.bowl * (wild ? 1.6 : 1), r() < (wild ? 0.1 : lv === 'easy' ? 0.03 : 0.015), L.v, r);
}
// acc: 0 is perfect. Bigger means the ball drifts from where it was aimed.
export function aim(b, acc, noball, vmul, r = Math.random) {
  const s = r() < 0.5 ? -1 : 1;
  return { ...b, tx: clamp(b.tx + s * Math.abs(acc) * 0.75, -1.5, 1.5), tz: clamp(b.tz + acc * 2.6, -10, -1), pace: clamp(1 - Math.abs(acc), 0, 1), noball: !!noball, vmul };
}
