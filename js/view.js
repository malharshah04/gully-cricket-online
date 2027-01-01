// Draws the match. Everything on screen during a ball is a function of time, which makes replays exact.
import { THREE, Builder, canvasTex } from './build.js';
import { makeWorld } from './world.js';
import { PLACES } from './places.js';
import { DT, ZC, BALLS, sample, clamp } from './sim.js';
import { Person, POSES, DANCES, makeBat, aimBat, animal, SKINS, NAMES } from './people.js';

const V = THREE.Vector3, lerp = (a, b, u) => a + (b - a) * u, sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const A = new V(), B = new V(), C = new V(), D = new V(), F = new V();
const turn = (from, to, k) => { let d = (to - from) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return from + d * k; };

// Free a group's shapes and pictures on the graphics card.
const free = g => g.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.08;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 400); this.camPos = new V(6, 4, 7); this.camLook = new V(0, 1, -6); this.now = 0; this.shake = 0; this.quality = 1;
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true; this.scene.add(this.hemi, this.sun, this.sun.target);
    this.lampL = [0, 1].map(() => { const l = new THREE.PointLight('#ffd08a', 0, 34, 1.3); this.scene.add(l); return l; });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 12), new THREE.MeshStandardMaterial({ roughness: 0.7 })); this.ball.castShadow = true; this.scene.add(this.ball);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false })); this.blob.rotation.x = -Math.PI / 2; this.scene.add(this.blob);
    this.trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.28, depthWrite: false }), 12); this.trail.frustumCulled = false; this.scene.add(this.trail);
    this.fx = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 420); this.fx.frustumCulled = false; this.fxP = Array.from({ length: 420 }, () => ({ life: 0, p: new V(), v: new V(), s: 0.05, g: 9 })); this.fxI = 0; this.scene.add(this.fx); this.fx.setColorAt(0, new THREE.Color('#fff'));
    const ring = (r0, r1, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 36), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, side: 2 })); m.rotation.x = -Math.PI / 2; m.visible = false; this.scene.add(m); return m; };
    this.mark = ring(0.2, 0.3, '#ff2f6d'); this.mark2 = ring(0.02, 0.07, '#ffffff');
    this.arrow = new THREE.Group(); const ab = new Builder(); ab.box(-0.07, 0.07, 0, 0.01, -3.4, -1.2, '#fff'); const am = ab.mesh({ glow: true }); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 3), new THREE.MeshBasicMaterial({ color: '#fff' })); tip.rotation.x = -Math.PI / 2; tip.scale.y = 1; tip.position.z = -3.6; this.arrow.add(am, tip); this.arrow.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = 0.75; o.material.color.set('#ffe14d'); o.material.vertexColors = false; } }); this.arrow.position.y = 0.05; this.arrow.visible = false; this.scene.add(this.arrow);
    this.targets = []; this.size();
  }
  size() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.quality > 0.8 ? 1.75 : 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.portrait = w < h * 0.85; this.fov = this.portrait ? 66 : 47; this.cam.updateProjectionMatrix(); }

  setPlace(id, opt, sides) {
    if (this.world) { this.scene.remove(this.world.group); free(this.world.group); }
    this.id = id; this.P = PLACES[id]; this.opt = opt; const w = this.world = makeWorld(id, opt), s = w.sky; this.scene.add(w.group);
    this.scene.fog = new THREE.Fog(s.fog, opt.weather === 'monsoon' ? 22 : 55, opt.weather === 'monsoon' ? 120 : 210); this.scene.background = new THREE.Color(s.fog);
    this.hemi.color.set(s.hemi[0]); this.hemi.groundColor.set(s.hemi[1]); const flood = this.P.pro && opt.time === 'night'; this.hemi.intensity = s.hemi[2] * (flood ? 2.6 : opt.time === 'night' ? 2 : 1.5); if (flood) { this.hemi.color.set('#dfe8ff'); this.hemi.groundColor.set('#5d7a58'); } this.sun.color.set(flood ? '#f6f8ff' : s.sun); this.sun.intensity = flood ? 2.7 : s.si * 1.1; this.sun.position.set(...s.dir).add(A.set(0, 0, -9)); this.sun.target.position.set(0, 0, -9);
    const big = this.P.R ? 34 : 20, c = this.sun.shadow.camera; c.left = -big; c.right = big; c.top = big; c.bottom = -big; c.near = 1; c.far = 90; c.updateProjectionMatrix(); this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.lampL.forEach((l, i) => { const q = w.lamps[i]; l.intensity = q ? 70 : 0; if (q) l.position.set(...q); });
    this.smashed = new Set(); this.setSides(sides);
  }
  clearPeople() { for (const p of this.people || []) { this.scene.remove(p.root); free(p.root); } if (this.bat) { this.scene.remove(this.bat, this.bat2); free(this.bat); free(this.bat2); } if (this.guest) this.endGuest(); this.people = []; }
  add(o) { const p = new Person(o); this.scene.add(p.root); this.people.push(p); return p; }
  // sides = { bat:{shirt,trim,names,bat}, field:{shirt,trim,names} }
  setSides(sides) {
    this.clearPeople(); this.sides = sides; const P = this.P, pro = P.pro, mk = (side, i, extra = {}) => this.add({ skin: SKINS[(i * 3 + (side === sides.bat ? 0 : 1)) % 4], shirt: side.shirt, trim: side.trim, name: side.names?.[i] || NAMES[(i + (side.off || 0)) % 12], num: [7, 10, 18, 45, 11, 3, 23, 99, 1, 77, 8][i % 11], shorts: ['#39506b', '#5b4636', '#2f2f36', '#6a7b52'][i % 4], style: i % 3, beard: i % 4 === 2, pro, pants: side.shirt, ...extra });
    this.batter = mk(sides.bat, sides.bat.at || 0, pro ? { pads: true, gloves: '#ffffff', helmet: sides.bat.shirt } : {}); this.non = mk(sides.bat, (sides.bat.at || 0) + 1, pro ? { pads: true, gloves: '#ffffff', helmet: sides.bat.shirt } : {});
    this.bat = makeBat(sides.bat.bat || 'tape'); this.bat2 = makeBat('tape'); this.scene.add(this.bat, this.bat2);
    this.men = P.field.map((h, i) => { const kid = !pro && i === P.field.length - 1, m = mk(sides.field, i + 2, { scale: kid ? 0.78 : 1, cap: pro ? sides.field.shirt : i === 1 ? '#e4572e' : null }); m.home = h; m.id = i; m.kid = kid; return m; });
    this.bowler = mk(sides.field, 0); this.bowler.home = [0.58, -P.L - 7]; this.bowler.id = 'bowler'; this.keeper = mk(sides.field, 1, { gloves: pro ? '#f2b705' : null, cap: pro ? sides.field.shirt : null, pads: pro }); this.keeper.home = [0, 2.75]; this.keeper.id = 'keeper';
    this.field = [...this.men, this.bowler, this.keeper];
    this.fans = (this.world.fans || []).map((h, i) => { const f = this.add({ skin: SKINS[i % 4], shirt: ['#7768ae', '#f5f1e6', '#3bb273', '#e0457b'][i], shorts: '#5b4636', name: '', num: '', style: i, elder: i === 1, hair: i === 1 ? '#e8e4dc' : undefined, scale: i === 2 ? 0.85 : 1 }); f.root.position.set(h[0], 0.02, h[1]); f.root.rotation.y = h[0] > 0 ? -Math.PI / 2 : Math.PI / 2; return f; }); this.elder = this.fans[1];
    if (this.world.aunty) { const a = this.aunty = this.add({ aunty: true, shirt: '#c2185b', skin: SKINS[2], scale: 0.98 }); const pin = new Builder(); pin.cyl(0, 0, 0, 0.035, 0.34, '#c99a5f', 8); pin.cyl(0, 0, 0, 0.015, 0.5, '#a87344', 6); this.pin = pin.mesh(); this.pin.position.y = -0.31; this.pin.rotation.x = 1.2; a.R.E.add(this.pin); this.auntyHome(); } else this.aunty = null;
    for (const p of this.field) { p.root.position.set(p.home[0], 0, p.home[1]); p.root.rotation.y = Math.atan2(-p.home[0], -p.home[1]); } this.keeper.root.rotation.y = Math.PI;
    this.batter.root.position.set(-0.62, 0, -0.72); this.batter.root.rotation.y = Math.PI / 2; this.non.root.position.set(1.5, 0, -P.L - 0.4); this.cur = null; this.setBall(this.ballKind || P.ball); this.resetWickets();
    this.r.compile(this.scene, this.cam);
  }
  auntyHome() { const a = this.aunty, w = this.world.aunty; if (!a) return; a.root.position.copy(w.at); a.root.rotation.y = w.ry; this.auntyAt = 'home'; }
  setBall(k) { this.ballKind = k; this.ball.material.color.set({ tennis: '#d6f23a', taped: '#e8432e', rubber: '#ff5fa2', season: '#a81c22' }[k]); this.ball.material.emissive = new THREE.Color({ tennis: '#5a6a00', taped: '#4a1000', rubber: '#50102c', season: '#2c0000' }[k]); }
  resetWickets() { for (const w of this.world.wickets) for (const m of w.userData.parts) { m.position.copy(m.userData.home); m.rotation.set(0, 0, 0); } this.fallen = -1; }
  fall(i, t, from = 1) { const ps = this.world.wickets[i].userData.parts, n = ps.length; ps.forEach((m, k) => { const h = m.userData.home, u = Math.min(t, 1.1), a = k * 2.4, v = this.P.wicket === 'stumps' || this.P.wicket === 'sticks' ? (k > 2 ? 1.6 : 0.5) : 0.5 + k * 0.12; m.position.set(h.x + Math.sin(a) * v * u * 0.7, Math.max(0.05, h.y + (1.2 + k / n * 1.4) * u - 4.9 * u * u), h.z + from * (0.5 + v) * u); m.rotation.set(from * Math.min(u * (3 + k % 3), 1.5), u * a * 0.4, Math.sin(a) * u * 2); }); }

  // ---- one ball ----
  begin(del, mode) { this.cur = { del, play: null, mode, fired: new Set(), start: -1.75 }; this.resetWickets(); this.keeper.root.position.set(0, 0, 2.75); this.batter.sw = 1; this.dance = null; }
  resolve(play) { this.cur.play = play; }
  replay(play, del, focus) { this.cur = { del, play, mode: 'replay', focus, fired: new Set(), quiet: true }; this.resetWickets(); this.dance = null; }

  handBall(p, out) { const r = p.hand('R', out); return r; }
  ballAt(T, out) {
    const { del, play } = this.cur, n = del.path.length - 1;
    if (T <= 0) return this.handBall(this.bowler, out);
    if (T <= del.tc || !play) { const q = T / DT, i = Math.min(Math.floor(q), n); const a = del.path[i], b = del.path[Math.min(i + 1, n)], u = Math.min(1, q - i); out.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)); if (!play && T > del.tc) out.z += Math.min(0.4, (T - del.tc) * 6); return out; }
    const f = play.field;
    if (f && T >= f.t && !(play.zone && play.zoneT < f.t)) {
      const m = this.field.find(x => x.id === f.who), th = this.throwOf(play);
      if (th && T >= th.t1) return this.recv(play).hand('R', out);
      if (th && T >= th.t0) { const u = (T - th.t0) / (th.t1 - th.t0), d = Math.hypot(f.p[0] - th.x, f.p[2] - th.z); const s = th.s || (th.s = [f.p[0], 1.9, f.p[2]]); return out.set(lerp(s[0], th.x, u), lerp(s[1], 1.05, u) + Math.sin(u * Math.PI) * d * 0.07, lerp(s[2], th.z, u)); }
      return m.hand(f.oneHand ? 'R' : 'R', out);
    }
    return out.set(...sample(play.air, T));
  }
  recv(play) { const f = play.field; if (play.end === 0) return f.who === 'keeper' ? this.bowler : this.keeper; return f.who === 'bowler' ? this.keeper : this.bowler; }
  throwOf(play) {
    if (play._th !== undefined) return play._th; const f = play.field; if (!f || play.back == null || (play.out && play.out.how !== 'run out') || !play.hit) return (play._th = null);
    const z = play.end === 0 ? 0.1 : -this.P.L - 0.1, x = 0.35, d = Math.hypot(f.p[0] - x, f.p[2] - z); if (d < 2.5) return (play._th = null); const t1 = Math.max(play.back, f.t + 0.5 + d / 24), t0 = Math.max(f.t + (f.kind === 'dive' ? 0.85 : 0.35), t1 - d / 17); return (play._th = { t0, t1, x, z, d });
  }

  actors(T, dt) {
    const { del, play, mode } = this.cur, P = this.P, tc = del.tc, now = this.now, k = 1 - Math.exp(-dt * 16), after = play && T > tc, b = this.ballPos;
    // bowler
    const bw = this.bowler, hb = bw.home; let busy = null;
    const fpos = (m, tx, tz) => { m.root.position.x = tx; m.root.position.z = tz; };
    if (T < 0.75) { const u = clamp((T + 1.75) / 1.75, 0, 1.25); fpos(bw, 0.58, lerp(hb[1], -P.L + 0.15, Math.min(u, 1)) + Math.max(0, T) * 1.6); bw.root.rotation.y = 0; bw.pose(T < -1.72 ? POSES.idle(now) : POSES.bowl(T), T < -0.42 ? k : Math.min(1, k * 2.2)); }
    // fielders
    for (const m of this.field) {
      if (m === bw && T < 0.75) continue;
      const f = play && play.field, tr = play && play.catchTry, mine = after && ((f && f.who === m.id) || (tr && tr.who === m.id && tr.t > T - 1.2)), g = mine ? (tr && tr.who === m.id && T < tr.t + 0.25 ? tr : f && f.who === m.id ? f : null) : null, home = m === bw ? [0.6, -P.L + 2.2] : m.home, p = m.root.position;
      if (g) { this.fieldBall(m, g, T, dt, k, play); continue; }
      const th = play && this.throwOf(play), rec = after && th && this.recv(play) === m;
      if (rec && T > tc + 0.3) { const tx = th.x + 0.25, tz = th.z + (play.end === 0 ? 0.35 : -0.35), d = Math.hypot(tx - p.x, tz - p.z); if (d > 0.1) { const st = Math.min(d, 5 * dt); p.x += (tx - p.x) / d * st; p.z += (tz - p.z) / d * st; } m.root.rotation.y = turn(m.root.rotation.y, Math.atan2(b.x - p.x, b.z - p.z), k); m.pose(d > 0.25 ? POSES.run(now) : POSES.stand(), k); if (T > th.t1 - 0.35 && T < th.t1 + 0.02) { m.reach('L', b); m.reach('R', b); } else if (T >= th.t1) { const u = clamp((T - th.t1) / 0.16, 0, 1); C.set(th.x - 0.2, lerp(1, 0.75, u), th.z); m.reach('R', C, 1); if (play.out && play.out.how === 'run out') { this.fall(play.end === 0 ? 0 : 1, Math.max(0, T - play.out.t), play.end === 0 ? -1 : 1); } } continue; }
      if (this.dance && this.dance.side === 'field' && T > this.dance.t) { m.pose(DANCES[(this.dance.n + (m.id === 'keeper' ? 1 : 0)) % DANCES.length].f(now + (m.home[0] || 0)), k); m.root.rotation.y = turn(m.root.rotation.y, Math.atan2(this.camPos.x - p.x, this.camPos.z - p.z), k * 0.4); continue; }
      const busy2 = after && T < (play.endT || 0), d = Math.hypot(home[0] - p.x, home[1] - p.z);
      if (!busy2 && d > 0.15) { const st = Math.min(d, 3.4 * dt); p.x += (home[0] - p.x) / d * st; p.z += (home[1] - p.z) / d * st; p.y = 0; m.root.rotation.y = turn(m.root.rotation.y, Math.atan2(home[0] - p.x, home[1] - p.z), k); m.pose(POSES.walk(now * 1.3), k); continue; }
      const look = Math.atan2((after ? b.x : 0) - p.x, (after ? b.z : 0) - p.z); m.root.rotation.y = turn(m.root.rotation.y, m === this.keeper && !after ? Math.PI : look, k); p.y = lerp(p.y, 0, k);
      if (m === this.keeper) { m.pose(after && T > tc + 0.4 ? POSES.stand() : POSES.keep(now), k); if (after && !play.hit && f && f.who === 'keeper'); } else m.pose(T > -1 && T < tc + 1.6 ? POSES.ready(now + home[0]) : POSES.idle(now + home[0]), k);
    }
    this.batsmen(T, dt, k);
  }
  fieldBall(m, g, T, dt, k, play) {
    const p = m.root.position, tc = play.tc, hx = m === this.bowler ? 0.6 : m.home[0], hz = m === this.bowler ? -this.P.L + 2.2 : m.home[1], b = this.ballPos;
    const from = g.dropped ? [play.catchTry.sx ?? hx, play.catchTry.sz ?? hz] : [hx, hz], dx = g.p[0] - from[0], dz = g.p[2] - from[1], d = Math.hypot(dx, dz) || 0.01, t0 = g.dropped ? play.catchTry.t + 0.3 : tc + 0.22, t1 = g.t, yaw = d > 0.5 ? Math.atan2(dx, dz) : Math.atan2(-g.p[0], -g.p[2]);
    const off = g.kind === 'dive' ? 1.25 : g.kind === 'jump' ? 0.12 : g.kind === 'pick' ? 0.42 : 0.38, go = Math.max(0, d - off), sx = from[0] + dx / d * go, sz = from[1] + dz / d * go; g.sx = sx; g.sz = sz;
    const u = clamp((T - t0) / Math.max(0.15, t1 - t0 - (g.kind === 'dive' ? 0.05 : 0.02)), 0, 1), e = g.kind === 'dive' ? u : u < 1 ? u * (2 - u) * 0.35 + u * 0.65 : 1; let y = 0;
    p.x = lerp(from[0], sx, e); p.z = lerp(from[1], sz, e);
    const faceBall = Math.atan2(b.x - p.x, b.z - p.z), lead = t1 - T, th = this.throwOf(play), since = T - t1;
    if (g.kind === 'dive' && since > 0) { const sl = Math.min(since, 0.35) * 1.6; p.x += dx / d * sl; p.z += dz / d * sl; }
    m.root.rotation.y = turn(m.root.rotation.y, g.kind === 'dive' || (lead > 0.35 && d > 1) ? yaw : lead > -0.1 ? faceBall : m.root.rotation.y, k * 1.2);
    A.set(...g.p); const isOut = play.out && play.out.t === g.t && play.out.how !== 'run out';
    if (g.kind === 'dive') {
      if (lead > 0.34) m.pose(POSES.run(this.now, 1.1), k);
      else if (since < 0.9) { const fl = clamp(1 - Math.abs(lead) / 0.34, 0, 1); y = since < 0 ? Math.sin(clamp((0.34 - lead) / 0.34, 0, 1) * Math.PI * 0.55) * Math.max(0.05, Math.min(0.9, g.p[1]) - 0.25) : lerp(Math.max(0.05, Math.min(0.9, g.p[1]) - 0.25), 0, clamp(since / 0.14, 0, 1)); const low = since < 0 ? -0.5 * sm((0.34 - lead) / 0.34) : -0.5 - 0.18 * clamp(since / 0.14, 0, 1); const q = since > 0.14 ? POSES.prone() : POSES.dive(); q.y = low; m.pose(q, Math.min(1, k * 2)); if (since < 0) { m.root.position.y = y; B.copy(b); m.reach('R', B, fl); if (!g.oneHand) { C.copy(b); C.x += 0.05; m.reach('L', C, fl); } } }
      else if (isOut && this.dance) m.pose(DANCES[this.dance.n].f(this.now), k); else if (since < 1.25) m.pose(POSES.kneel(), k); else m.pose(isOut ? DANCES[0].f(this.now) : POSES.stand(), k);
      p.y = y;
      if (since > 0 && since < 0.9 && since < 0.2) this.once('slide' + m.id, () => this.burst([p.x, 0.1, p.z], ['#c9b08a', '#a8906b', '#e6d5b4'], 16, 2, 0.06));
    } else if (g.kind === 'jump') {
      const h = Math.max(0.1, g.p[1] - 1.92); y = Math.abs(lead) < 0.32 ? h * (1 - (lead / 0.32) ** 2) : 0; p.y = Math.max(0, y); m.pose(Math.abs(lead) < 0.34 ? POSES.jump() : lead > 0 ? POSES.run(this.now) : isOut ? DANCES[this.dance?.n || 0].f(this.now) : POSES.stand(), Math.min(1, k * 1.6)); if (lead < 0.45 && since < 0.1) { const w = clamp(1 - lead / 0.45, 0, 1); m.reach('R', since < 0 ? b : A, w); if (!g.oneHand) m.reach('L', since < 0 ? b : A, w); }
    } else {
      p.y = 0; const low = g.p[1] < 0.6, pk = clamp(1 - Math.abs(lead) / 0.3, 0, 1); m.pose(lead > 0.3 && e < 0.97 && d > 0.9 ? POSES.run(this.now) : low ? POSES.pick(since > 0 ? clamp(1 - since / 0.3, 0, 1) : Math.max(pk, 0.5)) : since > 0.25 && isOut ? DANCES[this.dance?.n || 0].f(this.now) : POSES.stand(), Math.min(1, k * 1.4));
      if (lead < 0.4 && since < 0.06) { const w = clamp(1 - lead / 0.4, 0, 1), tg = since < 0 ? b : A; m.reach('R', tg, w); if (!g.oneHand) { C.copy(tg); m.reach('L', C, w); } } else if (since >= 0.06 && since < 0.4 && !isOut && !low) { C.set(p.x, 1.05, p.z); m.reach('R', C, 0.7); m.reach('L', C, 0.7); }
    }
    if (isOut && since > 0.5) m.root.rotation.y = turn(m.root.rotation.y, Math.atan2(this.camPos.x - p.x, this.camPos.z - p.z), k * 0.5);
    if (th && T > th.t0 - 0.3 && T < th.t0 + 0.35) { m.root.rotation.y = turn(m.root.rotation.y, Math.atan2(th.x - p.x, th.z - p.z), k * 2); m.pose(POSES.throw(clamp((T - th.t0 + 0.3) / 0.45, 0, 1)), Math.min(1, k * 2)); if (T < th.t0) { m.root.updateMatrixWorld(true); const h = m.hand('R', D); th.s = [h.x, h.y, h.z]; } }
  }
  batsmen(T, dt, k) {
    const { del, play } = this.cur, P = this.P, tc = del.tc, m = this.batter, n = this.non, b = this.ballPos, now = this.now, shot = play && play.shot, L = P.L;
    const ran = play && play.hit ? play.ran || 0 : 0, tr = tc + 0.42, ends = ran ? tr + ran * play.runT : 0, running = ran && T > tr;
    const sw = shot && shot.kind === 'switch' && T > tc - 0.55 && T < tc + 0.9 ? -1 : 1, kind = shot && shot.kind;
    const spot = (who, u, x) => { const leg = Math.floor(u), f = u - leg, fwd = (leg % 2 === 0) === (who === m), z0 = -0.72, z1 = -L + 0.55; who.root.position.set(x, 0, lerp(fwd ? z0 : z1, fwd ? z1 : z0, clamp(f, 0, 1))); who.root.rotation.y = turn(who.root.rotation.y, fwd ? Math.PI : 0, k); };
    if (running) {
      const lim = play.out && play.out.how === 'run out' ? ran - 0.07 : ran - 0.0001, u = Math.min((T - tr) / play.runT, lim), going = (T - tr) / play.runT < lim; spot(m, u, -1); spot(n, u, 1.15);
      const out = play.out && play.out.how === 'run out' && T > play.out.t; m.pose(going ? POSES.run(now) : out ? POSES.sad() : POSES.stand(), k); n.pose(going ? POSES.run(now + 0.3) : POSES.stand(), k);
    } else {
      n.root.position.set(1.5, 0, lerp(-L - 0.4, -L + 0.7, clamp(T / 0.8, 0, 1))); n.root.rotation.y = turn(n.root.rotation.y, 0, k); n.pose(this.dance && this.dance.side === 'bat' && T > this.dance.t ? DANCES[this.dance.n].f(now) : POSES.stand(), k);
      const yaw = Math.PI / 2 * sw; m.root.rotation.y = turn(m.root.rotation.y, yaw, sw < 0 || T > tc ? k * 1.5 : k); const stepX = clamp((play ? play.air.path[0][0] : 0) * 0.45, -0.35, 0.45) * sm((T - tc + 0.45) / 0.35) * (T < tc + 0.8 ? 1 : 0.4); m.root.position.x = lerp(m.root.position.x, -0.64 * sw + stepX, k); m.root.position.z = lerp(m.root.position.z, kind === 'scoop' ? -0.5 : -0.72, k); m.root.position.y = 0;
    }
    const swing = shot && shot.t != null && shot.kind, w = swing ? T - (shot.t + 0.13) : -9; // seconds from the bat reaching the ball line
    const bob = Math.sin(now * 5) * 0.015, S = (x, y, z) => new V(x, y, z), key = [];
    const cp = play ? play.air.path[0] : [0, 0.8, ZC]; A.set(cp[0], cp[1], cp[2]); m.root.updateMatrixWorld(true); const lb = m.root.worldToLocal(A.clone()); lb.x = clamp(lb.x, -0.3, 0.6); lb.z = clamp(lb.z, 0.25, 1.05); lb.y = clamp(lb.y, 0.15, 1.7);
    const tall = lb.y > 1.0 ? clamp((lb.y - 1) / 0.35, 0, 1) : 0, hitDir = S(0.08, -1, 0.25).lerp(S(0.15, 0.05, 1), tall).normalize(); if (kind === 'scoop') hitDir.set(0.75, -0.25, 0.5).normalize(); const hitGrip = lb.clone().addScaledVector(hitDir, -0.58);
    const idle = [S(0.06, 0.78 + bob, 0.34), S(-0.3, -1, 0.25)], up = kind === 'block' ? [S(-0.02, 0.95, 0.35), S(-0.5, -0.7, 0.1)] : kind === 'heli' ? [S(-0.36, 1.2, 0.12), S(-0.5, 0.8, -0.2)] : [S(-0.34, 1.12, 0.2), S(-0.75, 0.62, 0.05)];
    key.push([-1.2, ...idle], [-0.5, ...idle], [-0.2, ...up], [-0.13, ...up], [0, hitGrip, hitDir]);
    if (kind === 'block') key.push([0.5, hitGrip, hitDir], [0.9, ...idle]);
    else if (kind === 'heli') key.push([0.09, S(0.38, 1.2, 0.4), S(0.8, 0.5, 0.2)], [0.18, S(0.15, 1.6, 0.2), S(0.2, 0.95, -0.4)], [0.27, S(0, 1.68, 0.12), S(-0.9, 0.1, -0.3)], [0.36, S(0.1, 1.66, 0.2), S(0.1, -0.1, -1)], [0.46, S(0.15, 1.6, 0.25), S(0.9, 0.3, -0.1)], [0.9, S(0.1, 1.4, 0.2), S(-0.2, 0.7, -0.7)], [1.4, ...idle]);
    else if (kind === 'scoop') key.push([0.12, S(0.2, 1.1, 0.5), S(0.2, 0.9, 0.3)], [0.5, S(0.05, 1.35, 0.35), S(-0.5, 0.8, -0.1)], [1.1, ...idle]);
    else if (kind === 'ground') key.push([0.12, S(0.42, 1.1, 0.5), S(0.75, 0.3, 0.45)], [0.28, S(0.3, 1.4, 0.3), S(0.3, 0.85, -0.3)], [0.8, S(0.3, 1.4, 0.3), S(0.3, 0.85, -0.3)], [1.3, ...idle]);
    else key.push([0.1, S(0.45, 1.15, 0.45), S(0.8, 0.45, 0.3)], [0.24, S(0.12, 1.5, 0.15), S(-0.1, 0.75, -0.65)], [0.9, S(0.08, 1.5, 0.12), S(-0.3, 0.6, -0.75)], [1.4, ...idle]);
    let i = 0; while (i < key.length - 2 && key[i + 1][0] < w) i++; const a = key[i], z = key[i + 1], u = sm((w - a[0]) / (z[0] - a[0])), grip = a[1].clone().lerp(z[1], u), dir = a[2].clone().lerp(z[2], u).normalize();
    const party = this.dance && this.dance.side === 'bat' && T > this.dance.t, outNow = play && play.out && T > play.out.t + 0.35;
    if (running) { grip.set(-0.2, 0.95, 0.35); dir.set(-0.1, -0.2, 1).normalize(); }
    else if (party) { m.pose(DANCES[this.dance.n].f(now), k); m.root.rotation.y = turn(m.root.rotation.y, Math.atan2(this.camPos.x - m.root.position.x, this.camPos.z - m.root.position.z), k * 0.5); }
    else if (outNow) { m.pose(this.arguing ? POSES.argue(now) : POSES.sad(), k); grip.set(-0.25, 0.7, 0.2); dir.set(-0.1, -1, 0.2).normalize(); }
    else { const act = swing ? clamp(1 - Math.abs(w) / 0.4, 0, 1) : 0, tw = swing ? clamp((w + 0.25) / 0.45, 0, 1) : 0, low = kind === 'scoop' ? 0.34 * act : lb.y < 0.5 ? 0.16 * act : 0; m.pose({ y: -0.1 - low + bob * 0.4, lean: 0.32 + act * 0.12, hl: 0.35 + act * 0.35 + low * 1.2, kl: 0.55 + low * 2, hr: 0.25 + low * 1.5, kr: 0.5 + low * 2.4, spread: 0.24 + act * 0.1, head: 1.25 * (T < tc + 0.1 ? 1 : 0.5), twist: -0.25 + tw * (kind === 'block' ? 0.1 : 0.85), nod: 0.05 }, Math.min(1, k * 1.5)); }
    m.root.updateMatrixWorld(true);
    if (party || (outNow && this.arguing)) { m.hand('R', A); A.y += 0.02; F.set(0, 0, 1); aimBat(this.bat, A, B.set(0, 1, 0.1), F); }
    else { A.copy(grip); m.root.localToWorld(A); B.copy(dir).transformDirection(m.root.matrixWorld); F.set(0, 0, -1).applyAxisAngle(B.set(...B.toArray()), 0); F.set(play && play.angle ? Math.sin(play.angle * Math.PI / 180) * 0.6 : 0, 0.05, -1); aimBat(this.bat, A, B, F); C.copy(B).multiplyScalar(0.07).add(A); D.copy(B).multiplyScalar(-0.03).add(A); m.reach('R', C); m.reach('L', D); }
    n.root.updateMatrixWorld(true); n.hand('R', A); aimBat(this.bat2, A, B.set(0, -1, 0.25).applyAxisAngle(A.clone().set(0, 1, 0), n.root.rotation.y), F.set(0, 0, 1));
  }

  once(id, f) { if (!this.cur || this.cur.fired.has(id)) return; this.cur.fired.add(id); f(); }
  burst(p, colors, n, sp, size = 0.07, g = 7, life = 0.9) { for (let i = 0; i < n; i++) { const q = this.fxP[this.fxI = (this.fxI + 1) % 420]; q.p.set(...p); const a = Math.random() * 6.283, e = Math.random() * 2 - 0.6; q.v.set(Math.cos(a) * sp * Math.random(), e * sp * 0.8 + sp * 0.3, Math.sin(a) * sp * Math.random()); q.life = q.max = life * (0.5 + Math.random() * 0.7); q.s = size * (0.5 + Math.random()); q.g = g; q.c = colors[i % colors.length]; this.fx.setColorAt(this.fxI, new THREE.Color(q.c)); } this.fx.instanceColor.needsUpdate = true; }
  fireworks() { const big = this.P.R ? 2.2 : 1; for (let i = 0; i < 4; i++) setTimeout(() => this.burst([(Math.random() - 0.5) * 22 * big, (11 + Math.random() * 6) * big, -28 * big], ['#ffd23f', '#ff5f6d', '#62e0c8', '#c79bff'], 70, 9 * big, 0.17 * big, 3, 1.5), i * 330); }
  powder(p) { this.burst(p, ['#ff2e88', '#ffcf1f', '#22c55e', '#2f8bff', '#a855f7'], 90, 4.5, 0.13, 1.6, 1.6); }

  // ---- visitors: cow, scooter, chai ----
  startGuest(kind) {
    const g = new THREE.Group(), W = Math.min(this.P.R || 12, 12), lane = this.id === 'lane'; let step = () => {}, sp = 2.2;
    if (kind === 'cow' || kind === 'dog') { const a = animal(kind); g.add(a.g); step = a.step; sp = kind === 'dog' ? 4.4 : 2.1; }
    else if (kind === 'scooter') { const b = new Builder(); b.ball(0, 0.5, -0.42, 0.24, 0.27, 0.42, '#e0a526', 2).cube(0, 0.3, 0.1, 0.3, 0.07, 0.6, '#e0a526').cube(0, 0.55, 0.42, 0.36, 0.55, 0.07, '#e0a526', 0.25).cube(0, 0.76, -0.34, 0.26, 0.09, 0.66, '#2a2320').cube(0, 0.95, 0.5, 0.56, 0.05, 0.05, '#222').ball(0, 0.92, 0.56, 0.11, 0.11, 0.09, '#fff3c9', 1); for (const s of [-0.55, 0.55]) b.cyl(0, 0.2, s, 0.2, 0.11, '#1e1e22', 14, 1, 0, Math.PI / 2); g.add(b.mesh()); const p = new Person({ shirt: '#f5f1e6', skin: SKINS[1], name: '', num: '', helmet: '#b3261e' }); p.root.position.set(0, -0.02, -0.25); p.pose({ y: -0.05, hl: 1.3, hr: 1.3, kl: 1.4, kr: 1.4, al: 1.1, ar: 1.1, el: 0.3, er: 0.3 }); g.add(p.root); sp = 6; }
    else { const p = new Person({ shirt: kind === 'coolie' ? '#c62828' : '#f5f1e6', skin: SKINS[1], name: '', num: '', shorts: kind === 'coolie' ? '#f5f1e6' : '#6b7b8c', cap: kind === 'chai' ? '#f5f1e6' : '#c62828' }); g.add(p.root); const b = new Builder(); if (kind === 'chai') { b.cyl(0, 0, 0, 0.13, 0.22, '#c9ccd1', 12, 0.8); b.cyl(0, 0.14, 0, 0.05, 0.06, '#999', 8); b.cube(0.17, 0.03, 0, 0.14, 0.03, 0.03, '#c9ccd1', 0, 0, 0.5); const m = b.mesh(); m.position.y = -0.44; p.R.E.add(m); } else { b.cube(0, 0.42, 0, 0.75, 0.3, 0.45, '#2f6fb0').cube(0.05, 0.69, 0, 0.6, 0.24, 0.4, '#8a5a33'); p.headG.add(b.mesh()); } step = t => p.pose({ ...POSES.walk(t * 1.15), ...(kind === 'coolie' ? { al: 2.8, el: 0.5 } : {}) }); sp = 2.5; }
    const pts = lane && kind !== 'chai' ? [[2.6, -35], [2.4, -12], [0, -8.5], [-2.6, -12], [-2.4, -35]] : lane ? [[6.2, -8], [1, -8.6], [-4, -14], [-6.2, -20]] : [[W * (this.id === 'platform' ? 0.42 : this.id === 'terrace' ? 0.7 : 1), -9], [0, -7.5], [-W * (this.id === 'platform' ? 0.42 : this.id === 'terrace' ? 0.7 : 1), -11]];
    const path = new THREE.CatmullRomCurve3(pts.map(p => new V(p[0], 0, p[1])), false, 'centripetal'), len = path.getLength(); this.scene.add(g); this.guest = { g, step, path, len, sp: Math.max(sp, len / 6.5), d: 0, kind }; return len / this.guest.sp;
  }
  endGuest() { if (this.guest) { this.scene.remove(this.guest.g); free(this.guest.g); this.guest = null; } }

  // ---- every frame ----
  frame(T, dt, real = dt) {
    this.now += real; const now = this.now, c = this.cur, k = 1 - Math.exp(-real * 5); this.ballPos ||= new V(0, 1, -10);
    if (c) { this.ballAt(T, this.ballPos); this.actors(T, Math.max(dt, 0.0001)); if (T <= 0 || (c.play && c.play.field && T >= c.play.field.t)) { this.scene.updateMatrixWorld(); this.ballAt(T, this.ballPos); } this.events(T); this.ball.visible = !(T < -1.75); }
    else { this.ball.visible = false; for (const m of this.field) m.pose(m === this.keeper ? POSES.keep(now) : POSES.idle(now + m.home[0]), k); this.cur = { del: { tc: 9, path: [[0, 1, 0]] }, play: null, fired: new Set() }; this.dance = this.menuDance && now < this.menuDance[1] ? { side: 'bat', n: this.menuDance[0], t: -99 } : null; this.batsmen(-5, real, k); this.cur = null; }
    this.ball.position.copy(this.ballPos); this.ball.rotation.x += dt * 20; this.ball.scale.setScalar(clamp(this.ballPos.distanceTo(this.cam.position) / 13, 1, 3.2)); this.blob.position.set(this.ballPos.x, 0.03, this.ballPos.z); this.blob.visible = this.ball.visible && this.ballPos.y > 0.1 && this.ballPos.y < 30; this.blob.scale.setScalar(this.ball.scale.x * (1 + this.ballPos.y * 0.08)); this.blob.material.opacity = 0.4 / (1 + this.ballPos.y * 0.15);
    const m4 = this._m ||= new THREE.Matrix4(), h = this._h ||= []; if (dt > 0) { h.unshift(this.ballPos.clone()); h.length = Math.min(h.length, 13); } for (let i = 0; i < 12; i++) { const q = h[i + 1], far = q && i && h[i].distanceTo(q) > 2.5; m4.makeScale(...(q && !far && this.ball.visible && c && T > 0 ? [1, 1, 1].map(() => this.ball.scale.x * (1 - i / 12)) : [0, 0, 0])); if (q) m4.setPosition(q); this.trail.setMatrixAt(i, m4); } this.trail.instanceMatrix.needsUpdate = true;
    for (const f of this.fans) { f.pose(this.world.cheerNow > 0.2 || this.party > 0 ? { ...DANCES[(f.o.style || 0) % 2].f(now + f.o.style) } : f.elder ? POSES.idle(now) : { ...POSES.sit(now + (f.o.style || 0) * 2) }, k); } this.party = Math.max(0, (this.party || 0) - real);
    if (this.aunty) this.auntyFrame(now, real, k);
    if (this.guest) { const g = this.guest; g.d += g.sp * real; const u = Math.min(1, g.d / g.len); g.path.getPointAt(u, g.g.position); g.path.getTangentAt(u, A); g.g.rotation.y = Math.atan2(A.x, A.z); g.step(now); if (u >= 1) this.endGuest(); }
    this.fxP.forEach((q, i) => { if (q.life <= 0) { if (q.on) { m4.makeScale(0, 0, 0); this.fx.setMatrixAt(i, m4); q.on = false; } else if (!q.init) { m4.makeScale(0, 0, 0); this.fx.setMatrixAt(i, m4); q.init = true; } return; } q.on = true; q.life -= real; q.v.y -= q.g * real; q.p.addScaledVector(q.v, real); if (q.p.y < 0.03 && this.id !== 'terrace') { q.p.y = 0.03; q.v.multiplyScalar(0.5); q.v.y = 0; } const s = q.s * Math.max(0.01, q.life / q.max); m4.makeRotationY(i + now * 4).scale(A.set(s, s, s)).setPosition(q.p); this.fx.setMatrixAt(i, m4); }); this.fx.instanceMatrix.needsUpdate = true;
    for (const t of this.targets) t.m.rotation.y = now * 0; this.world.update(now, real); this.camera(T, real); this.r.render(this.scene, this.cam);
  }
  auntyFrame(now, dt, k) {
    const a = this.aunty, w = this.world.aunty, mood = this.mood || 0, p = a.root.position;
    if (this.auntyAt === 'home') { const ang = mood > 55; a.pose(ang ? { lean: 0.2, ar: 2.1 + Math.sin(now * 9) * 0.35, er: 0.8, rz: 0.3, al: 0.4, az: 0.8, el: 1.9, twist: Math.sin(now * 3) * 0.15 } : { lean: 0.12, al: 0.5, ar: 0.5, el: 1.1, er: 1.1, head: Math.sin(now * 0.5) * 0.4 }, k); this.pin.visible = ang; }
    else { this.pin.visible = true; const to = this.auntyAt === 'out' ? w.walk : w.out, d = Math.hypot(to.x - p.x, to.z - p.z); if (d > 0.1) { const st = Math.min(d, dt * 3.4); p.x += (to.x - p.x) / d * st; p.z += (to.z - p.z) / d * st; a.root.rotation.y = turn(a.root.rotation.y, Math.atan2(to.x - p.x, to.z - p.z), k); a.pose({ ...POSES.walk(now * 1.4), side: Math.sin(now * 8) * 0.07 }, k); } else if (this.auntyAt === 'back') this.auntyHome(); else { a.root.rotation.y = turn(a.root.rotation.y, Math.atan2(this.camPos.x - p.x, this.camPos.z - p.z), k); a.pose({ lean: 0.14, ar: 2 + Math.sin(now * 10) * 0.5, er: 0.7, rz: 0.3, al: 0.3, az: 0.9, el: 2, nod: Math.sin(now * 10) * 0.08 }, k); } }
  }
  auntyOut() { if (!this.aunty) return; this.auntyAt = 'out'; this.aunty.root.position.copy(this.world.aunty.out); }
  auntyBack() { if (this.auntyAt === 'out') this.auntyAt = 'back'; }

  events(T) {
    const { play: p, del, quiet } = this.cur, hit = (id, t, f) => { if (T >= t) this.once(id, f); }, say = (n, ...a) => { if (!quiet) this.on?.(n, ...a); else if (n === 'bat' || n === 'bounce' || n === 'stumps' || n === 'glass') this.on?.(n, ...a); };
    hit('rel', 0, () => say('release')); if (del.tb) hit('b0', del.tb, () => { const q = del.path[Math.round(del.tb / DT)]; say('bounce', 1); this.burst([q[0], 0.05, q[2]], this.opt.weather === 'monsoon' ? ['#dcebf2', '#b9cdd6'] : ['#cdb892', '#b59d76'], 9, 1.4, 0.05); });
    if (!p) return;
    if (p.hit) hit('bat', p.tc, () => { say('bat', p); if (p.timing === 'perfect') { this.shake = 0.12; this.burst(p.air.path[0], ['#ffffff', '#ffe14d'], 14, 3, 0.05, 2, 0.4); } });
    p.ev.forEach((e, i) => hit('e' + i, e.t, () => { if (e.id === 'bounce') say('bounce', clamp(e.v / 8, 0.1, 1)); else { if (e.id === 'window' || e.id === 'office') { if (e.v > 7) { this.world.smash(e.box); say('glass'); this.burst(e.p, ['#d8f3fb', '#a9dcec', '#ffffff'], 46, 4, 0.09); } } else if (e.id === 'sea') this.burst(e.p, ['#eaf7fa', '#9fd6e0'], 50, 5, 0.12); else if (e.id === 'castle') this.burst(e.p, ['#d1ab68', '#c79d58'], 50, 4, 0.14); else if (e.id === 'scooter' || e.id === 'tank') say('clang', e.id); else if (!e.edge) say('thud'); say('zone', e); } }));
    if (p.stumps) { hit('st', p.stumps, () => { say('stumps'); this.shake = 0.1; }); if (T > p.stumps) this.fall(0, T - p.stumps); }
    if (p.catchTry) hit('ct', p.catchTry.t, () => say(p.catchTry.ok ? 'catch' : 'drop', p)); if (p.field && !p.catchTry?.ok) hit('fd', p.field.t, () => say('gather', p));
    if (p.out) hit('out', p.out.t, () => say('out', p)); if (p.zone) hit('zn', p.zoneT, () => { if (p.boundary) { this.world.cheer(1); this.party = 3; if (p.boundary === 6 && this.opt.fest === 'diwali') this.fireworks(); } if (p.boundary && this.opt.fest === 'holi') this.powder([0, 2, -4]); say('score', p); });
  }
  camera(T, dt) {
    const c = this.cur, P = this.P, L = P.L, b = this.ballPos, pos = A, look = B; let k = 1 - Math.exp(-dt * 4.5), fov = this.fov; this.keeper.root.visible = true;
    if (this.photo) { const q = (this.dance?.side === 'field' ? this.bowler : this.batter).root.position, d = this.portrait ? 6.4 : 3.3, e = q.z < -10 ? -1 : 1; pos.set(q.x + 1, 1.5, q.z + d * (this.dance?.side === 'field' ? 1 : e)); look.set(q.x, 1.15, q.z); k = 1; fov = 47; }
    else if (this.scene2) { const s = this.scene2, t = s.on; pos.set(t[0] + 2.4, 1.9, t[1] - 3.2); if (this.id === 'lane') pos.set(t[0] + 2.6, 1.9, t[1] + 3.6); look.set(t[0], 1.15, t[1]); k = 1 - Math.exp(-dt * 3); }
    else if (!c) { const t = this.now * 0.1, w = P.R ? 15 : this.id === 'lane' || this.id === 'platform' ? 4.4 : 7; pos.set(Math.sin(t) * w, 2.5 + Math.sin(t * 1.7) * 0.5, -6 + Math.cos(t) * 11); if (pos.z > 6) pos.z = 6; look.set(0, 1.5, -8 + Math.sin(t * 0.5) * 2); if (this.menuCam) { pos.set(...this.menuCam[0]); pos.x += Math.sin(t * 2) * 0.35; look.set(...this.menuCam[1]); } }
    else if (c.mode === 'replay') {
      const p = c.play, f = c.focus; k = 1 - Math.exp(-dt * 30); fov = 40;
      if (f === 'stumps') { pos.set(1.9, 0.55, 2.6); look.set(0, 0.55, -0.6); } else if (f === 'field') { const q = p.field.p, d = Math.hypot(q[0], q[2] + 6) || 1, x = q[0] - q[0] / d * 4.2 + 1.1, z = q[2] - (q[2] + 6) / d * 4.2 + 1.1; pos.set(x, 1.15, z); look.set(q[0], Math.max(0.7, q[1] * 0.75), q[2]).lerp(b, 0.35); } else if (f === 'run') { pos.set(4.4, 1, p.end ? -L + 1.5 : 1.3); if (this.id === 'lane') pos.x = 4.2; look.set(0, 0.7, p.end ? -L : 0); } else { const tc = p.tc; if (T < tc + 0.25) { pos.set(2.6, 0.9, -3.2); look.set(0, 0.95, -0.7); } else { const q = sample(p.air, T - 0.28); pos.set(q[0] * 0.9, q[1] * 0.85 + 1.2, q[2] * 0.82 + 2.2); look.copy(b); k = 1 - Math.exp(-dt * 12); } fov = 46; }
    } else {
      const bat = c.mode === 'bat', hit = c.play && c.play.hit && T > c.play.tc, pt = this.portrait;
      if (bat) { pos.set(0.45, pt ? 2.5 : 2.05, pt ? 5.1 : 4.5); look.set(0, pt ? 0.75 : 0.85, -7); if (T < (c.del.tc || 1) + 0.35) this.keeper.root.visible = false; } else { pos.set(-0.75, pt ? 3.1 : 2.55, -L - (pt ? 6.6 : 5.6)); look.set(0, 0.5, -1); if (pt) { fov = 50; look.y = -0.6; } }
      if (hit) { const d = Math.hypot(b.x, b.z); look.lerp(b, 0.9); look.y = Math.max(0.6, b.y * 0.85); if (bat && b.z > 1.5 && !P.R) pos.set(0.4, 2.6, -5.5); else if (P.R) { const u = clamp((d - 7) / 26, 0, 0.92), away = (bat ? b.z < 2 : b.z > -L) ? 1 : -1; pos.lerp(C.set(b.x * 0.82, 4 + d * 0.04, b.z + (bat ? 11.5 : -11.5) * away), u); look.y = Math.max(1.2, b.y * 0.9); } else { const u = clamp((d - 5) / 30, 0, 0.55); pos.lerp(C.set(b.x * 0.55, bat ? 3.4 : 3.2, bat ? b.z + 7 : pos.z), u * (bat ? 1 : 0.4)); } k = 1 - Math.exp(-dt * 5.5); }
      if (this.dance && T > this.dance.t + 0.2) { const w = this.dance.side === 'bat' ? this.batter : this.field.find(m => c.play?.field && m.id === c.play.field.who) || this.bowler, q = w.root.position; const s = bat ? 1 : -1; pos.set(q.x * 0.8 + 0.8, 1.7, q.z + s * 4.2); look.set(q.x, 1.05, q.z); k = 1 - Math.exp(-dt * 3.2); }
    }
    if (this.cut) { k = 1; this.cut = false; } this.camPos.lerp(pos, k); this.camLook.lerp(look, Math.min(1, k * 1.7));
    const lim = { lane: [5.9, 7.6], terrace: [8.6, 9], platform: [7, 7.6] }[this.id]; if (lim) { this.camPos.x = clamp(this.camPos.x, -lim[0], lim[0]); this.camPos.z = Math.min(this.camPos.z, lim[1]); }
    this.cam.position.copy(this.camPos); if (this.shake > 0) { this.shake -= dt * 0.35; this.cam.position.x += (Math.random() - 0.5) * this.shake; this.cam.position.y += (Math.random() - 0.5) * this.shake; } this.cam.lookAt(this.camLook); if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov += (fov - this.cam.fov) * (c && c.mode === 'replay' ? 1 : k); this.cam.updateProjectionMatrix(); }
  }
  project(x, y, z) { A.set(x, y, z).project(this.cam); return [(A.x + 1) / 2 * innerWidth, (1 - A.y) / 2 * innerHeight, A.z]; }
  pick(px, py) { const r = this._r ||= new THREE.Raycaster(); r.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, this.cam); const o = r.ray.origin, d = r.ray.direction, t = -o.y / d.y; return d.y < -0.01 ? [o.x + d.x * t, o.z + d.z * t] : null; }
  setTargets(list) { for (const t of this.targets) { this.scene.remove(t.m); free(t.m); } this.targets = list.map(b => { const tex = canvasTex(128, 128, c => { ['#e4572e', '#fff', '#e4572e', '#fff', '#e4572e'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(64, 64, 62 - i * 13, 0, 7); c.fill(); }); }); const m = new THREE.Mesh(new THREE.CircleGeometry(0.8, 30), new THREE.MeshBasicMaterial({ map: tex, side: 2 })); m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); this.scene.add(m); return { m, id: b.id }; }); }
  hideTarget(id) { const t = this.targets.find(x => x.id === id); if (t) { this.burst(t.m.position.toArray(), ['#e4572e', '#ffffff'], 40, 4, 0.1); t.m.visible = false; } }
}
