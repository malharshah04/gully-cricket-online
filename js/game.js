// Runs a match: takes the taps, moves time forward, tells the story.
import { View } from './view.js';
import { Match } from './match.js';
import { delivery, play, clamp, BOWLS, SHOTS, SWING, LEVELS, rng } from './sim.js';
import { botShot, botBowl, aim } from './bot.js';
import { sfx, speak, sound, ambience, hush } from './audio.js';
import { line, any, SLEDGE, AUNTY, ROGUE } from './words.js';
import { net, give, wait } from './net.js';
import { S } from './store.js';
import { DANCES } from './people.js';

const $ = id => document.getElementById(id), now = () => performance.now();
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const view = new View($('view'));
export const game = { m: null, live: null, paused: false, shot: 'ground', risk: false, aim: 0, bowl: { type: 'pace', tx: 0.1, tz: -3.8 }, token: 0 };
const pause = ms => new Promise(r => { let left = ms, t = now(); const f = () => { const q = now(); if (!game.paused) left -= q - t; t = q; left <= 0 ? r() : requestAnimationFrame(f); }; f(); });
class Stop extends Error {}
const alive = t => { if (t !== game.token) throw new Stop(); };

// ---- words on screen ----
let sayT, bubT; const text = l => sound.lang === 'hi' ? l[0] : l[1];
export function say(k, voice = true) { const l = typeof k === 'string' ? line(k) : k; if (!l || S.set.lang === 'off') return; const e = $('say'); e.textContent = text(l); e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 3200); if (voice) speak(l); }
function big(t, sub = '') { const e = $('big'); e.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function bubble(who, l, ms = 2200) { game.bub = who; const e = $('bubble'); e.textContent = text(l); e.classList.add('on'); clearTimeout(bubT); bubT = setTimeout(() => { e.classList.remove('on'); game.bub = null; }, ms); }

function hud() {
  const m = game.m, s = m.s, c = m.cfg, side = c.sides[m.bat], t = m.target, need = t != null ? t - s.r : 0; $('sName').textContent = side.team; $('sRuns').textContent = `${s.r}/${s.w}`;
  $('sInfo').textContent = t != null ? `Need ${Math.max(0, need)} off ${m.left}` : `Over ${Math.floor(s.b / 6)}.${s.b % 6} of ${c.overs}${c.targets ? ` · ${m.hits.size} of 3 targets` : ''}`;
  let k = s.log.length, lg = 0; while (k > 0) { if (s.log[k - 1].legal) lg++; if (lg > (s.b % 6 || (s.b ? 6 : 0))) break; k--; } $('sBalls').innerHTML = s.log.slice(k).map(b => b.out ? '<i class="w">W</i>' : `<i class="b${b.r}">${b.ex ? (b.ex === 'wide' ? 'Wd' : 'Nb') : b.r || '·'}</i>`).join('');
  const show = c.mood && ['lane', 'terrace'].includes(c.place); $('mood').hidden = !show; $('mood').querySelector('u').style.width = Math.min(100, m.mood) + '%'; view.mood = m.mood;
}
function tags(list) { $('tags').innerHTML = list.filter(Boolean).map(x => `<span>${esc(x)}</span>`).join(''); }

// ---- sounds and words that follow the ball ----
view.on = (n, a) => {
  if (n === 'bounce') sfx('bounce', a); else if (n === 'bat') { sfx('bat', a.timing === 'perfect' ? 1 : 0.6); } else if (n === 'glass') sfx('glass'); else if (n === 'clang') sfx('clang'); else if (n === 'thud') sfx('thud'); else if (n === 'stumps') sfx('stumps'); else if (n === 'catch') sfx('catch'); else if (n === 'drop') { sfx('ooh'); say('drop'); } else if (n === 'gather') sfx('catch');
  if (n === 'score' && a.boundary) { sfx('cheer'); big(a.boundary === 6 ? 'छक्का! SIX' : 'चौका! FOUR'); say(['sea', 'train', 'tank', 'office'].includes(a.zone) ? a.zone : a.boundary === 6 ? 'six' : 'four'); if (a.zone === 'sea') sfx('splash'); if (S.set.fest === 'diwali') sfx('boom'); }
  else if (n === 'score' && !a.out && a.zone) { if (['stall', 'scooter', 'clothes', 'tank'].includes(a.zone)) say(a.zone); }
  if (n === 'zone' && a.id.startsWith('tgt')) { view.hideTarget(a.id); big('Target!'); sfx('win'); }
  if (n === 'out') { const h = a.out.how; sfx('cheer'); big('OUT!', HOW[h] || h); say(h === 'caught' ? (a.out.kind === 'dive' ? 'divecatch' : 'caught') : h === 'one tip one hand' ? 'tip' : h === 'run out' ? 'runout' : h); }
};
const HOW = { bowled: 'Bowled', caught: 'Caught', 'one tip one hand': 'One-tip-one-hand', 'run out': 'Run out', lbw: 'LBW', aunty: "Into aunty's house", window: 'Broken window', house: 'Straight into a house', roof: 'Lost on the roof', edge: 'Over the edge', track: 'Onto the tracks', trackroll: 'Onto the tracks', castle: 'Smashed the sandcastle', office: "Principal's office", stall: 'Hit the stall', scooter: "Hit uncle's scooter", tank: 'Hit the tank', clothes: "Aunty's washing", parapet: 'Hit the parapet', tree: 'Hit the tree', building: 'Hit the building', train: 'Onto the train', sea: 'Into the sea', six: 'Hit it too far', four: 'Reached the boundary', netair: 'Into the net', netground: 'Into the net' };
export const howText = h => HOW[h] || h;

// ---- one clock for everything ----
let prev = now(), slow = 0, frames = 0;
function tick() {
  requestAnimationFrame(tick); const t = now(), real = Math.min(0.05, (t - prev) / 1000); prev = t; if (document.hidden) return; if (!view.world) return;
  frames++; if (frames > 60) { slow = slow * 0.97 + (real > 0.03 ? 0.03 : 0); if (slow > 0.72 && view.quality === 1 && frames > 240) { view.quality = 0.6; view.sun.shadow.mapSize.set(1024, 1024); view.sun.shadow.map?.dispose(); view.sun.shadow.map = null; view.size(); } }
  const L = game.live; if (game.paused) { view.frame(L ? L.T : -1.75, 0, 0); return; }
  if (!L) { view.frame(-1.75, real, real); place(); return; }
  let rate = L.rate; if (!L.done && L.shot === undefined && L.T > L.del.tc - 0.14 && L.far) rate = L.T > L.del.tc - 0.02 ? 0 : 0.2;
  L.T += real * rate; L.at = t;
  if (L.replay) { view.frame(L.T, real * rate, real); if (L.T >= L.to || L.skip) finish(L); return; }
  if (!L.play) { if (L.mine && L.shot === undefined && L.T > L.del.tc + 0.02) tell(L, { kind: null, angle: 0, t: null }); const s = L.shot; if (s !== undefined && (s.t == null ? L.T >= L.del.tc : L.T >= Math.min(s.t, L.del.tc))) { L.play = play(L.ctx, L.bowl, s); view.resolve(L.play); if (L.mine && s.kind) timing(L.play); } }
  view.mark.visible = L.showMark && L.T < L.del.tb + 0.05 && L.T > L.markFrom; if (view.mark.visible) view.mark.position.set(L.bowl.tx, 0.03, L.bowl.tz);
  view.arrow.visible = L.mine && L.T < L.del.tc && !L.shot; view.arrow.position.set(0, 0.05, -0.7); view.arrow.rotation.y = -(game.shot === 'scoop' ? Math.PI - clamp(game.aim, -70, 70) * 0.55 * Math.PI / 180 : game.aim * Math.PI / 180);
  view.frame(L.T, real * rate, real); place(); if (L.play && L.T >= L.play.endT) finish(L);
}
function finish(L) { if (L.done) return; L.done = true; if (game.live === L) game.live = null; view.arrow.visible = view.mark.visible = false; L.res(L.play); }
function timing(p) { const e = p.err; $('tags').insertAdjacentHTML('beforeend', `<span>${p.timing === 'perfect' ? 'Perfect timing' : (e < 0 ? 'Early' : 'Late') + (p.timing === 'miss' ? ', missed' : p.timing === 'edge' ? ', edged' : p.timing === 'good' ? ', but good' : '')}</span>`); }
function place() { if (game.bub) { const q = game.bub.root.position, [x, y, z] = view.project(q.x, (game.bub.o.aunty ? 2.0 : 2.1) * (game.bub.o.scale || 1) + q.y, q.z), e = $('bubble'), w = e.offsetWidth, h = e.offsetHeight; e.style.transform = `translate(${clamp(x - w / 2, 8, innerWidth - w - 8)}px,${clamp(y - h - 8, 90, innerHeight - h - 150)}px)`; e.style.visibility = z > 1 ? 'hidden' : ''; } }
requestAnimationFrame(tick);
function tell(L, s) { L.shot = s; give(L.id + 's', s); }
const stance = mode => { view.begin({ tc: 99, tb: 0, path: [[0, 1, 0]] }, mode); };

// ---- your hands ----
const sideAt = x => clamp((x / innerWidth * 2 - 1) * 100, -95, 95);
function swing(ts) { const L = game.live; if (!L || !L.mine || L.shot !== undefined || L.replay || game.paused) return; const t = L.T + clamp((ts - L.at) / 1000, 0, 0.05); if (t < 0.12) return; tell(L, { kind: game.shot, angle: game.aim, t, risk: game.risk }); }
const cv = $('view');
cv.addEventListener('pointerdown', e => { const ts = e.timeStamp || now(); if (game.live?.replay) { game.live.skip = true; return; } if (game.bowling) { game.bowling.down(e); return; } if (game.live?.mine) { game.aim = sideAt(e.clientX); swing(ts); } });
cv.addEventListener('pointermove', e => { if (game.bowling) { if (e.pointerType === 'mouse' || e.buttons) game.bowling.move(e); } else if (e.pointerType === 'mouse') game.aim = sideAt(e.clientX); });
$('skip').onclick = () => { if (game.live?.replay) game.live.skip = true; };
addEventListener('keydown', e => {
  if (!game.m || e.target.closest?.('input,select')) return; const k = e.key;
  if (k === 'Escape') { game.onPause?.(); return; } if (game.paused) return;
  if (k === ' ' || k === 'Enter') { if (document.activeElement?.closest?.('#ask,#menuBtn')) return; e.preventDefault(); document.activeElement?.blur?.(); if (e.repeat) return; if (game.live?.replay) game.live.skip = true; else if (game.bowling) game.bowling.press(); else swing(e.timeStamp || now()); }
  if (game.bowling) game.bowling.key(k); else if (k === 'ArrowLeft') game.aim = clamp(game.aim - 15, -95, 95); else if (k === 'ArrowRight') game.aim = clamp(game.aim + 15, -95, 95); else if (k === 'ArrowUp') game.aim = 0;
  const n = +k; if (n && $('bar').children[n - 1]) $('bar').children[n - 1].click(); if (k.toLowerCase() === 'r') $('bar').querySelector('[data-risk]')?.click();
});
addEventListener('resize', () => view.size());

const HINT = { ground: 'along the floor', loft: 'over the top', block: 'stay in', heli: 'for yorkers', scoop: 'behind you', switch: 'to the off side' };
function batBar() { const b = $('bar'); b.innerHTML = Object.entries(SHOTS).map(([k, s]) => `<button data-s="${k}" aria-pressed="${k === game.shot}">${s.name}<small>${HINT[k]}</small></button>`).join('') + `<button data-risk aria-pressed="${game.risk}">Risky run<small>steal one more</small></button>`; b.onclick = e => { const q = e.target.closest('button'); if (!q) return; sfx('tap'); if (q.dataset.s) game.shot = q.dataset.s; else game.risk = !game.risk; b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.s ? x.dataset.s === game.shot : game.risk)); q.blur(); }; }
function askBowl(tok) {
  return new Promise((res, rej) => {
    const b = $('bar'), g = game.bowl, B = {}; let meter = null, raf; const L = view.P.L;
    const draw = () => { b.innerHTML = Object.entries(BOWLS).map(([k, s]) => `<button data-b="${k}" aria-pressed="${k === g.type}">${s.name}</button>`).join('') + '<button class="bowl" data-go>Bowl</button>'; };
    const show = () => { view.mark.visible = view.mark2.visible = true; view.mark.position.set(g.tx, 0.03, g.tz); view.mark2.position.set(g.tx, 0.031, g.tz); };
    const set = (x, z) => { g.tx = clamp(x, -0.95, 0.95); g.tz = clamp(z, -Math.min(9, L - 5), -1.1); show(); };
    const end = v => { cancelAnimationFrame(raf); game.bowling = null; b.innerHTML = ''; view.mark.visible = view.mark2.visible = false; if (v) res(v); else rej(new Stop()); };
    B.move = e => { if (meter) return; const p = view.pick(e.clientX, e.clientY - (e.pointerType === 'mouse' ? 0 : 46)); if (p) set(...p); };
    B.down = e => { if (meter) B.press(); else B.move(e); };
    B.key = k => { if (meter) return; const d = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.35], ArrowDown: [0, -0.35] }[k]; if (d) set(g.tx + d[0], g.tz + d[1]); };
    B.press = () => { if (!meter) { meter = now(); b.innerHTML = '<div class="meter"><i></i></div><p>Tap again in the dark green. Red is a no-ball.</p>'; const i = b.querySelector('i'); const f = () => { if (tok !== game.token) { end(); return; } const u = ((now() - meter) / 950) % 2; B.v = u < 1 ? u : 2 - u; i.style.left = B.v * 100 + '%'; raf = requestAnimationFrame(f); }; f(); sfx('tap'); return; } if (now() - meter < 180) return; const v = B.v, a = Math.abs(v - 0.76), acc = a < 0.06 ? 0 : clamp((a - 0.06) * 1.25, 0, 0.9) * (v > 0.76 ? 1 : -1); end(aim({ type: g.type, tx: g.tx, tz: g.tz, dir: g.tx > 0 ? 1 : -1 }, acc, v > 0.91, 1)); };
    b.onclick = e => { const q = e.target.closest('button'); if (!q) { if (meter) B.press(); return; } q.blur(); if (q.dataset.b) { sfx('tap'); g.type = q.dataset.b; g.tz = BOWLS[g.type].tz ?? (g.tz < -6 || g.tz > -2 ? -3.8 : g.tz); draw(); show(); } else B.press(); };
    g.tz = BOWLS[g.type].tz ?? g.tz; draw(); show(); game.bowling = B; const w = setInterval(() => { if (game.bowling !== B) clearInterval(w); else if (tok !== game.token) { clearInterval(w); end(); } }, 300);
  });
}

// ---- who decides what ----
const isHost = () => !net.on || net.host; const pend = new Map();
async function decide(id, seat, mine, bot) {
  if (seat === net.me || (!net.on && seat === 0)) return give(id, await mine());
  if (seat < 0 || net.gone?.has(seat)) { if (isHost()) return give(id, await bot()); return wait(id); }
  const w = wait(id); if (!isHost()) return w; let drop; const left = new Promise(r => { drop = r; }); pend.set(seat, drop); const v = await Promise.race([w, left.then(async () => give(id, await bot()))]); pend.delete(seat); return v;
}
export function seatLeft(n) { (net.gone ||= new Set()).add(n); pend.get(n)?.(); game.onLeft?.(n); }

// A small box with choices. Picks the first option if nobody answers in time.
let askNo = 0;
export function ask(title, body, opts, secs) { return new Promise(r => { const no = ++askNo; const a = $('ask'); a.hidden = false; a.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h2>${esc(title)}</h2>${body}<div class="acts">${opts.map((o, i) => `<button class="${i ? 'alt' : 'go'}" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>`; let t; const end = i => { clearTimeout(t); if (no !== askNo) return; a.hidden = true; a.innerHTML = ''; r(i); }; a.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { sfx('tap'); end(+b.dataset.i); }; }); a.querySelector('[data-i]')?.focus({ preventScroll: true }); if (secs) t = setTimeout(() => end(opts.length - 1), secs * 1000); }); }
async function coin(title, text1, win, ms = 1300) { const a = $('ask'), no = ++askNo; a.hidden = false; a.innerHTML = `<div class="box"><h2>${esc(title)}</h2><div class="coin">?</div><p>${esc(text1)}</p></div>`; sfx('coin'); await pause(ms); if (no !== askNo) return; const c = a.querySelector('.coin'); if (c) { c.classList.add('stop'); c.textContent = win; } await pause(900); if (no !== askNo) return; a.hidden = true; a.innerHTML = ''; }

// ---- a whole match ----
export async function startMatch(cfg) {
  const tok = ++game.token; view.photo = false; game.live = null; game.paused = false; game.bowling = null; $('ask').hidden = true; net.gone = new Set(); const m = game.m = new Match(cfg); $('hud').hidden = false; sound.lang = S.set.lang === 'roman' ? 'roman' : 'hi'; game.shot = 'ground'; game.risk = false; S.set.fest = cfg.opt.fest;
  const sides = () => { const mk = i => ({ ...cfg.sides[i], off: i * 5 }), b = mk(m.bat); b.at = m.s.w % 3; return { bat: b, field: mk(1 - m.bat) }; };
  view.setBall(m.ball); view.setPlace(cfg.place, cfg.opt, sides()); view.setBall(m.ball); view.setTargets(cfg.targets ? m.ctx().extra : []); view.cut = true; ambience(m.P.pro ? 'pro' : cfg.opt.weather === 'monsoon' ? 'rain' : cfg.place === 'beach' ? 'sea' : 'lane'); hud(); tags([]); $('bar').innerHTML = '';
  const mySide = () => cfg.sides[m.bat].seats.includes(net.on ? net.me : 0) ? 'bat' : 'bowl';
  try {
    stance(mySide()); view.cut = true; say(m.P.pro ? 'startPro' : 'start'); await pause(1400); alive(tok);
    while (!m.over) {
      await oneBall(m, tok, mySide); alive(tok);
      if (m.change && !m.over) { say('innings'); const s = m.s; big('Innings over', `${cfg.sides[m.bat].team}: ${s.r}/${s.w}`); await pause(2300); alive(tok); m.nextInnings(); view.setSides(sides()); view.setBall(m.ball); stance(mySide()); view.cut = true; hud(); tags([`Target ${m.target}`]); big(`Need ${m.target}`, `in ${cfg.overs} over${cfg.overs > 1 ? 's' : ''}`); await pause(2000); alive(tok); }
      else if (m.s.w !== view.lastW && !m.over) { view.lastW = m.s.w; view.setSides(sides()); view.setBall(m.ball); stance(mySide()); hud(); if (m.s.w) tags([`${m.batName()} is in`]); await pause(700); alive(tok); }
    }
    hud(); const mine = cfg.sides.findIndex(s => s.seats.includes(net.on ? net.me : 0)), won = m.over.side === mine, side = m.over.side; game.won = won; view.dance = { side: side === m.bat ? 'bat' : 'field', n: cfg.sides[Math.max(0, side)].dance || 0, t: -99 }; view.party = 6; stance(mySide()); view.dance = { side: side === m.bat ? 'bat' : 'field', n: cfg.sides[Math.max(0, side)].dance || 0, t: -99 };
    sfx(won ? 'win' : 'lose'); if (won) sfx('cheer'); say(side < 0 ? 'tie' : won ? 'win' : 'lose'); big(side < 0 ? 'Match tied' : won ? 'जीत गए! You win' : 'You lose', m.over.by || ''); if (won && cfg.opt.fest === 'diwali') view.fireworks(); await pause(2600); alive(tok); view.frame(-1.75, 0.016, 0.016); game.shotOf = view.r.domElement; game.onEnd?.(m, won);
  } catch (e) { if (!(e instanceof Stop)) throw e; }
}
export function quit() { game.token++; askNo++; game.bub = null; $('bubble').classList.remove('on'); game.live = null; game.m = null; game.paused = false; $('hud').hidden = true; $('ask').hidden = true; $('ask').innerHTML = ''; $('say').classList.remove('on'); $('big').classList.remove('on'); $('bar').innerHTML = ''; view.cur = null; view.dance = null; view.scene2 = null; view.photo = false; view.arrow.visible = view.mark.visible = view.mark2.visible = false; view.setTargets([]); view.endGuest(); hush(); ambience(null); }

async function oneBall(m, tok, mySide) {
  const cfg = m.cfg, id = `${cfg.seed}.${m.inn}.${m.n}`, lv = cfg.level, r = rng(m.seed(3)), bs = m.batSeat(), ws = m.bowlSeat(), mode = mySide(), me = net.on ? net.me : 0;
  view.lastW = m.s.w; if (view.cur?.mode !== mode || view.cur.play) stance(mode); hud();
  if (m.sc[0].log.length + m.sc[1].log.length === m.guestAt) { m.guestAt = -1; const k = m.guestKind, t = view.startGuest(k); say(k === 'scooter' ? 'visitor_scooter' : k); sfx({ cow: 'moo', dog: 'woof', scooter: 'beep', coolie: 'beep', chai: 'chai' }[k]); big('Ruko!', { cow: 'A cow is crossing', dog: 'Moti is on the pitch', scooter: 'Scooter coming through', coolie: 'Luggage coming through', chai: 'Chai break' }[k]); await pause(t * 1000); alive(tok); }
  const ctx = m.ctx(); if (ctx.train) { view.world.train.go(r() < 0.5 ? 1 : -1); sfx('train'); sfx('horn'); }
  const rogueBat = cfg.rogue && bs < 0, rogueBowl = cfg.rogue && ws < 0;
  tags([ctx.trial && 'Trial ball', ctx.freehit && 'Free hit', ctx.lastOver && m.rules.bell === 'double' && 'Runs count double', m.wet && 'Wet ball', ctx.train && 'Train passing: hit it for six', !m.malikDone[m.bat] && m.rules.malik === 'on' && m.malik[m.bat] === m.s.w && cfg.wkts > 1 && !cfg.challenge && `${m.batName()} owns the bat`]);
  if (ctx.trial && !m.inn) say('trial'); else if (ctx.freehit) say('freehit'); else if (ctx.lastOver && m.s.b % 6 === 0 && m.rules.bell === 'double') { sfx('bell'); say('bell'); } else if (m.target != null && m.left <= 3 && m.target - m.s.r <= 7) say('close'); else if (S.set.sledge && r() < 0.24) { const rogue = rogueBat || rogueBowl; bubble(rogueBat ? view.batter : rogueBowl ? view.bowler : r() < 0.5 ? view.keeper : view.men[0], any(rogue ? ROGUE : SLEDGE)); }
  if (mode === 'bat' && bs === me) batBar(); else if (ws !== me) $('bar').innerHTML = '';
  if (ws !== me && ws >= 0) tags([...[...$('tags').children].map(x => x.textContent), `${m.bowlName()} is choosing a ball`]);
  const bowl = await decide(id + 'b', ws, () => askBowl(tok), async () => { await pause(bs === me ? 1250 : 700); return botBowl(ctx.seed, lv, cfg.rogue, m.P.pro); }); alive(tok); if (!BOWLS[bowl?.type]) return;
  for (const k of ['tx', 'tz', 'pace', 'vmul', 'dir']) bowl[k] = Number.isFinite(bowl[k]) ? clamp(bowl[k], -10, 2) : 1; bowl.pace = clamp(bowl.pace, 0, 1); bowl.vmul = clamp(bowl.vmul, 0.7, 1.2); bowl.tz = clamp(bowl.tz, -10, -1);
  const del = delivery(ctx, bowl); view.begin(del, mode);
  const L = { T: -1.75, rate: 1, del, ctx, bowl, id, mine: bs === me, shot: undefined, far: bs >= 0 && bs !== me, at: now(), showMark: bs === me && lv !== 'hard', markFrom: lv === 'easy' ? -1.2 : del.tb - 0.38 };
  const over = new Promise(res => { L.res = res; }); game.live = L;
  if (!L.mine) decide(id + 's', bs, () => new Promise(() => {}), () => botShot(ctx, bowl, lv, cfg.rogue, m.target != null ? (m.target - m.s.r) / Math.max(1, m.left) * 6 : 8)).then(s => { L.shot = s && (s.kind === null || SHOTS[s.kind]) ? { kind: s.kind, angle: clamp(+s.angle || 0, -100, 100), t: s.t == null ? null : +s.t, risk: !!s.risk } : { kind: null, angle: 0, t: null }; });
  const stopWatch = setInterval(() => { if (tok !== game.token) { clearInterval(stopWatch); L.res(null); } }, 200); const p = await over; clearInterval(stopWatch); alive(tok); $('bar').innerHTML = '';
  // Browsers can differ in the last decimal place, so the host's reading of each ball is the one that counts.
  if (net.on) { const h = { how: p.out?.how || null, t: p.out?.t || 0, close: p.out?.close || 0, runs: p.runs, boundary: p.boundary || null, extra: p.extra }; if (net.host) give(id + 'r', h); else { const v = await wait(id + 'r'); alive(tok); if (v && (v.how !== h.how || v.runs !== h.runs || v.extra !== h.extra)) { p.runs = +v.runs || 0; p.boundary = v.boundary; p.extra = v.extra; p.saved = null; p.out = v.how ? { how: String(v.how), t: +v.t || p.endT, close: +v.close || 0 } : null; } } }
  let out = p.out; const add = t => $('tags').insertAdjacentHTML('beforeend', `<span>${esc(t)}</span>`); add(BOWLS[bowl.type].name);
  if (p.extra === 'wide') { say('wide'); big('Wide'); } else if (p.extra === 'noball') { say('noball'); big('No-ball'); }
  if (p.saved) { big('Not out!', `${howText(p.saved.how)}, but ${ctx.trial ? 'it was the trial ball' : ctx.freehit ? 'it was a free hit' : 'it was a no-ball'}`); say('saved'); await pause(1300); alive(tok); }
  else if (!out && !p.boundary && !p.zone && !p.extra) { if (p.runs) { say(p.runs === 1 ? 'run1' : 'run2'); big(`${p.runs} run${p.runs > 1 ? 's' : ''}`, p.stole ? 'Stole the extra one' : ''); sfx('small'); } else if (!p.catchTry) say(p.hit ? 'dot' : p.shot?.kind ? 'miss' : 'dot', r() < 0.6); }
  else if (!out && p.zone && !p.boundary && p.runs) big(`${p.runs} run${p.runs > 1 ? 's' : ''}`, p.zone === 'trackroll' ? 'Onto the tracks' : howText(p.zone)); if (p.doubled) add('Doubled by the last bell');
  if (out) { view.dance = { side: 'field', n: cfg.sides[m.bowlSide].dance || 0, t: 0 }; }
  const want = S.set.replay, showIt = want !== 'off' && (out || (want === 'big' && (p.boundary === 6 || (p.catchTry && p.catchTry.kind !== 'stand'))));
  if (showIt) { await replay(p, del, tok, mode); alive(tok); }
  // arguments: once per side in an innings
  if (out && m.rules.malik === 'on' && !m.malikDone[m.bat] && m.malik[m.bat] === m.s.w && cfg.wkts > 1 && !cfg.challenge) { m.malikDone[m.bat] = true; view.dance = null; view.arguing = true; stage(view.batter); bubble(view.batter, line('malik'), 3000); say('malik'); big('Not going!', `${m.batName()} owns the bat`); await pause(3000); alive(tok); out = null; view.arguing = false; view.scene2 = null; }
  else if (out && cfg.argue && !cfg.challenge && !m.argued[m.bat] && out.how !== 'bowled') {
    const pro = m.P.pro, yes = await decide(id + 'a', bs, async () => 1 - await ask(pro ? 'Ask for a review?' : 'Argue about it?', `<p>${esc(howText(out.how))}. ${pro ? 'You get one review in an innings.' : 'You get one argument in an innings. A quick toss or Kaka decides.'}</p>`, [pro ? 'Review it' : 'Argue', 'Accept it'], 7), () => r() < (cfg.rogue ? 0.85 : 0.35) ? 1 : 0); alive(tok);
    if (yes) { m.argued[m.bat] = true; view.dance = null; view.arguing = true; const kaka = !pro && view.elder && r() < 0.5, odds = pro ? 0.12 + 0.5 * (out.close || 0.2) : kaka ? 0.25 + 0.45 * (out.close || 0.3) : 0.5, ok = rng(m.seed(7))() < odds; stage(view.batter); bubble(view.batter, line('argue'), 2200); say('argue'); await pause(2100); alive(tok); if (kaka) { stage(view.elder); bubble(view.elder, line(ok ? 'argwin' : 'arglose'), 2400); await pause(2200); } else await coin(pro ? 'Third umpire' : 'Quick toss', pro ? 'Checking the replay' : 'Heads and the batter stays', ok ? (pro ? 'Not out' : 'Heads') : (pro ? 'Out' : 'Tails')); alive(tok); view.scene2 = null; view.arguing = false; big(ok ? 'Not out!' : 'Out it is', kaka ? 'Kaka has decided' : ''); say(ok ? 'argwin' : 'arglose'); sfx(ok ? 'small' : 'ooh'); if (ok) { out = null; p.runs = 0; p.out = null; } await pause(1200); alive(tok); }
  }
  const heat = m.anger(p); m.apply(p, out); view.dance = null; hud();
  if (heat && view.aunty) { m.mood += heat; hud(); if (!p.zone || !['aunty', 'clothes'].includes(p.zone)) say('auntynear'); if (m.mood >= 100) { await confiscate(m, tok); alive(tok); } }
  await pause(m.over ? 500 : 650); alive(tok); stance(mode);
}
const stage = who => { if (who) { const q = who.root.position; view.scene2 = { on: [q.x, q.z] }; } };
async function replay(p, del, tok, mode) {
  const t = p.out ? p.out.t : p.boundary ? p.tc + 0.5 : p.catchTry.t, f = p.out?.how === 'run out' ? 'run' : p.stumps || p.pad ? 'stumps' : p.catchTry && Math.abs(p.catchTry.t - t) < 0.01 ? 'field' : 'ball', six = f === 'ball', from = six ? p.tc - 0.3 : t - 0.75, to = six ? Math.min(p.tc + 1.5, p.endT) : t + 0.45, d = view.dance; await pause(250); alive(tok);
  view.replay(p, del, f); view.dance = null; $('skip').hidden = false; for (let x = Math.max(-1.7, from - 1); x < from; x += 1 / 30) { view.ballPos && view.ballAt(x, view.ballPos); view.actors(x, 1 / 30); } view.cut = true; const L = { T: from, rate: six ? 0.45 : 0.32, replay: true, to, play: p, del, at: now() }; await new Promise(r => { L.res = r; game.live = L; const w = setInterval(() => { if (tok !== game.token) { clearInterval(w); r(); } if (L.done) clearInterval(w); }, 200); }); $('skip').hidden = true; alive(tok); view.cur.mode = mode; view.dance = d;
}
async function confiscate(m, tok) {
  view.auntyOut(); view.scene2 = { on: [view.world.aunty.walk.x, view.world.aunty.walk.z] }; sfx('ooh'); big('आंटी आ गई!', 'She is taking the ball'); await pause(1900); alive(tok); for (let i = 0; i < 2; i++) { bubble(view.aunty, AUNTY[(m.n + i) % AUNTY.length], 2300); speak(AUNTY[(m.n + i) % AUNTY.length]); await pause(2300); alive(tok); }
  m.spare(); m.mood = 30; view.setBall(m.ball); view.auntyBack(); view.scene2 = null; hud(); big('New ball', { tennis: 'Someone found a tennis ball', taped: 'Someone taped up an old ball', rubber: 'Only the rubber ball is left' }[m.ball]); await pause(1500);
}
export { DANCES, SWING, LEVELS };
