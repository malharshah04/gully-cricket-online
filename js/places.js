// Every place: its size, its surface, the things a ball can hit, and its rules.
// Axes: the batter stands at z = 0, the bowler runs in from negative z, +x is the off side.
// A rule's `res` says what happens: out, six, four, two, one, dead, double or none.

const box = (id, x0, x1, y0, y1, z0, z1, o = {}) => ({ id, x0, x1, y0, y1, z0, z1, e: 0.5, absorb: false, ...o });

const TIP = { id: 'tip', name: 'One-tip-one-hand', desc: 'A one-handed catch after one bounce is out.', res: 'out' };
const TRIAL = { id: 'trial', name: 'Trial ball', desc: 'The first ball of each innings cannot get anyone out.', res: 'on' };
const WALLC = { id: 'wallcatch', name: 'Catch off the wall', desc: 'A catch straight off a wall still counts as out.', res: 'out' };
const MALIK = { id: 'malik', name: 'Bat malik rule', desc: 'The kid who owns the bat refuses his first out.', res: 'on' };
const PRO = [
  { id: 'lbw', name: 'LBW', desc: 'Pad in front of the stumps is out.', res: 'out' },
  { id: 'freehit', name: 'Free hit', desc: 'After a no-ball, only a run-out can get you out.', res: 'on' },
];
const ring = (r, cz) => (x, z) => x * x + (z - cz) * (z - cz) > r * r;

export const PLACES = {
  lane: {
    name: 'Chawl Lane', sub: 'Aunty is watching', L: 15, speed: 15.5, power: 1, aim: 20, ball: 'tennis', wicket: 'crate',
    ground: { bounce: 1, roll: 2.2 }, runner: 6, interrupts: ['scooter', 'cow', 'chai'],
    boxes: [
      box('aunty', -7, -6.45, 3.1, 5.3, -14, -10.4, { absorb: true }),
      box('window', -7, -6.45, 1.05, 2.25, -6.2, -4.6), box('window', 6.45, 7, 1.05, 2.25, -17, -15.4), box('window', -7, -6.45, 1.05, 2.25, -28, -26.4),
      box('house', -7, -6.45, 0, 2.2, -20.6, -19.3, { absorb: true }), box('house', 6.45, 7, 0, 2.2, -8.6, -7.3, { absorb: true }), box('house', 6.45, 7, 0, 2.2, -27.6, -26.3, { absorb: true }),
      box('house', 6.45, 7, 3.7, 5.3, -33, -3, { absorb: true }), box('house', -7, -6.45, 3.7, 5.3, -33, -16, { absorb: true }),
      box('scooter', 4.9, 6.2, 0, 1.1, -13.4, -11.5, { e: 0.35 }),
      box('wall', -13, -6.5, 0, 10, -42, 9), box('wall', 6.5, 13, 0, 10, -42, 9), box('wall', -6.5, 6.5, 0, 3, 8, 8.6),
    ],
    out(x, y, z, b) { return z < -36 ? (b ? 'four' : 'six') : Math.abs(x) > 6.5 && y > 10 ? 'roof' : z > 8.6 ? 'six' : null; },
    field: [[-3.6, -17], [3.9, -19], [1.2, -30], [-4.6, -5.5]],
    rules: [
      { id: 'aunty', name: "Into aunty's house", desc: 'Out, and she gets angrier every time.', res: 'out' },
      { id: 'window', name: 'Broken window', desc: 'Hitting a ground-floor window is out.', res: 'out' },
      { id: 'house', name: 'Straight into a house', desc: 'Through a door or into a gallery is out.', res: 'out' },
      { id: 'roof', name: 'Lost on the roof', desc: 'Nobody is climbing up there. Out.', res: 'out' },
      { id: 'scooter', name: "Hit the uncle's scooter", desc: 'Worth 2 runs, if he did not see.', res: 'two' },
      { id: 'six', name: 'Over the gate', desc: 'Past the lane gate without a bounce.', res: 'six' },
      { id: 'four', name: 'Through the gate', desc: 'Rolls out of the lane.', res: 'four' }, TIP, WALLC, TRIAL, MALIK],
  },
  terrace: {
    name: 'Building Terrace', sub: 'Over the edge is out', L: 14, speed: 14.5, power: 0.85, aim: 24, ball: 'tennis', wicket: 'bricks',
    ground: { bounce: 1.05, roll: 2 }, runner: 5.8, interrupts: ['chai'],
    boxes: [
      box('net', -9.5, 9.5, 0, 7, -24.5, -24, { e: 0.15 }), box('tank', 5, 7.8, 0, 3.2, -20.4, -17.2), box('clothes', -8.2, -3.4, 0.7, 2.1, -13.3, -12.8, { e: 0.1 }),
      box('stairs', -9, -6, 0, 2.8, 3, 6.5), box('parapet', -9.4, -9, 0, 1, -24, 6.5), box('parapet', 9, 9.4, 0, 1, -24, 6.5), box('parapet', -9.4, 9.4, 0, 1, 6.2, 6.6),
    ],
    out(x, y, z) { return Math.abs(x) > 9.5 || z > 6.7 || z < -24.6 ? 'edge' : null; },
    field: [[-4.8, -9], [5.2, -11], [1.4, -21], [6.5, -3]],
    rules: [
      { id: 'edge', name: 'Over the edge', desc: 'The ball falls off the building. Out, and you fetch it.', res: 'out' },
      { id: 'netair', name: 'Into the net on the full', desc: 'The big hit of the terrace.', res: 'six' },
      { id: 'netground', name: 'Net along the ground', desc: 'Reaches the far net after a bounce.', res: 'four' },
      { id: 'tank', name: 'Water tank', desc: 'A loud hit on the tank.', res: 'four' },
      { id: 'parapet', name: 'Parapet wall', desc: 'Hits the low side wall.', res: 'two' },
      { id: 'clothes', name: "Aunty's washing", desc: 'Dead ball, and she saw it.', res: 'dead' }, TIP, WALLC, TRIAL, MALIK],
  },
  platform: {
    name: 'Local Train Platform', sub: 'Mind the gap', L: 15, speed: 15.5, power: 0.95, aim: 8, ball: 'taped', wicket: 'crate',
    ground: { bounce: 1.02, roll: 1.6 }, runner: 6, interrupts: ['chai', 'coolie'], train: true,
    boxes: [
      box('stall', 2.9, 5.1, 0, 2.6, -21, -18.4), box('bench', -4.9, -3.9, 0, 0.8, -15, -13), box('pillar', -0.25, 0.25, 0, 5.8, -30.2, -29.8), box('pillar', -0.25, 0.25, 0, 5.8, -38.2, -37.8),
      box('roof', -5.5, 5.5, 5.8, 6.2, -46, -26), box('wall', -5.5, 5.5, 0, 3, 8, 8.6),
    ],
    out(x, y, z, b) { return Math.abs(x) > 5.6 ? (b ? 'trackroll' : 'track') : z < -46 ? (b ? 'four' : 'six') : z > 8.6 ? 'six' : null; },
    field: [[-3.4, -19], [3.8, -15], [0.8, -34], [-4, -5]],
    rules: [
      { id: 'track', name: 'Onto the tracks on the full', desc: 'Nobody goes down there. Out.', res: 'out' },
      { id: 'trackroll', name: 'Rolls onto the tracks', desc: 'One run while someone finds a stick.', res: 'one' },
      { id: 'train', name: 'Onto a passing train', desc: 'The ball has gone to Virar. Six.', res: 'six' },
      { id: 'roof', name: 'Platform roof', desc: 'Lands on the tin roof.', res: 'six' },
      { id: 'stall', name: 'Chai stall', desc: 'Worth 2 runs and a free biscuit.', res: 'two' },
      { id: 'six', name: 'Past the footbridge', desc: 'The far end without a bounce.', res: 'six' },
      { id: 'four', name: 'Rolls to the far end', desc: 'All along the platform.', res: 'four' }, TIP, WALLC, TRIAL, MALIK],
  },
  beach: {
    name: 'Juhu Beach', sub: 'Sand, sea and bhel', L: 15, speed: 15, power: 1.05, ball: 'tennis', wicket: 'sticks',
    ground: { bounce: 0.8, roll: 5.5 }, runner: 5.2, interrupts: ['dog', 'chai'],
    boxes: [box('castle', -13.5, -11.3, 0, 1, -16.5, -14.3, { e: 0.1 }), box('stall', -21, -17.5, 0, 2.8, -27, -23.5)],
    out(x, y, z, b) { return x > 21 ? 'sea' : ring(36, -9)(x, z) ? (b ? 'four' : 'six') : null; },
    field: [[-10, -11], [11, -14], [-4, -31], [15, -2], [6, -25]],
    rules: [
      { id: 'sea', name: 'Into the sea', desc: 'Six, and the ball stays wet for the next few balls.', res: 'six' },
      { id: 'castle', name: 'Smash the sandcastle', desc: 'The kid cries. You are out.', res: 'out' },
      { id: 'stall', name: 'Bhel stall', desc: 'Worth 2 runs and an angry bhaiya.', res: 'two' },
      { id: 'six', name: 'Over the rope', desc: 'Without a bounce.', res: 'six' },
      { id: 'four', name: 'Reaches the rope', desc: 'After a bounce.', res: 'four' }, TIP, TRIAL, MALIK],
  },
  school: {
    name: 'School Ground', sub: 'Before the bell rings', L: 16, speed: 16.5, power: 1.08, ball: 'rubber', wicket: 'sticks',
    ground: { bounce: 1, roll: 2.4 }, runner: 6.2, interrupts: ['dog', 'chai'],
    boxes: [
      box('office', -3.4, 3.4, 3.6, 6, -48.5, -47.9), box('window', -22, -6, 3.8, 5.8, -48.5, -47.9), box('window', 6, 22, 3.8, 5.8, -48.5, -47.9),
      box('building', -27, 27, 0, 12, -56, -48), box('tree', -16.4, -15.4, 0, 6, -22, -21),
    ],
    out(x, y, z, b) { return Math.abs(x) > 27 || z > 14 || z < -48 ? (b ? 'four' : 'six') : null; },
    field: [[-13, -13], [14, -15], [-7, -36], [9, -38], [17, -1]],
    rules: [
      { id: 'office', name: "Principal's office", desc: 'You are out, and your parents are called.', res: 'out' },
      { id: 'window', name: 'Classroom window', desc: 'Worth 6, then run.', res: 'six' },
      { id: 'building', name: 'School building', desc: 'Hits the wall of the building.', res: 'four' },
      { id: 'tree', name: 'Mango tree', desc: 'Worth 2 runs and maybe a mango.', res: 'two' },
      { id: 'bell', name: 'Last bell', desc: 'Runs count double in the last over of a longer match.', res: 'double' },
      { id: 'six', name: 'Over the fence', desc: 'Without a bounce.', res: 'six' },
      { id: 'four', name: 'Reaches the fence', desc: 'After a bounce.', res: 'four' }, TIP, TRIAL, MALIK],
  },
  stadium: {
    name: 'City Stadium', sub: 'Real rules, real crowd', L: 18, speed: 19, power: 1.22, ball: 'season', wicket: 'stumps', pro: true,
    ground: { bounce: 1.05, roll: 2.8 }, runner: 7, interrupts: ['dog'], R: 54, boxes: [],
    out(x, y, z, b) { return ring(54, -9)(x, z) ? (b ? 'four' : 'six') : null; },
    field: [[-22, -12], [24, -16], [-12, -40], [13, -42], [34, -4], [-36, -2], [8, -24], [-26, 16], [3.4, 3.2]],
    rules: [{ id: 'six', name: 'Six', desc: 'Over the rope on the full.', res: 'six' }, { id: 'four', name: 'Four', desc: 'Reaches the rope.', res: 'four' }, ...PRO],
  },
  arena: {
    name: 'Grand Arena', sub: 'The final, under lights', L: 18, speed: 20, power: 1.28, ball: 'season', wicket: 'stumps', pro: true, night: true,
    ground: { bounce: 1.1, roll: 2.6 }, runner: 7.3, interrupts: [], R: 60, boxes: [],
    out(x, y, z, b) { return ring(60, -9)(x, z) ? (b ? 'four' : 'six') : null; },
    field: [[-24, -13], [26, -17], [-15, -45], [14, -47], [38, -4], [-40, -2], [9, -26], [-28, 20], [3.6, 3.4]],
    rules: [{ id: 'six', name: 'Six', desc: 'Over the rope on the full.', res: 'six' }, { id: 'four', name: 'Four', desc: 'Reaches the rope.', res: 'four' }, ...PRO],
  },
};

// Spots the rule maker can use, by place, are simply the rules with a hit result.
export const RESULTS = { out: 'Out', six: '6 runs', four: '4 runs', three: '3 runs', two: '2 runs', one: '1 run', dead: 'Dead ball', none: 'Nothing, play on' };
const MODES = new Set(['tip', 'trial', 'wallcatch', 'malik', 'lbw', 'freehit', 'bell']);
export const hitRules = id => PLACES[id].rules.filter(r => !MODES.has(r.id));

// Turns the switches and custom rules into one lookup the simulation can use.
export function rulesFor(placeId, off = {}, custom = []) {
  const m = {};
  for (const r of PLACES[placeId].rules) m[r.id] = off[placeId + '.' + r.id] ? 'none' : r.res;
  for (const c of custom) if (c.place === placeId && c.on !== false) m[c.spot] = c.res;
  return m;
}
