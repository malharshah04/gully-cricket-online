// The scorebook: whose turn it is, what a ball was worth, and the gully arguments around it.
import { rng, LEVELS, BALLS } from './sim.js';
import { PLACES, rulesFor } from './places.js';
import { BATS } from './people.js';

const mix = (a, b) => (Math.imul(a ^ (b * 2654435761), 1597334677) ^ (a >>> 13)) >>> 0;
export const TARGETS = [{ id: 'tgt0', x0: -5.9, x1: -4.3, y0: 0.7, y1: 2.3, z0: -12.2, z1: -11.8 }, { id: 'tgt1', x0: 3.7, x1: 5.3, y0: 0.9, y1: 2.5, z0: -18.2, z1: -17.8 }, { id: 'tgt2', x0: -0.9, x1: 0.9, y0: 1.5, y1: 3.1, z0: -31.2, z1: -30.8 }].map(t => ({ ...t, e: 0.3, absorb: false }));

export class Match {
  constructor(cfg) {
    this.cfg = cfg; this.P = PLACES[cfg.place]; this.rules = rulesFor(cfg.place, cfg.off, cfg.custom); const r = rng(cfg.seed);
    this.sc = [0, 1].map(() => ({ r: 0, w: 0, b: 0, log: [], six: 0, four: 0, catches: 0 })); this.inn = 0; this.bat = cfg.first; this.n = 0; this.ball = cfg.ball; this.mood = 0; this.wet = 0; this.free = false; this.argued = [false, false]; this.hits = new Set(); this.house = 0; this.over = null;
    const total = cfg.overs * 12; this.guestAt = cfg.guests && this.P.interrupts.length && r() < 0.65 ? 2 + Math.floor(r() * Math.max(1, total * 0.7)) : -1; this.guestKind = this.P.interrupts[Math.floor(r() * this.P.interrupts.length)];
    this.malik = [0, 1].map(() => Math.floor(r() * Math.max(1, cfg.wkts - 1))); this.malikDone = [false, false];
  }
  get s() { return this.sc[this.bat]; } get bowlSide() { return 1 - this.bat; }
  get target() { return this.cfg.chase ?? (this.inn ? this.sc[1 - this.bat].r + 1 : null); }
  get left() { return this.cfg.overs * 6 - this.s.b; }
  seed(k = 0) { return mix(this.cfg.seed + this.n * 101 + k * 7919, this.inn + 3); }
  batSeat() { const a = this.cfg.sides[this.bat].seats; return a[this.s.w % a.length]; } bowlSeat() { const a = this.cfg.sides[this.bowlSide].seats; return a[Math.floor(this.s.b / 6) % a.length]; }
  batName() { const s = this.cfg.sides[this.bat]; return s.names[this.s.w % s.names.length]; } bowlName() { const s = this.cfg.sides[this.bowlSide]; return s.names[Math.floor(this.s.b / 6) % s.names.length]; }
  ctx() {
    const c = this.cfg, lv = LEVELS[c.level], r = rng(this.seed(5)), human = this.batSeat() >= 0;
    return { place: c.place, rules: this.rules, ball: this.ball, level: c.level, timing: human ? lv.timing : 1, hands: this.cfg.sides[this.bowlSide].seats.some(x => x >= 0) ? 0.95 : lv.hands, seed: this.seed(), wet: c.opt.weather === 'monsoon' || this.wet > 0, trial: this.rules.trial === 'on' && this.s.b === 0 && !c.challenge, freehit: this.free, batPower: BATS[c.sides[this.bat].bat]?.power || 1, train: !!this.P.train && r() < 0.2, lastOver: c.overs > 1 && this.s.b >= (c.overs - 1) * 6, extra: c.targets ? TARGETS.filter(t => !this.hits.has(t.id)) : null };
  }
  // Runs, wicket and ball count for one finished play. `out` is what stood after any argument.
  apply(p, out) {
    const s = this.s, legal = !p.extra; if (legal) s.b++; s.r += out ? (p.out?.how === 'run out' ? p.runs : 0) : p.runs; if (out) { s.w++; if (['caught', 'one tip one hand'].includes(out.how)) this.sc[this.bowlSide].catches++; } if (!out && p.boundary === 6) s.six++; if (!out && p.boundary === 4) s.four++;
    s.log.push({ r: p.runs, out: !!out, ex: p.extra, legal }); this.free = this.rules.freehit === 'on' && (p.extra === 'noball' || (this.free && p.extra === 'wide')); if (this.wet) this.wet--; if (p.zone === 'sea') this.wet = 4;
    for (const e of p.ev) if (e.id.startsWith('tgt')) this.hits.add(e.id); if (p.ev.some(e => ['aunty', 'house', 'window'].includes(e.id))) this.house++; this.n++; this.check();
  }
  // How much the last ball upset aunty.
  anger(p) { if (!['lane', 'terrace'].includes(this.cfg.place) || !this.cfg.mood) return 0; let a = 0; for (const e of p.ev) { if (e.id === 'aunty') a = Math.max(a, 40); else if (e.id === 'clothes') a = Math.max(a, 34); else if (e.id === 'window') a = Math.max(a, 28); else if (this.cfg.place === 'lane' && e.p[0] < -6.2 && e.p[2] > -17 && e.p[2] < -7.5) a = Math.max(a, 16); } return a; }
  check() {
    const s = this.s, c = this.cfg, t = this.target, allOut = s.w >= c.wkts, done = this.left <= 0;
    if (c.challenge) { const v = CHALLENGES.find(x => x.id === c.challenge).test(this, allOut, done); if (v) this.over = { side: v === 'win' ? 0 : 1 }; return; }
    if (t != null && s.r >= t) this.over = { side: this.bat, by: `with ${this.left} ball${this.left === 1 ? '' : 's'} left` };
    else if (allOut || done) { if (this.inn) { const d = t - 1 - s.r; this.over = d ? { side: this.bowlSide, by: `by ${d} run${d === 1 ? '' : 's'}` } : { side: -1, by: '' }; } else this.change = true; }
  }
  nextInnings() { this.change = false; this.inn = 1; this.bat = 1 - this.bat; this.ball = this.cfg.ball; this.free = false; this.n += 1000; }
  spare() { const k = Object.keys(BALLS).filter(b => b !== this.ball && b !== 'season'); this.ball = k[Math.floor(rng(this.seed(9))() * k.length)]; }
}

export const CHALLENGES = [
  { id: 'last', name: 'Last over', desc: '12 needed off 6 balls in the City Stadium.', cfg: { place: 'stadium', level: 'medium', overs: 1, wkts: 2, chase: 12 }, test: (m, o, d) => m.s.r >= 12 ? 'win' : o || d ? 'lose' : null },
  { id: 'targets', name: 'Target practice', desc: 'Hit all three targets in the lane in 12 balls.', cfg: { place: 'lane', level: 'easy', overs: 2, wkts: 20, targets: true, off: { 'lane.aunty': 1, 'lane.window': 1, 'lane.house': 1 } }, test: (m, o, d) => m.hits.size >= 3 ? 'win' : d ? 'lose' : null },
  { id: 'sixes', name: 'Six machine', desc: 'Three sixes in one over at the beach.', cfg: { place: 'beach', level: 'medium', overs: 1, wkts: 3 }, test: (m, o, d) => m.s.six >= 3 ? 'win' : o || d ? 'lose' : null },
  { id: 'quiet', name: 'Do not wake aunty', desc: 'Score 10 in an over without hitting a house or window.', cfg: { place: 'lane', level: 'easy', overs: 1, wkts: 2 }, test: (m, o, d) => m.house ? 'lose' : m.s.r >= 10 ? 'win' : o || d ? 'lose' : null },
  { id: 'defend', name: 'Hold your nerve', desc: 'You bowl. Stop the bot from making 11 in the last over.', cfg: { place: 'arena', level: 'medium', overs: 1, wkts: 3, chase: 11, bowl: true }, test: (m, o, d) => m.s.r >= 11 ? 'lose' : o || d ? 'win' : null },
  { id: 'hattrick', name: 'Two in six', desc: 'You bowl. Take two wickets in one over on the terrace.', cfg: { place: 'terrace', level: 'medium', overs: 1, wkts: 6, bowl: true }, test: (m, o, d) => m.s.w >= 2 ? 'win' : d ? 'lose' : null },
];
export const CUP = [
  { team: 'Band Gali Boys', place: 'lane', level: 'easy', overs: 1, shirt: '#e4572e', trim: '#ffffff', names: ['Bunty', 'Golu', 'Sonu'] }, { team: 'Terrace Tigers', place: 'terrace', level: 'easy', overs: 1, shirt: '#f2b705', trim: '#15151a', names: ['Chintu', 'Vicky', 'Raju'], time: 'evening' },
  { team: 'Platform Panthers', place: 'platform', level: 'medium', overs: 1, shirt: '#15151a', trim: '#ffd23f', names: ['Pappu', 'Imran', 'Golu'] }, { team: 'Beach Badshahs', place: 'beach', level: 'medium', overs: 2, shirt: '#1f9d61', trim: '#ffffff', names: ['Joseph', 'Tushar', 'Sonu'], time: 'evening' },
  { team: 'School Toppers', place: 'school', level: 'medium', overs: 2, shirt: '#f5f1e6', trim: '#1f3f8f', names: ['Aakash', 'Mahesh', 'Raju'] }, { team: 'City Strikers', place: 'stadium', level: 'hard', overs: 2, shirt: '#7a3ff2', trim: '#ffd23f', names: ['Vikrant', 'Imran', 'Joseph'] },
  { team: 'Gully Legends', place: 'arena', level: 'hard', overs: 2, shirt: '#b3001e', trim: '#ffd23f', names: ['Bada Bhai', 'Chhota Bhai', 'Mahesh'], time: 'night' },
];
