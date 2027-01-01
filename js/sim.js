// The cricket itself, with no graphics. One ball is fully decided by its inputs and a seed,
// so a replay or a friend's screen shows exactly the same thing.
import { PLACES } from './places.js';

export const DT = 1 / 120;
export const ZC = -0.7;      // where bat meets ball
export const SWING = 0.13;   // seconds from tap to contact
const G = 9.8, R = 0.045;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const BALLS = {
  tennis: { name: 'Tennis ball', desc: 'Friendly bounce, slows in the air', e: 0.72, drag: 0.0085, v: 1, swing: 0.5, hit: 1, need: 0 },
  taped: { name: 'Taped tennis', desc: 'Faster, with big swing', e: 0.62, drag: 0.006, v: 1.1, swing: 1.6, hit: 1.02, need: 1 },
  rubber: { name: 'Rubber ball', desc: 'Jumps off the ground', e: 0.84, drag: 0.007, v: 1, swing: 0.3, hit: 1.04, need: 2 },
  season: { name: 'Season ball', desc: 'Hard, quick and true', e: 0.6, drag: 0.0048, v: 1.08, swing: 1, hit: 1.04, need: 3 },
};
export const BOWLS = {
  pace: { name: 'Pace', v: 1, bounce: 1, turn: 0, swing: 0 },
  swing: { name: 'Swing', v: 0.95, bounce: 1, turn: 0, swing: 5 },
  off: { name: 'Off spin', v: 0.7, bounce: 1.05, turn: -2, swing: 0 },
  leg: { name: 'Leg spin', v: 0.68, bounce: 1.1, turn: 2, swing: 0 },
  googly: { name: 'Googly', v: 0.68, bounce: 1.1, turn: -2.2, swing: 0 },
  slower: { name: 'Slower ball', v: 0.68, bounce: 0.9, turn: 0, swing: 0 },
  yorker: { name: 'Yorker', v: 1.06, bounce: 0.8, turn: 0, swing: 0, tz: -1.35 },
  bouncer: { name: 'Bouncer', v: 1.06, bounce: 1.22, turn: 0, swing: 0, tz: -7.6 },
};
export const SHOTS = {
  ground: { name: 'Ground', v: 22, el: 4, w: 1 },
  loft: { name: 'Loft', v: 23.5, el: 35, w: 0.95 },
  block: { name: 'Block', v: 5, el: 1, w: 1.5 },
  heli: { name: 'Helicopter', v: 26.5, el: 33, w: 0.72 },
  scoop: { name: 'Scoop', v: 19, el: 46, w: 0.8 },
  switch: { name: 'Switch hit', v: 23.5, el: 27, w: 0.78 },
};
export const LEVELS = {
  easy: { name: 'Easy', err: 0.1, bowl: 0.34, v: 0.84, timing: 1.5, hands: 0.72 },
  medium: { name: 'Medium', err: 0.076, bowl: 0.3, v: 0.96, timing: 1.15, hands: 0.9 },
  hard: { name: 'Hard', err: 0.064, bowl: 0.14, v: 1.08, timing: 0.92, hands: 1.04 },
};

// ctx: { place, rules, ball, level, wet, seed, trial, freehit, batPower, train, extra:[boxes], bowlLevel }
function launch(ctx, b) {
  const p = PLACES[ctx.place], ball = BALLS[ctx.ball], ty = BOWLS[b.type];
  const r0 = [0.38, 2.08, -p.L + 0.7];
  const v = p.speed * ty.v * (0.9 + 0.2 * b.pace) * ball.v * (b.vmul || 1);
  const dx = b.tx - r0[0], dz = b.tz - r0[2], t = Math.hypot(dx, dz) / v;
  const sw = ty.swing * ball.swing * (b.dir || 1);
  const vx = dx / t - 0.5 * sw * t;
  return { pos: r0, vel: [vx, (R - r0[1] + 0.5 * G * t * t) / t, dz / t], sw, turn: ty.turn, kick: ball.e * ty.bounce * p.ground.bounce * (ctx.wet ? 0.82 : 1) };
}

// The ball from the bowler's hand, as if nobody played it.
export function delivery(ctx, b) {
  const s = launch(ctx, b), rnd = rng(ctx.seed ^ 0x51ab);
  const p = s.pos.slice(), v = s.vel.slice(), path = [p.slice()];
  let bounced = false, tc = 0, state = null, tb = 0;
  for (let i = 1; i < 600; i++) {
    if (!bounced) v[0] += s.sw * DT;
    v[1] -= G * DT;
    for (let k = 0; k < 3; k++) p[k] += v[k] * DT;
    if (p[1] < R && v[1] < 0) {
      p[1] = R;
      if (!bounced) {
        bounced = true; tb = i * DT;
        v[1] = -v[1] * s.kick; v[2] *= ctx.wet ? 0.95 : 0.89; v[0] = v[0] * 0.7 + s.turn * (ctx.wet ? 0.55 : 1) + (rnd() - 0.5) * 0.5;
      } else v[1] = -v[1] * 0.5;
    }
    path.push(p.slice());
    if (!state && p[2] >= ZC) { tc = i * DT; state = { p: p.slice(), v: v.slice(), i }; break; }
  }
  return { path, tc, tb, at: state, yorker: state.p[1] < 0.32 };
}

// Moves a struck ball through the place. Returns its path and everything it touched.
function fly(ctx, p0, v0, t0, maxT = 9, drag = true) {
  const pl = PLACES[ctx.place], ball = BALLS[ctx.ball], boxes = ctx.extra ? ctx.extra.concat(pl.boxes) : pl.boxes;
  const p = p0.slice(), v = v0.slice(), path = [p.slice()], ev = [];
  const e = ball.e * pl.ground.bounce * (ctx.wet ? 0.85 : 1) * 0.86, roll = pl.ground.roll * (ctx.wet ? 1.25 : 1);
  let bounces = 0, rolling = false, last = null, done = false;
  for (let i = 1; i * DT < maxT; i++) {
    const t = t0 + i * DT;
    const sp = Math.hypot(v[0], v[1], v[2]);
    if (drag) for (let k = 0; k < 3; k++) v[k] -= ball.drag * sp * v[k] * DT;
    if (!rolling) v[1] -= G * DT;
    else { const h = Math.hypot(v[0], v[2]), n = Math.max(0, h - roll * DT); if (h > 0) { v[0] *= n / h; v[2] *= n / h; } }
    for (let k = 0; k < 3; k++) p[k] += v[k] * DT;
    if (p[1] < R) {
      p[1] = R;
      if (!rolling) {
        bounces++; ev.push({ t, id: 'bounce', n: bounces, p: p.slice(), v: -v[1] });
        v[1] = -v[1] * e; v[0] *= 0.82; v[2] *= 0.82;
        if (v[1] < 0.7) { v[1] = 0; rolling = true; }
      }
    }
    for (const b of boxes) {
      if (p[0] < b.x0 - R || p[0] > b.x1 + R || p[1] < b.y0 - R || p[1] > b.y1 + R || p[2] < b.z0 - R || p[2] > b.z1 + R) continue;
      if (b !== last) ev.push({ t, id: b.id === 'net' ? (bounces ? 'netground' : 'netair') : b.id, box: b, p: p.slice(), air: !bounces, v: sp });
      last = b;
      if (b.absorb) { v[0] = v[1] = v[2] = 0; done = true; break; }
      const pen = [[0, p[0] - b.x0 + R, -1, b.x0 - R], [0, b.x1 + R - p[0], 1, b.x1 + R], [1, p[1] - b.y0 + R, -1, b.y0 - R], [1, b.y1 + R - p[1], 1, b.y1 + R], [2, p[2] - b.z0 + R, -1, b.z0 - R], [2, b.z1 + R - p[2], 1, b.z1 + R]]
        .filter(q => v[q[0]] * q[2] <= 0 && !(q[0] === 1 && q[2] < 0 && b.y0 <= 0)).sort((a, c) => a[1] - c[1])[0];
      if (pen) { p[pen[0]] = pen[3]; v[pen[0]] *= -b.e; for (let k = 0; k < 3; k++) if (k !== pen[0]) v[k] *= 0.85; if (pen[0] !== 1) rolling = rolling && v[1] === 0; }
      break;
    }
    path.push(p.slice());
    if (done) break;
    const o = pl.out(p[0], p[1], p[2], bounces > 0);
    if (o) { ev.push({ t, id: o.startsWith('track') && ctx.train ? 'train' : o, p: p.slice(), air: !bounces, v: sp, edge: true }); for (let k = 0; k < 130; k++) { v[1] -= G * DT; for (let q = 0; q < 3; q++) p[q] += v[q] * DT; if (p[1] < R && o !== 'edge') { p[1] = R; v[1] *= -0.5; v[0] *= 0.96; v[2] *= 0.96; } path.push(p.slice()); } break; }
    if (rolling && Math.hypot(v[0], v[2]) < 0.15) break;
  }
  return { path, ev, t0, end: t0 + (path.length - 1) * DT, bounces };
}
export const sample = (f, t) => {
  const q = clamp((t - f.t0) / DT, 0, f.path.length - 1), i = Math.floor(q), a = f.path[i], b = f.path[Math.min(i + 1, f.path.length - 1)], u = q - i;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
};

const RUNS = { six: 6, four: 4, three: 3, two: 2, one: 1 };

// Plays one ball. shot: { kind, angle, t (tap time, or null to leave it), risk }
export function play(ctx, b, shot) {
  const pl = PLACES[ctx.place], rules = ctx.rules, d = delivery(ctx, b), rnd = rng(ctx.seed ^ 0x9e37), tc = d.tc;
  const c = d.at.p, lv = LEVELS[ctx.level] || LEVELS.medium;
  const out = { tc, tb: d.tb, flight: { path: d.path, t0: 0 }, shot, bowl: b, runs: 0, out: null, zone: null, timing: 'left', ev: [], hit: false, field: null, catchTry: null, extra: null };
  const noball = !!b.noball, wide = !noball && Math.abs(c[0]) > 1.05;
  let v = null, q = 0;

  if (shot && shot.t != null && shot.kind) {
    const S = SHOTS[shot.kind], err = (shot.t + SWING - tc), W = (ctx.timing || lv.timing) * S.w, a = Math.abs(err) / W;
    out.err = err;
    out.timing = a < 0.03 ? 'perfect' : a < 0.075 ? 'good' : a < 0.125 ? 'ok' : a < 0.165 ? 'edge' : 'miss';
    if (Math.abs(c[0]) > 1.15 || c[1] > 2.15) out.timing = 'miss';
    q = { perfect: 1, good: 0.8, ok: 0.5, edge: 0.3, miss: 0 }[out.timing];
    if (q) {
      out.hit = true;
      let ang = shot.angle * Math.PI / 180, el = S.el, sp = S.v, fit = 1;
      const side = Math.sin(ang), low = c[1] < 0.34, high = c[1] > 1.35;
      fit -= 0.4 * Math.max(0, -Math.sign(side) * c[0] / 0.7) * Math.abs(side);
      if (shot.kind === 'ground') fit *= high ? 0.72 : low ? 0.86 : 1;
      if (shot.kind === 'loft') fit *= low ? 0.66 : high && side > -0.3 ? 0.8 : 1;
      if (shot.kind === 'heli') fit *= low ? 1.08 : c[1] > 0.9 ? 0.66 : 0.94;
      if (shot.kind === 'switch') fit *= side > 0.25 ? 1.1 : 0.86;
      if (shot.kind === 'block') { sp = 3 + 3 * rnd(); ang *= 0.5; fit = 1; q = 1; }
      if (shot.kind === 'scoop') { ang = Math.PI - clamp(shot.angle, -70, 70) * 0.55 * Math.PI / 180; fit *= high ? 0.9 : 1; }
      ang += clamp(err / W, -0.16, 0.16) * 3.6 * (shot.kind === 'scoop' ? 0.5 : 1) + (rnd() - 0.5) * 0.14;
      sp *= (0.42 + 0.58 * q) * fit * pl.power * BALLS[ctx.ball].hit * (ctx.batPower || 1);
      el += (rnd() - 0.5) * 7 + (S.el > 10 ? (1 - q) * 26 * (rnd() - 0.2) : (1 - q) * 20 * rnd());
      if (out.timing === 'edge') {
        const s = rnd() < 0.5 ? 1 : -1;
        if (rnd() < 0.14 && shot.kind !== 'scoop') out.chop = true;
        ang = s * (1.9 + rnd() * 1.1); el = rnd() * 38; sp = (9 + rnd() * 7) * pl.power;
      }
      el = clamp(el, 0, 72) * Math.PI / 180;
      v = [Math.sin(ang) * Math.cos(el) * sp, Math.sin(el) * sp, -Math.cos(ang) * Math.cos(el) * sp];
      out.power = sp; out.angle = ang * 180 / Math.PI;
    }
  }
  const safe = ctx.trial || ctx.freehit || noball;
  const giveOut = (how, t, more = {}) => { if (safe && how !== 'run out') { out.saved = { how, t, ...more }; return false; } out.out = { how, t, ...more }; return true; };

  // Not hit: stumps, pads or the keeper.
  if (!v || out.chop) {
    const f = fly(ctx, c, out.chop ? [c[0] * -3, -1, 9] : d.at.v, tc, 2.5, false);
    let stump = null;
    for (let i = 0; i < f.path.length; i++) if (f.path[i][2] >= -0.05) { stump = { p: f.path[i], t: tc + i * DT }; break; }
    const on = stump && (out.chop || Math.abs(stump.p[0]) < 0.24) && stump.p[1] < 0.86;
    out.air = f; out.endT = tc + 1.9;
    if (on) {
      if (!out.chop && rules.lbw === 'out' && Math.abs(c[0]) < 0.14 && rnd() < 0.4) { const t = tc + 0.03; giveOut('lbw', t); f.path.splice(4); out.pad = true; }
      else { giveOut('bowled', stump.t); out.stumps = stump.t; const cut = Math.round((stump.t - tc) / DT); const g = fly(ctx, [stump.p[0], stump.p[1], 0.05], [(rnd() - 0.5) * 2, 1, 2.5], stump.t, 1.5); f.path.splice(cut, f.path.length, ...g.path); }
    } else {
      const k = f.path.findIndex(p => p[2] >= 2.5);
      if (k > 0) { f.path.splice(k + 1); out.field = { who: 'keeper', t: tc + k * DT, p: f.path[k], kind: f.path[k][1] > 1.9 ? 'jump' : Math.abs(f.path[k][0]) > 1.1 ? 'dive' : 'stand' }; }
    }
    if (noball) { out.extra = 'noball'; out.runs += 1; } else if (wide && !out.out) { out.extra = 'wide'; out.runs += 1; }
    return out;
  }

  // Hit. First the free flight, then who can reach it.
  const f = fly(ctx, c, v, tc);
  out.air = f;
  const terminal = f.ev.find(x => x.id !== 'bounce' && rules[x.id] && rules[x.id] !== 'none');
  const fallback = f.ev.find(x => (x.edge || (x.box && x.box.absorb)));
  const stop = terminal || fallback, tStop = stop ? stop.t : Infinity;
  const b1 = f.ev.find(x => x.id === 'bounce'), b2 = f.ev.find(x => x.n === 2), wallHit = f.ev.find(x => x.box);
  const tB1 = b1 ? b1.t : Infinity, tB2 = b2 ? b2.t : Infinity;
  const men = [...pl.field.map((p, i) => ({ id: i, p })), { id: 'bowler', p: [0.6, -pl.L + 2.2] }, { id: 'keeper', p: [0, 2.6] }];
  const react = 0.42, hands = ctx.hands ?? lv.hands;
  const reach = (limit, from, arm, minT = 0) => {
    let best = null;
    for (const m of men) for (let i = Math.max(0, Math.round((from - tc) / DT)); i < f.path.length; i += 2) {
      const t = tc + i * DT; if (t >= limit || t >= tStop) break;
      const p = f.path[i]; if (p[1] > 2.55 || t - tc < minT) continue;
      const dist = Math.hypot(p[0] - m.p[0], p[2] - m.p[1]);
      if (Math.max(0, dist - arm) / pl.runner + react <= t - tc) { if (!best || t < best.t) best = { who: m.id, t, p, dist, from: m.p }; break; }
    }
    return best;
  };
  const kindOf = (m, arm) => m.p[1] > 1.95 ? 'jump' : Math.max(0, m.dist - 0.75) / pl.runner + react > m.t - tc ? 'dive' : 'stand';
  let drop = null;
  const attempt = (m, base, oneHand) => {
    const i = Math.round((m.t - tc) / DT), a = f.path[Math.max(0, i - 2)], z = f.path[i], sp = Math.hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]) / (2 * DT);
    const kind = kindOf(m), air = m.t - tc;
    let pr = base - Math.max(0, sp - 10) * 0.022 - (kind === 'dive' ? 0.22 : kind === 'jump' ? 0.14 : 0) - (air < 0.7 ? 0.25 : 0);
    pr = clamp(pr * hands, 0.05, 0.97);
    const ok = rnd() < pr;
    return { ...m, kind, oneHand, ok, hard: 1 - pr };
  };
  let done = false;
  const wallOk = !wallHit || wallHit.t > tB1 || rules.wallcatch === 'out';
  let m = reach(tB1, tc, 0.7) || reach(tB1, tc, 2.3);
  if (m && (!wallHit || m.t < wallHit.t || wallOk)) {
    const k = attempt(m, pl.pro ? 1 : 0.76, false); out.catchTry = k;
    if (k.ok) { out.field = k; if (giveOut('caught', k.t, { by: k.who, kind: k.kind, close: k.hard })) done = true; }
    else drop = k;
  }
  if (!done && !drop && !out.field && rules.tip === 'out' && b1) {
    m = reach(tB2, tB1 + 0.1, 0.6) || reach(tB2, tB1 + 0.1, 2);
    if (m && m.p[1] > 0.35) { const k = attempt(m, 0.66, true); if (k.ok) { out.catchTry = k; out.field = k; if (giveOut('one tip one hand', k.t, { by: k.who, kind: k.kind, close: k.hard })) done = true; } else if (k.hard < 0.55) { out.catchTry = k; drop = k; } }
  }
  if (drop) {
    const g = fly(ctx, drop.p, [(rnd() - 0.5) * 3, 1.5, (rnd() - 0.5) * 3], drop.t, 1.1), i = Math.round((drop.t - tc) / DT);
    f.path.splice(i, f.path.length, ...g.path); f.ev = f.ev.filter(x => x.t < drop.t);
    const e = f.path[f.path.length - 1];
    out.field = { ...drop, kind: 'pick', t: drop.t + 1.15, p: [e[0], 0.1, e[2]], dropped: true };
  }
  if (!done && !out.field) {
    const s1 = reach(Infinity, tc, 0.7, 0.3), s2 = reach(Infinity, tc, 1.9, 0.3);
    let g = s1 && s2 && s2.t < s1.t - 0.5 ? { ...s2, kind: 'dive' } : s1 ? { ...s1, kind: s1.p[1] > 1.9 ? 'jump' : s1.p[1] > 0.7 ? 'stand' : 'pick' } : s2 ? { ...s2, kind: 'dive' } : null;
    if (!g && !stop) { // the ball has stopped; someone walks to it
      const e = f.path[f.path.length - 1]; let bm = null;
      for (const q of men) { const t = tc + react + Math.max(0, Math.hypot(e[0] - q.p[0], e[2] - q.p[1]) - 0.5) / pl.runner; if (!bm || t < bm.t) bm = { who: q.id, t: Math.max(t, f.end), p: e, from: q.p, kind: 'pick' }; }
      g = bm;
    }
    if (g) out.field = g;
  }
  out.ev = f.ev.filter(x => !out.field || x.t <= out.field.t + 0.01);

  if (!done) {
    if (out.field && out.field.t <= tStop) {
      const g = out.field, runT = 2.15 * pl.L / 15 + (pl.pro ? 0.2 : 0);
      const near = Math.min(Math.hypot(g.p[0], g.p[2]), Math.hypot(g.p[0], g.p[2] + pl.L));
      const back = g.t - tc + (g.kind === 'dive' ? 1.1 : 0.65) + near / 19;
      let n = clamp(Math.floor((back - 0.25) / runT), 0, 3); if (shot.kind === 'block') n = 0;
      if (out.saved) n = 0;
      out.back = tc + back; out.runT = runT; out.end = near === Math.hypot(g.p[0], g.p[2]) ? 0 : 1;
      if (shot.risk && n < 3 && !out.saved) {
        const need = (n + 1) * runT + 0.25 - back, pr = clamp(0.92 - need * 0.55, 0.06, 0.95);
        if (rnd() < pr) { n++; out.stole = true; out.back = Math.max(out.back, tc + n * runT + 0.3); } else { out.runs = n; n++; giveOut('run out', tc + Math.max(back, n * runT - 0.25), { close: pr }); out.back = out.out.t; out.runs = n - 1; out.ran = n; }
      }
      if (!out.out) { out.runs = n; out.ran = n; }
      out.endT = out.back + 0.9;
    } else if (terminal) {
      const res = rules[terminal.id]; out.zone = terminal.id; out.zoneT = terminal.t; out.zoneP = terminal.p;
      if (res === 'out') giveOut(terminal.id, terminal.t, { rule: true });
      else if (res !== 'dead') { out.runs = RUNS[res] || 0; if (res === 'six' || res === 'four') out.boundary = RUNS[res]; }
      else out.dead = true;
      out.endT = Math.min(terminal.t + 1.5, Math.max(f.end, terminal.t + 1.1));
    } else if (stop) { out.zone = stop.id; out.zoneT = stop.t; out.zoneP = stop.p; out.lost = true; out.endT = stop.t + 1.3; }
  } else out.endT = out.out.t + 1.3;
  out.endT = out.endT || f.end + 0.6;
  if (rules.bell === 'double' && ctx.lastOver && out.runs) { out.runs *= 2; out.doubled = true; }
  if (noball) { out.extra = 'noball'; out.runs += 1; }
  return out;
}
