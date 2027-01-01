import test from 'node:test';
import assert from 'node:assert/strict';
import { play, delivery, LEVELS, SWING, BOWLS, SHOTS } from '../js/sim.js';
import { botShot, botBowl } from '../js/bot.js';
import { PLACES, rulesFor } from '../js/places.js';
import { Match } from '../js/match.js';

const ctx = (place, seed, more = {}) => ({ place, rules: rulesFor(place), ball: PLACES[place].ball, level: 'medium', timing: 1, seed, ...more });
const many = (place, n, more, f) => { for (let i = 1; i <= n; i++) { const c = ctx(place, i * 977, more), b = botBowl(c.seed, 'medium', false), s = botShot(c, b, 'medium', i % 3 === 0); f(play(c, b, s), c, b, s); } };

test('the same ball always gives the same result', () => { for (const p in PLACES) many(p, 12, {}, (o, c, b, s) => assert.deepEqual(play(c, b, s), o)); });
test('every ball ends, with sensible runs', () => { for (const p in PLACES) many(p, 60, {}, o => { assert.ok(o.endT > 0 && o.endT < 14); assert.ok(o.runs >= 0 && o.runs <= 13); }); });
test('a trial ball never gets anyone out, except run out', () => { for (const p in PLACES) many(p, 60, { trial: true }, o => assert.ok(!o.out || o.out.how === 'run out')); });
test('a rule that is switched off does not get anyone out', () => { const rules = rulesFor('platform', { 'platform.track': 1 }); many('platform', 150, { rules }, o => assert.notEqual(o.out?.how, 'track')); });
test('a custom rule changes the result', () => { const rules = rulesFor('platform', {}, [{ place: 'platform', spot: 'track', res: 'four' }]); let n = 0; many('platform', 150, { rules }, o => { if (o.zone === 'track') { n++; assert.equal(o.boundary, 4); } }); assert.ok(n > 0); });
test('good timing scores more than bad timing', () => { const sum = e => { let r = 0; for (let i = 1; i < 120; i++) { const c = ctx('beach', i * 31), b = { type: 'pace', tx: 0.1, tz: -3.5, pace: 1, dir: 1 }, d = delivery(c, b); r += play(c, b, { kind: 'loft', angle: 20, t: d.tc - SWING + e }).runs; } return r; }; assert.ok(sum(0) > sum(0.11) * 1.5); });
test('every ball and shot type works', () => { for (const t in BOWLS) for (const k in SHOTS) { const c = ctx('lane', 5), b = { type: t, tx: 0, tz: BOWLS[t].tz ?? -3.5, pace: 1, dir: 1 }, d = delivery(c, b); assert.ok(d.tc > 0.3); assert.ok(play(c, b, { kind: k, angle: 0, t: d.tc - SWING }).endT > 0); } });
test('bots play a full match to a result', () => {
  for (const place in PLACES) for (const level in LEVELS) {
    const side = n => ({ team: n, names: [n], seats: [-1], bat: 'tape' }), m = new Match({ seed: 42, place, level, overs: 2, wkts: 3, ball: PLACES[place].ball, opt: { weather: 'clear' }, first: 0, mood: true, sides: [side('A'), side('B')] });
    let n = 0; while (!m.over && n++ < 80) { const c = m.ctx(), b = botBowl(c.seed, level, false), p = play(c, b, botShot(c, b, level, false)); m.apply(p, p.out); if (m.change && !m.over) m.nextInnings(); }
    assert.ok(m.over, `${place} ${level} finished`); assert.ok(m.sc.every(s => s.b <= 12 && s.w <= 3)); if (m.over.side >= 0) assert.ok(m.sc[m.over.side].r >= m.sc[1 - m.over.side].r);
  }
});
