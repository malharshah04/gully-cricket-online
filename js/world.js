// Builds each place out of simple shapes, and dresses it for the time, weather and festival.
import { THREE, Builder, canvasTex, sign, ground } from './build.js';
import { PLACES } from './places.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const SHIRTS = ['#e4572e', '#f3a712', '#2e86ab', '#f5f1e6', '#a23b72', '#3bb273', '#ffd23f', '#7768ae'];

const SKIES = {
  day: { top: '#2f86d6', mid: '#9fd2ee', low: '#f6e7c4', fog: '#cfe3ea', sun: '#fff1d6', si: 2.7, hemi: ['#cfe8ff', '#b08d66', 1.35], dir: [16, 30, 12] },
  evening: { top: '#3c3a7c', mid: '#e8746a', low: '#ffc15e', fog: '#eba981', sun: '#ffb069', si: 2.5, hemi: ['#d7a5c4', '#8d5a4a', 1.15], dir: [-24, 13, -16] },
  night: { top: '#070b24', mid: '#17204d', low: '#4a3358', fog: '#1a1e42', sun: '#9fb4ff', si: 0.75, hemi: ['#5468b8', '#4b3a44', 0.95], dir: [-12, 26, 10] },
  monsoon: { top: '#55636f', mid: '#8b9aa3', low: '#b9c1bf', fog: '#9fabb0', sun: '#dfe7ea', si: 1.1, hemi: ['#c3d0d8', '#76705f', 1.45], dir: [10, 30, 8] },
};

export function makeWorld(id, opt) {
  const P = PLACES[id], g = new THREE.Group(), night = opt.time === 'night', wet = opt.weather === 'monsoon';
  const sky = { ...SKIES[wet && !night ? 'monsoon' : opt.time] }; if (wet && night) sky.si *= 0.7;
  const b = new Builder(), glow = new Builder(), updates = [], anim = { cheer: 0 }, w = { group: g, sky, glass: new Map(), P, anchors: [], splat: [], lamps: [], aunty: null, mandap: null, train: null };
  const ctx = { b, glow, g, w, night, wet, P, updates, anim, opt, lit: (x0, x1, y0, y1, z0, z1, dark, warm = '#ffc46b') => (night ? glow : b).box(x0, x1, y0, y1, z0, z1, night ? warm : dark, 0) };

  const dome = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 14), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: canvasTex(16, 512, (c, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, sky.top); q.addColorStop(0.3, sky.top); q.addColorStop(0.44, sky.mid); q.addColorStop(0.505, sky.low); q.addColorStop(1, sky.low); c.fillStyle = q; c.fillRect(0, 0, W, H); }) }));
  dome.renderOrder = -1; g.add(dome);
  if (night && !wet) { const r = seeded(9), a = []; for (let i = 0; i < 420; i++) { const t = r() * 6.28, h = 0.15 + r() * 0.8; a.push(Math.cos(t) * 200 * Math.cos(h), 200 * Math.sin(h), Math.sin(t) * 200 * Math.cos(h)); } const s = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.1, fog: false })); g.add(s); const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), new THREE.MeshBasicMaterial({ color: '#fdf3d0', fog: false })); moon.position.set(-60, 75, -160); g.add(moon); }

  BUILD[id](ctx);
  wicket(ctx, P.wicket);
  for (const x of P.boxes) if (x.id === 'window') glass(ctx, x);
  g.add(b.mesh()); if (glow.p.length) g.add(glow.mesh({ glow: true }));
  festive(ctx); if (wet) monsoon(ctx);
  w.update = (t, dt) => { anim.cheer = Math.max(0, anim.cheer - dt * 0.35); for (const u of updates) u(t, dt); };
  w.cheer = v => { anim.cheer = Math.max(anim.cheer, v); };
  w.smash = box => { const m = w.glass.get(box); if (m) m.visible = false; };
  return w;
}

function glass({ g, w, night }, x) {
  const flat = x.x1 - x.x0 > x.z1 - x.z0, cx = x.x0 < 0 && !flat ? x.x1 : x.x0, m = new THREE.Mesh(flat ? new THREE.PlaneGeometry(x.x1 - x.x0, x.y1 - x.y0) : new THREE.PlaneGeometry(x.z1 - x.z0, x.y1 - x.y0), new THREE.MeshBasicMaterial({ color: night ? '#ffd48a' : '#a9dcec', transparent: true, opacity: night ? 0.9 : 0.72 }));
  if (flat) m.position.set((x.x0 + x.x1) / 2, (x.y0 + x.y1) / 2, x.z1 + 0.02); else { m.position.set(cx, (x.y0 + x.y1) / 2, (x.z0 + x.z1) / 2); m.rotation.y = cx < 0 ? Math.PI / 2 : -Math.PI / 2; }
  g.add(m); w.glass.set(x, m);
}
function plane(g, tex, W, D, x, z, y = 0, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D, o.sx || 1, o.sz || 1), new THREE.MeshLambertMaterial({ map: tex, ...o.mat })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; }
function addSign(g, text, w, h, bg, fg, x, y, z, ry = 0, o) { const s = sign(text, w, h, bg, fg, o); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; }
function lamp(c, x, y, z, arm = 0, on = c.night) {
  c.b.cyl(x, y / 2, z, 0.07, y, '#3d4650', 8); if (arm) c.b.cube(x + arm / 2, y, z, Math.abs(arm), 0.07, 0.07, '#3d4650');
  (on ? c.glow : c.b).ball(x + arm, y - 0.12, z, 0.24, 0.13, 0.2, on ? '#fff0c0' : '#d8d8cc');
  if (on) c.w.lamps.push([x + arm, y - 0.3, z]);
}
function strip(c, color, edge = '#f4efe2') {
  const L = c.P.L, W = 1.35; c.b.box(-W, W, 0.004, 0.012, -L - 1, 1, color, 0);
  for (const z of [0, -L]) { const s = z ? 1 : -1; c.b.box(-W, W, 0.013, 0.018, z + s * 1.15 - 0.03, z + s * 1.15 + 0.03, edge, 0); for (const x of [-1.05, 1.05]) c.b.box(x - 0.025, x + 0.025, 0.013, 0.018, Math.min(z, z + s * 1.3), Math.max(z, z + s * 1.3), edge, 0); }
}
function wicket(c, kind) {
  const w = c.w; w.wickets = [];
  for (const [i, z] of [0, -c.P.L].entries()) {
    const q = new THREE.Group(); q.position.set(0, 0, z + (i ? -0.1 : 0.06)); q.userData.parts = [];
    const part = (bb, x, y) => { const m = bb.mesh(); m.position.set(x, y, 0); m.userData.home = m.position.clone(); q.add(m); q.userData.parts.push(m); };
    if (kind === 'crate') for (let k = 0; k < 2; k++) { const d = new Builder(); for (const y of [-0.14, 0, 0.14]) d.cube(0, y, 0.15, 0.5, 0.09, 0.03, k ? '#d4472f' : '#e8b53a').cube(0, y, -0.15, 0.5, 0.09, 0.03, k ? '#b43c28' : '#c9982c').cube(-0.24, y, 0, 0.03, 0.09, 0.3, '#a8802a').cube(0.24, y, 0, 0.03, 0.09, 0.3, '#a8802a'); for (const x of [-0.22, 0.22]) for (const zz of [-0.13, 0.13]) d.cube(x, 0, zz, 0.05, 0.36, 0.05, k ? '#8e2f20' : '#94701f'); part(d, 0, 0.19 + k * 0.37); }
    else if (kind === 'bricks') for (let k = 0; k < 7; k++) { const d = new Builder(); d.cube(0, 0, 0, k % 2 ? 0.34 : 0.42, 0.1, 0.17, ['#b5482f', '#c4583a', '#a23f2a'][k % 3], 0, (k % 3 - 1) * 0.12, 0); part(d, 0, 0.05 + k * 0.105); }
    else { const pro = kind === 'stumps'; for (const x of [-0.11, 0, 0.11]) { const d = new Builder(); d.cyl(0, 0, 0, pro ? 0.021 : 0.024, 0.72, pro ? '#f3e3b4' : '#8a5a33', 8); if (pro) d.cyl(0, 0.18, 0, 0.0215, 0.14, '#1f5fbf', 8); part(d, x, 0.36); } for (const x of [-0.055, 0.055]) { const d = new Builder(); d.cyl(0, 0, 0, 0.014, 0.11, pro ? '#e5322d' : '#8a5a33', 6, 1, 0, Math.PI / 2); part(d, x, 0.735); } }
    c.g.add(q); w.wickets.push(q);
  }
}
function scooter(b, x, z, c = '#2b7a78', y = 0) {
  b.ball(x, y + 0.5, z + 0.42, 0.24, 0.27, 0.42, c, 2); b.cube(x, y + 0.3, z - 0.1, 0.3, 0.07, 0.6, c); b.cube(x, y + 0.55, z - 0.42, 0.36, 0.55, 0.07, c, -0.25); b.cube(x, y + 0.76, z + 0.34, 0.26, 0.09, 0.66, '#2a2320');
  for (const s of [-0.55, 0.55]) { b.cyl(x, y + 0.2, z + s, 0.2, 0.11, '#1e1e22', 14, 1, 0, Math.PI / 2); b.cyl(x, y + 0.2, z + s, 0.09, 0.13, '#c9ccd1', 10, 1, 0, Math.PI / 2); }
  b.cube(x, y + 0.92, z - 0.5, 0.56, 0.05, 0.05, '#22252a'); b.ball(x, y + 0.9, z - 0.55, 0.11, 0.11, 0.09, '#fff3c9', 1); b.cube(x, y + 0.24, z - 0.62, 0.13, 0.14, 0.3, c);
}
const cloth = (b, x, y, z, c, w = 0.5, h = 0.6, along = 'z') => along === 'z' ? b.cube(x, y - h / 2, z, 0.03, h, w, c, 0, 0, 0.05) : b.cube(x, y - h / 2, z, w, h, 0.03, c, 0.05);
function drum(b, x, z, c, y = 0) { b.cyl(x, y + 0.45, z, 0.3, 0.9, c, 12); b.cyl(x, y + 0.92, z, 0.31, 0.05, '#1c3550', 12); }
function plant(b, x, y, z) { b.cyl(x, y + 0.14, z, 0.16, 0.28, '#b5562f', 8, 1.15); for (let i = 0; i < 5; i++) b.ball(x + Math.cos(i * 1.3) * 0.13, y + 0.42 + (i % 2) * 0.14, z + Math.sin(i * 1.3) * 0.13, 0.15, 0.17, 0.15, i % 2 ? '#3e8e41' : '#2f7336', 0); }
function skyline(c, n, r0, r1, seed, y0 = 0, arc = [0, 6.283], hmax = 30) {
  const r = seeded(seed), cols = c.night ? ['#1c2348', '#222a55', '#191e3e'] : ['#c9b9a6', '#b9c4c9', '#d8c7ae', '#a9b3bd', '#cfa995'];
  for (let i = 0; i < n; i++) { const t = arc[0] + (arc[1] - arc[0]) * (i + r() * 0.6) / n, d = r0 + r() * (r1 - r0), h = 8 + r() * hmax, w = 5 + r() * 8, x = Math.cos(t) * d, z = -10 + Math.sin(t) * d; c.b.box(x - w / 2, x + w / 2, y0, y0 + h, z - w / 2, z + w / 2, cols[i % cols.length], 0); const fx = x - Math.sign(x) * (w / 2 + 0.05), fz = z - Math.sign(z + 10) * (w / 2 + 0.05); for (let k = 0; k < (c.night ? 14 : 8); k++) { const yy = y0 + 2 + r() * (h - 4), o = (r() - 0.5) * w * 0.8, lit = c.night ? c.glow : c.b, cc = c.night ? (r() < 0.5 ? '#ffcf7a' : '#c98f4a') : '#6f7f8c'; if (Math.abs(x) > Math.abs(z + 10)) lit.box(fx - 0.03, fx + 0.03, yy, yy + 1, z + o, z + o + 0.9, cc, 0); else lit.box(x + o, x + o + 0.9, yy, yy + 1, fz - 0.03, fz + 0.03, cc, 0); } }
}
const DEVICE = { walls: ['#6fb3a8', '#e3b565', '#d98c7c', '#8fb0d0', '#e9d9b6', '#b7c68b'], doors: ['#2f6f73', '#7c3f2c', '#355e9a', '#8a2f3a'] };

const BUILD = {
  lane(c) {
    const { b, g, w, night } = c, r = seeded(31);
    const tex = ground('#8d8378', ['#5d554d', '#a89d8f', '#756b61', '#c0b5a4'], [3, 9], { more: (q, W, H, r) => { q.strokeStyle = 'rgba(50,44,40,.5)'; for (let i = 0; i < 9; i++) { q.lineWidth = 1 + r(); q.beginPath(); let x = r() * W, y = r() * H; q.moveTo(x, y); for (let k = 0; k < 7; k++) q.lineTo(x += (r() - 0.5) * 80, y += (r() - 0.5) * 80); q.stroke(); } } });
    plane(g, tex, 13.2, 46, 0, -14); plane(g, ground('#55545a', ['#3c3b42', '#6d6c72'], [10, 3]), 120, 16, 0, -46, -0.02);
    strip(c, '#a79b8b'); b.box(-6.5, -6, 0.0, 0.1, -36, 8, '#6a625a'); b.box(6, 6.5, 0.0, 0.1, -36, 8, '#6a625a');
    for (const side of [-1, 1]) {
      const X = side * 6.5, bx = (a, d, y0, y1, z0, z1, col, sh) => b.box(Math.min(X + side * a, X + side * d), Math.max(X + side * a, X + side * d), y0, y1, z0, z1, col, sh);
      const houses = side < 0 ? [[-42, -27], [-27, -15], [-15, -3], [-3, 9]] : [[-42, -30], [-30, -17], [-17, -2], [-2, 9]];
      houses.forEach(([z0, z1], hi) => {
        const wall = DEVICE.walls[(hi * 2 + (side < 0 ? 0 : 1)) % 6], dark = new THREE.Color(wall).multiplyScalar(0.62).getStyle(), H = 9.4 + (hi % 3) * 0.5;
        bx(1.3, 6, 0, H, z0, z1, wall, 0.2); bx(0, 1.3, 0, 3, z0, z1, wall, 0.25);
        bx(-0.06, 1.3, H - 0.35, H, z0, z1, '#efe6d2'); bx(0, 0.02, 0, 0.9, z0, z1, dark, 0.3);
        for (let f = 0; f < 2; f++) {
          const y = 3 + f * 3.1; bx(-0.12, 1.3, y - 0.12, y + 0.1, z0, z1, '#ece2cc');
          for (let z = z0 + 0.1; z < z1; z += 3) {
            bx(-0.05, 0.16, y, y + 3, z, z + 0.22, '#efe6d2');
            const dz = z + 0.7 + r() * 0.4; (r() < 0.55 && night ? c.glow : b).box(Math.min(X + side * 1.22, X + side * 1.34), Math.max(X + side * 1.22, X + side * 1.34), y + 0.1, y + 2.1, dz, dz + 0.9, night && r() < 0.8 ? '#e9a24e' : DEVICE.doors[(hi + f) % 4], 0);
            if (r() < 0.7) cloth(b, X - side * 0.02, y + 1.05, z + 1.6 + r() * 0.6, SHIRTS[Math.floor(r() * 8)], 0.5 + r() * 0.5, 0.55 + r() * 0.35);
            if (r() < 0.35) plant(b, X + side * 0.28, y + 0.1, z + 2.5);
          }
          bx(-0.04, 0.02, y + 0.95, y + 1.03, z0, z1, DEVICE.doors[(hi + f) % 4]); for (let z = z0 + 0.25; z < z1; z += 0.34) bx(-0.02, 0.01, y + 0.1, y + 0.95, z, z + 0.05, DEVICE.doors[(hi + f) % 4]);
        }
      });
      for (const x of P_boxes(c, 'house', side)) if (x.y0 === 0) { bx(-0.04, 0.02, 0, x.y1 + 0.1, x.z0 - 0.1, x.z1 + 0.1, '#efe6d2'); bx(-0.06, 0, 0, x.y1, x.z0, x.z1, night ? '#3a2a20' : '#26201d'); bx(-0.07, -0.02, 0, x.y1, x.z0, x.z0 + 0.35, '#2f6f73'); }
      for (const x of P_boxes(c, 'window', side)) { bx(-0.07, 0.02, x.y0 - 0.1, x.y1 + 0.1, x.z0 - 0.1, x.z1 + 0.1, '#7c3f2c'); bx(-0.08, 0, x.y0, x.y1, x.z0, x.z1, '#1d2a33'); bx(-0.3, 0, x.y1 + 0.12, x.y1 + 0.18, x.z0 - 0.2, x.z1 + 0.2, '#c9513a'); }
    }
    // the shop, the tap, and other lane things
    addSign(g, 'राजू किराणा स्टोअर्स', 4.2, 0.8, '#d6336c', '#fff6d6', 6.3, 2.65, -12.2 - 8, -Math.PI / 2); c.lit(6.36, 6.5, 0.2, 2.2, -22.1, -18.3, '#3a2e2a', '#ffca70');
    for (let i = 0; i < 16; i++) b.cube(6.3 - (i % 2) * 0.14, 0.35 + Math.floor(i / 8) * 0.62, -21.9 + (i % 8) * 0.48, 0.22, 0.34, 0.34, SHIRTS[i % 8]);
    addSign(g, 'गाड़ी लावू नका', 1.9, 0.6, '#fbf3dc', '#b3261e', -6.44, 1.75, -9, Math.PI / 2); addSign(g, 'बॉल नही मिलेगा!\n— आंटी', 1.7, 0.9, '#fbf3dc', '#1d3f8f', -6.44, 1.7, -12.4, Math.PI / 2);
    scooter(b, 5.55, -12.45); scooter(b, -5.6, -31, '#a63d40'); drum(b, -5.9, -16.5, '#2d6fb0'); drum(b, -5.9, -17.3, '#2d6fb0'); drum(b, 5.9, 1.5, '#d5702b'); plant(b, 5.9, 0, -5.4); plant(b, 5.9, 0, -9.6); plant(b, -5.9, 0, -3.6);
    b.cube(-5.5, 0.42, -24, 0.5, 0.06, 1.8, '#9a6b3f'); for (const z of [-24.7, -23.3]) b.cube(-5.5, 0.2, z, 0.4, 0.4, 0.08, '#6e4a2b');
    b.box(-6.5, 6.5, 0, 3, 8, 8.6, '#c98d6b'); b.box(-6.5, 6.5, 3, 3.15, 7.9, 8.7, '#efe6d2');
    // gate and street beyond
    for (const x of [-5.9, 5.9]) { b.box(x - 0.45, x + 0.45, 0, 4.6, -36.9, -36, '#e9d9b6'); b.box(x - 0.6, x + 0.6, 4.6, 4.85, -37, -35.9, '#c9513a'); } b.box(-5.5, 5.5, 4.2, 4.5, -36.6, -36.4, '#8a2f3a');
    addSign(g, 'आनंद चाळ', 5, 1.15, '#8a2f3a', '#ffe7a8', 0, 5.2, -36.3); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.cube(s * 5.4, 1.5, -36.6 - i * 0.33, 0.05, 3, 0.05, '#31545a');
    skyline(c, 14, 46, 80, 5, 0, [-2.7, -0.45], 22);
    addSign(g, 'वडापाव', 3, 0.9, '#f2b705', '#8a1c1c', -3, 3.6, -53.9); b.box(-6, 6, 0, 3.1, -58, -54, '#7f8f96');
    for (const [z, y] of [[-8, 8.4], [-19, 8.1], [-27, 8.6]]) { let p = V3(-6.5, y, z); for (let i = 1; i <= 8; i++) { const u = i / 8, n = V3(-6.5 + 13 * u, y - Math.sin(u * Math.PI) * 0.7, z + u); b.beam(p, n, 0.018, '#26262b', 3); if (i < 8 && z !== -19) cloth(b, n.x, n.y, n.z, SHIRTS[(i + z + 40) % 8], 0.7, 0.8, 'x'); p = n; } }
    lamp(c, -6.2, 5.9, -7.6, 1.5); lamp(c, 6.2, 5.9, -23.5, -1.5);
    // aunty's window
    b.box(-6.62, -6.38, 2.95, 3.1, -14.1, -10.3, '#efe6d2'); b.box(-6.5, -6.42, 5.3, 5.5, -14.1, -10.3, '#c9513a'); c.lit(-7.62, -7.5, 3.1, 5.3, -14, -10.4, '#5b3a55', '#e79a55'); cloth(b, -7.3, 5.25, -13.7, '#e0457b', 0.5, 1.9); cloth(b, -7.3, 5.25, -10.7, '#e0457b', 0.5, 1.9); plant(b, -6.6, 3.1, -13.6); plant(b, -6.6, 3.1, -10.8);
    w.aunty = { at: V3(-6.95, 3.1, -12.2), ry: Math.PI / 2, out: V3(-6.1, 0, -7), walk: V3(-1.6, 0, -6.5) };
    w.anchors = [-4, -11, -18, -25, -32].map(z => [V3(-6.3, 6.2, z), V3(6.3, 6.2, z - 1.5)]); w.mandap = V3(0, 0, -39.5); w.splat = [6, -34, 6]; w.fans = [[-5.8, -2.5], [5.9, -10.3], [-5.9, -8.4]];
  },
  terrace(c) {
    const { b, g, w, night } = c; const tex = ground('#b9a48c', ['#8f7c67', '#d2bfa6', '#a3503a', '#9c8a74'], [4, 6], { more: (q, W, H) => { q.strokeStyle = 'rgba(80,60,45,.45)'; q.lineWidth = 2; for (let i = 0; i <= 8; i++) { q.strokeRect(i * 64, 0, 64, H); q.strokeRect(0, i * 64, W, 64); } } });
    plane(g, tex, 19, 31.5, 0, -9); strip(c, '#a8937a'); b.box(-9.6, 9.6, -24, -0.05, -25, 6.8, '#d8b48c', 0.35); for (let y = -3; y > -22; y -= 3.2) for (let z = -23; z < 6; z += 3.4) for (const s of [-1, 1]) c.lit(s * 9.62 - 0.05, s * 9.62 + 0.05, y, y + 1.4, z, z + 1.5, '#55707c');
    for (const x of [[-9.4, -9, -24, 6.5], [9, 9.4, -24, 6.5]]) { b.box(x[0], x[1], 0, 0.95, x[2], x[3], '#e6cfa8'); b.box(x[0] - 0.08, x[1] + 0.08, 0.95, 1.05, x[2], x[3], '#c9513a'); } b.box(-9.4, 9.4, 0, 0.95, 6.2, 6.6, '#e6cfa8'); b.box(-9.4, 9.4, 0.95, 1.05, 6.1, 6.7, '#c9513a');
    for (let x = -9.5; x <= 9.5; x += 4.75) b.cyl(x, 3.5, -24.3, 0.07, 7, '#3f6b57', 6); const net = new THREE.Mesh(new THREE.PlaneGeometry(19, 7), new THREE.MeshBasicMaterial({ transparent: true, side: 2, map: canvasTex(64, 64, q => { q.strokeStyle = night ? '#9fd0b6' : '#2f6b4c'; q.lineWidth = 4; q.strokeRect(0, 0, 64, 64); }, { rep: [40, 15] }), alphaTest: 0.1 })); net.position.set(0, 3.5, -24.2); g.add(net);
    b.cyl(6.4, 1.85, -18.8, 1.35, 2.7, '#22262b', 18); b.cyl(6.4, 3.25, -18.8, 1.38, 0.2, '#15181c', 18, 0.7); for (const y of [1, 1.7, 2.4]) b.cyl(6.4, y, -18.8, 1.4, 0.1, '#30353c', 18); for (const q of [-1, 1]) for (const k of [-1, 1]) b.cube(6.4 + q, 0.25, -18.8 + k, 0.4, 0.5, 0.4, '#b5a088'); addSign(g, 'जल', 1, 0.7, '#22262b', '#f0f0e0', 6.4, 1.9, -17.38, 0, { border: false });
    b.box(-9, -6, 0, 2.8, 3, 6.5, '#8fb0d0', 0.25); b.box(-9.1, -5.8, 2.8, 2.95, 2.8, 6.5, '#efe6d2'); b.box(-5.99, -5.95, 0, 2, 4.2, 5.2, '#7c3f2c');
    for (const x of [-8.4, -3.2]) b.cyl(x, 1.1, -13.05, 0.05, 2.2, '#6e4a2b', 6); b.beam(V3(-8.4, 2.1, -13.05), V3(-3.2, 2.1, -13.05), 0.015, '#333', 4); ['#e0457b', '#f3a712', '#f5f1e6', '#2e86ab', '#3bb273'].forEach((q, i) => cloth(b, -7.8 + i, 2.1, -13.05, q, 0.8, i ? 1 : 1.35, 'x'));
    b.cyl(-7.6, 2, -21.5, 0.04, 4, '#777', 5); for (let i = 0; i < 4; i++) b.cube(-7.6, 3.2 + i * 0.22, -21.5, 1.2 - i * 0.2, 0.03, 0.03, '#999'); b.ball(8, 0.7, -8, 0.55, 0.55, 0.16, '#cfd3d6', 2); plant(b, 8.3, 0, 1); plant(b, 8.3, 0, 2); plant(b, 8.3, 0, 3.2); plant(b, -8.3, 0, -3); b.cube(-7.9, 0.4, -6.5, 1, 0.08, 1.9, '#9a6b3f'); for (const q of [-0.4, 0.4]) for (const k of [-0.8, 0.8]) b.cyl(-7.9 + q, 0.2, -6.5 + k, 0.05, 0.4, '#6e4a2b', 5);
    plane(g, ground('#6d6a66', ['#4f4d4a', '#8a8681'], [20, 20]), 320, 320, 0, 0, -24); skyline(c, 30, 26, 46, 12, -24, [0, 6.283], 15); skyline(c, 30, 55, 105, 21, -24, [0, 6.283], 44);
    const r = seeded(4); for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ color: SHIRTS[i], side: 2 })); const x = -24 + r() * 48, y = 12 + r() * 12, z = -38 - r() * 20; g.add(k); c.updates.push(t => { k.position.set(x + Math.sin(t * 0.4 + i) * 3, y + Math.sin(t * 0.7 + i * 2) * 1.2, z); k.rotation.set(0.3, 0.2, 0.78 + Math.sin(t + i) * 0.2); }); }
    lamp(c, 8.7, 4.6, -3, -1.2); lamp(c, -8.7, 4.6, -16, 1.2); w.aunty = { at: V3(-8, 0, -10.6), ry: 0.9, out: V3(-7.5, 0, 2.5), walk: V3(-2, 0, -5), stand: true };
    w.anchors = [-2, -9, -16, -23].map(z => [V3(-9.2, 4.2, z), V3(9.2, 4.2, z)]); for (const q of w.anchors) for (const e of q) b.cyl(e.x, 2.1, e.z, 0.05, 4.2, '#6e4a2b', 6); w.mandap = V3(1, 0, -22.4); w.splat = [8.5, -22, 5]; w.fans = [[-8.1, -1.4], [8.1, -6], [8.2, -12]];
  },
  platform(c) {
    const { b, g, w, night } = c; plane(g, ground('#a7a39b', ['#7d7972', '#c4c0b8', '#8d8982'], [3, 14], { more: (q, W, H) => { q.strokeStyle = 'rgba(70,65,60,.35)'; q.lineWidth = 2; for (let i = 0; i < 5; i++) { q.strokeRect(0, i * 128, W, 128); q.strokeRect(i * 128, 0, 128, H); } } }), 11.2, 66, 0, -20); strip(c, '#97928a');
    b.box(-5.6, 5.6, -1.1, -0.01, -53, 13, '#8a8279', 0.3); for (const s of [-1, 1]) { b.box(Math.min(s * 5.1, s * 5.6), Math.max(s * 5.1, s * 5.6), 0.005, 0.02, -53, 13, '#f2c230', 0); for (const k of [7.1, 8.7]) b.box(Math.min(s * k, s * k + 0.1), Math.max(s * k, s * k + 0.1), -0.95, -0.8, -110, 60, '#b8bcc2'); for (let z = -100; z < 40; z += 1.1) b.box(Math.min(s * 6.5, s * 9.4), Math.max(s * 6.5, s * 9.4), -1.05, -0.95, z, z + 0.35, '#6b5b4e'); }
    plane(g, ground('#77706a', ['#4d4843', '#9a928a', '#5f5953'], [14, 30]), 90, 200, 0, -30, -1.1);
    for (const z of [-30, -38, -46]) { b.cyl(0, 2.9, z, 0.2, 5.8, '#c9513a', 10); b.cyl(0, 0.5, z, 0.26, 1, '#f5f1e6', 10); b.beam(V3(0, 4.7, z), V3(-3.5, 5.7, z), 0.07, '#8a2f3a'); b.beam(V3(0, 4.7, z), V3(3.5, 5.7, z), 0.07, '#8a2f3a'); } b.box(-5.5, 5.5, 5.8, 5.95, -52, -26, '#a9b4b8'); for (let x = -5.4; x < 5.5; x += 0.5) b.box(x, x + 0.16, 5.95, 6.05, -52, -26, '#8c999e'); b.box(-5.55, 5.55, 5.5, 5.8, -26.1, -25.95, '#8a2f3a'); if (night) for (const z of [-28, -34, -40]) { c.glow.cube(-2.4, 5.7, z, 0.15, 0.06, 1.6, '#e9f6ff'); c.glow.cube(2.4, 5.7, z, 0.15, 0.06, 1.6, '#e9f6ff'); w.lamps.length < 1 && w.lamps.push([0, 5.3, z]); }
    addSign(g, 'गल्ली रोड  GULLY ROAD', 7, 1.1, '#f7d23e', '#1b1b1b', 0, 4.9, -25.9); addSign(g, 'विरार फास्ट  12:04', 3.2, 0.75, '#15151a', '#ff8a2a', -3.3, 4.1, -25.8, 0, { glow: true });
    b.box(2.9, 5.1, 0, 1.05, -21, -18.4, '#2b7a78'); b.box(2.9, 5.1, 2.3, 2.6, -21.2, -18.1, '#c9513a'); for (const x of [2.95, 5.05]) for (const z of [-20.95, -18.45]) b.cube(x, 1.3, z, 0.08, 2.5, 0.08, '#5b3a2a'); addSign(g, 'चाय • बिस्कुट', 2.1, 0.5, '#8a1c1c', '#ffe7a8', 4, 2.05, -18.1); addSign(g, 'चहा', 1.8, 0.5, '#8a1c1c', '#ffe7a8', 2.85, 2.45, -19.7, -Math.PI / 2); b.cyl(3.7, 1.25, -18.9, 0.2, 0.4, '#c9ccd1', 10); for (let i = 0; i < 6; i++) b.cyl(4.3 + (i % 3) * 0.2, 1.14, -18.8 - Math.floor(i / 3) * 0.2, 0.05, 0.14, '#d98f4a', 6);
    b.box(-4.9, -3.9, 0.38, 0.48, -15, -13, '#2f6fb0'); b.box(-4.95, -4.85, 0.48, 1, -15, -13, '#2f6fb0'); for (const z of [-14.8, -13.2]) b.box(-4.8, -4, 0, 0.38, z - 0.05, z + 0.05, '#444'); b.box(-5.5, 5.5, 0, 3, 8, 8.6, '#d9b88f'); b.box(-5.5, 5.5, 0, 0.9, 7.97, 8.6, '#8a2f3a'); addSign(g, 'स्वच्छ स्टेशन, मस्त स्टेशन', 4, 0.8, '#f5f1e6', '#1f5f3f', 0, 2, 7.95, Math.PI);
    b.box(-14, 14, 6.6, 7, -62, -58, '#7f8f96'); for (const z of [-62, -58]) b.box(-14, 14, 7, 8.1, z - 0.05, z + 0.05, '#c9513a'); for (const x of [-12, -3, 3, 12]) b.box(x - 0.3, x + 0.3, -1, 6.6, -60.5, -59.5, '#6b777c'); skyline(c, 24, 42, 80, 8, -1, [-3.14, 0], 26); skyline(c, 10, 30, 60, 3, -1, [0.3, 2.8], 20);
    for (const s of [-1, 1]) for (let z = -90; z < 40; z += 22) { b.cyl(s * 10.6, 3, z, 0.1, 8, '#6b777c', 6); b.cube(s * 9.2, 6.6, z, 3, 0.08, 0.08, '#6b777c'); } for (const s of [-1, 1]) b.box(s * 7.95 - 0.01, s * 7.95 + 0.01, 6.3, 6.33, -110, 60, '#333');
    lamp(c, 4.8, 5, -8.5, -1.2); lamp(c, -4.8, 5, 2, 1.2);
    // the local train
    const T = new Builder(), TG = new Builder(); for (let k = 0; k < 5; k++) { const z = k * 15.4; T.box(-1.45, 1.45, 0.1, 3.5, z, z + 15, '#e9e4f0', 0.1); T.box(-1.48, 1.48, 0.1, 1.15, z, z + 15, '#6a3f9c'); T.box(-1.48, 1.48, 2.75, 2.95, z, z + 15, '#6a3f9c'); T.box(-1.3, 1.3, 3.5, 3.75, z + 0.3, z + 14.7, '#9aa0a8'); for (let q = 0; q < 3; q++) { T.box(-1.5, 1.5, 0.15, 2.6, z + 2 + q * 4.7, z + 3.5 + q * 4.7, '#2a2430'); } for (let q = 0; q < 8; q++) if (q % 3) (night ? TG : T).box(-1.49, 1.49, 1.45, 2.4, z + 0.5 + q * 1.8, z + 1.7 + q * 1.8, night ? '#fff0b8' : '#39505e'); for (const q of [2, 12]) T.box(-1.2, 1.2, -0.7, 0.1, z + q, z + q + 1.6, '#26262b'); } TG.ball(-0.8, 1, -0.05, 0.2, 0.2, 0.1, '#fff6cf'); TG.ball(0.8, 1, -0.05, 0.2, 0.2, 0.1, '#fff6cf'); T.box(-1.2, 1.2, 1.5, 2.6, -0.05, 0, '#20303a'); const tr = new THREE.Group(); tr.add(T.mesh(), TG.mesh({ glow: true })); g.add(tr); tr.visible = false; w.train = { g: tr, side: 1, t: 99, go(side) { this.side = side; this.t = 0; } };
    c.updates.push((t, dt) => { const q = w.train; q.t += dt; tr.visible = q.t < 7.5; tr.position.set(q.side * 7.95, -0.55, q.side > 0 ? 60 - q.t * 26 : -130 + q.t * 26); });
    w.anchors = [-2, -9, -16, -23].map(z => [V3(-5.4, 4.6, z), V3(5.4, 4.6, z)]); for (const q of w.anchors) for (const e of q) b.cyl(e.x, 2.3, e.z, 0.05, 4.6, '#3d4650', 6); w.mandap = V3(2, 0, -33); w.splat = [5, -40, 6]; w.fans = [[-4.6, -4.2], [-4.6, -11], [4.7, -23.4]];
  },
  beach(c) {
    const { b, g, w, night, wet, updates } = c; plane(g, ground('#e2c48d', ['#c9a468', '#f2dcae', '#b98f55', '#d4b178'], [14, 14]), 260, 260, -109, -9); strip(c, '#cfae76', '#8a6a3c'); plane(g, ground('#b8935c', ['#a07c48', '#c9a468'], [3, 20]), 9, 260, 20, -9, 0.006, { mat: { transparent: true, opacity: 0.8 } });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(150, 220, 50, 60), new THREE.MeshPhongMaterial({ color: night ? '#1c3a66' : wet ? '#55788a' : '#2a93a8', shininess: 90, specular: '#cfe8ee', flatShading: true })); sea.rotation.x = -Math.PI / 2; sea.position.set(97, -0.12, -9); g.add(sea); const sp = sea.geometry.attributes.position, hx = sp.array.slice(); updates.push(t => { for (let i = 0; i < sp.count; i++) { const x = hx[i * 3], y = hx[i * 3 + 1], k = Math.min(1, (x + 75) / 14); sp.setZ(i, k * (Math.sin(x * 0.35 - t * 1.4) * 0.28 + Math.sin(y * 0.24 + t) * 0.18) + 0.02); } sp.needsUpdate = true; });
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 220, 1, 40), new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.8 })); const a = f.geometry.attributes.position; for (let k = 0; k < a.count; k++) a.setX(k, a.getX(k) * 0.9 + Math.sin(a.getY(k) * 0.4 + i) * 0.7); f.rotation.x = -Math.PI / 2; g.add(f); updates.push(t => { const u = (t * 0.16 + i / 3) % 1; f.position.set(27 - u * 6, 0.2 - 0.17 * u, -9); f.material.opacity = Math.sin(u * Math.PI) * (night ? 0.45 : 0.85); }); }
    const ropeP = []; for (let i = 0; i <= 90; i++) { const t = i / 90 * 6.283; ropeP.push(V3(Math.cos(t) * 36, 0.08, -9 + Math.sin(t) * 36)); } for (let i = 0; i < 90; i++) if (ropeP[i].x < 20.5) b.beam(ropeP[i], ropeP[i + 1], 0.09, i % 4 < 2 ? '#f5f1e6' : '#e4572e', 5);
    const palm = (x, z, h, l) => { let p = V3(x, 0, z); for (let i = 1; i <= 7; i++) { const u = i / 7, n = V3(x + l * u * u, h * u, z); b.beam(p, n, 0.2 - u * 0.09, i % 2 ? '#8a6742' : '#9b7750', 7); p = n; } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; let q = p; for (let k = 1; k <= 4; k++) { const n = V3(p.x + Math.cos(a) * k * 0.75, p.y + 0.55 * Math.sin(k * 0.75) - k * k * 0.085, p.z + Math.sin(a) * k * 0.75), m = q.clone().lerp(n, 0.5); b.cube(m.x, m.y, m.z, 0.9, 0.05, 0.5 - k * 0.07, i % 2 ? '#3a8a4a' : '#2f7340', 0, -a, -0.15 * k + 0.2); q = n; } } for (let i = 0; i < 3; i++) b.ball(p.x + Math.cos(i * 2) * 0.25, p.y - 0.25, p.z + Math.sin(i * 2) * 0.25, 0.17, 0.2, 0.17, '#7a5a2b'); };
    [[-30, -38, 7, 1.4], [-37, -22, 8, 1], [-39, -6, 6.5, 1.5], [-34, 8, 7.5, 2], [-16, -48, 8, 1], [4, -51, 7, 1.6], [-44, -34, 9, 1]].forEach(q => palm(...q));
    b.box(-21, -17.5, 0, 1.1, -27, -23.5, '#e4572e'); for (const x of [-20.9, -17.6]) for (const z of [-26.9, -23.6]) b.cyl(x, 1.4, z, 0.06, 2.8, '#6e4a2b', 6); for (let i = 0; i < 7; i++) b.box(-21.2 + i * 0.56, -21.2 + (i + 1) * 0.56, 2.7, 2.85, -27.3, -23.1, i % 2 ? '#f5f1e6' : '#d6336c'); addSign(g, 'जुहू भेळ', 3, 0.7, '#f2b705', '#8a1c1c', -19.2, 2.25, -23.3); for (let i = 0; i < 7; i++) b.ball(-20.5 + i * 0.45, 1.25, -23.9, 0.19, 0.16, 0.19, ['#f3a712', '#8fbf4a', '#d9432f'][i % 3]);
    const cs = (x, z, r, h) => { b.cyl(x, h / 2, z, r, h, '#d1ab68', 10); b.cyl(x, h + r * 0.5, z, r * 1.1, r, '#c79d58', 10, 0.02); }; b.box(-13.2, -11.6, 0, 0.4, -16.2, -14.6, '#d1ab68'); cs(-13.1, -16.1, 0.27, 0.6); cs(-11.7, -16.1, 0.27, 0.6); cs(-13.1, -14.7, 0.27, 0.6); cs(-11.7, -14.7, 0.27, 0.6); cs(-12.4, -15.4, 0.34, 0.85); b.cube(-12.4, 1.55, -15.4, 0.02, 0.5, 0.02, '#333'); b.cube(-12.25, 1.7, -15.4, 0.3, 0.18, 0.02, '#e4572e');
    for (const [x, z, k] of [[-26, -3, 0], [-29, -14, 2], [-12, -40, 4], [-24, 12, 6]]) { b.cyl(x, 1.1, z, 0.04, 2.2, '#f5f1e6', 6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.cube(x + Math.cos(a) * 0.62, 2.08, z + Math.sin(a) * 0.62, 1.25, 0.05, 0.95, i % 2 ? SHIRTS[k] : '#f5f1e6', 0, -a, -0.38); } b.cube(x + 1, 0.15, z + 0.4, 0.7, 0.1, 1.8, SHIRTS[k + 1]); }
    skyline(c, 24, 88, 125, 17, 0, [2.2, 4.9], 34); lamp(c, -9, 6.4, -4, 1.6); lamp(c, 9, 6.4, -17, -1.6);
    w.anchors = [-3, -12, -21].map(z => [V3(-9, 5.4, z), V3(9, 5.4, z)]); for (const q of w.anchors) for (const e of q) b.cyl(e.x, 2.7, e.z, 0.05, 5.4, '#6e4a2b', 6); w.mandap = V3(-4, 0, -44); w.splat = [16, -32, 8]; w.fans = [[-14, -20], [-22, -19], [-27, 0]];
    w.aunty = null;
  },
  school(c) {
    const { b, g, w, night } = c; plane(g, ground('#b98a5c', ['#9a6e45', '#d1a577', '#a87b4e', '#7f9a4f'], [8, 8]), 120, 130, 0, -18); strip(c, '#a67a4f');
    b.box(-27, 27, 0, 12, -56, -48, '#efd9a6', 0.15); b.box(-27.4, 27.4, 12, 12.5, -56.4, -47.6, '#a33b2e'); for (const y of [3.2, 6.6, 10]) b.box(-27, 27, y, y + 0.25, -48.15, -47.9, '#a33b2e'); for (let x = -27; x <= 27; x += 4.5) b.box(x - 0.2, x + 0.2, 0, 12, -48.2, -47.95, '#f8ecd0');
    for (let f = 0; f < 3; f++) for (let x = -25.8; x < 25; x += 4.5) { const y = 0.9 + f * 3.3; if (f === 1 && Math.abs(x + 1.2) < 4) continue; if (f === 1) continue; c.lit(x, x + 2.1, y, y + 1.7, -48.05, -47.98, '#5d8790', '#ffdf9a'); b.box(x + 1, x + 1.1, y, y + 1.7, -48, -47.94, '#f8ecd0'); }
    for (const s of [-1, 1]) b.box(Math.min(s * 6, s * 22), Math.max(s * 6, s * 22), 3.8, 5.8, -48.1, -47.96, '#2c4650'); b.box(-3.4, 3.4, 3.6, 6, -48.1, -47.95, '#7c3f2c'); c.lit(-2.9, 2.9, 3.9, 5.7, -48, -47.9, '#31424a'); addSign(g, 'मुख्याध्यापक  PRINCIPAL', 5.6, 0.6, '#1f3f7f', '#fff6d6', 0, 6.35, -47.85); addSign(g, 'गल्ली विद्यालय', 11, 1.5, '#a33b2e', '#ffe7a8', 0, 9, -47.8);
    b.cyl(0, 11.3, -47.8, 0.75, 0.15, '#f8ecd0', 20, 1, Math.PI / 2); b.cube(0, 11.5, -47.68, 0.07, 0.5, 0.04, '#222'); b.cube(0.18, 11.3, -47.68, 0.4, 0.07, 0.04, '#222'); b.box(-1.6, 1.6, 0, 2.6, -48.1, -47.9, '#4b2f22');
    const tree = (x, z, h, k) => { b.cyl(x, h / 2, z, 0.42, h, '#6e4a2b', 9, 0.7); const r = seeded(k); for (let i = 0; i < 11; i++) b.ball(x + (r() - 0.5) * 5, h + r() * 2.4, z + (r() - 0.5) * 5, 1.5 + r(), 1.2 + r() * 0.6, 1.5 + r(), ['#3c7d3b', '#2f6a31', '#4c9146'][i % 3]); for (let i = 0; i < 8; i++) b.ball(x + (r() - 0.5) * 4.6, h - 0.2 + r() * 0.5, z + (r() - 0.5) * 4.6, 0.14, 0.2, 0.14, '#f3a712'); }; tree(-15.9, -21.5, 6, 3); tree(-31, -38, 7, 8); tree(32, -30, 7, 11); tree(31, 2, 6, 14); tree(-32, -2, 7, 19);
    for (const s of [-1, 1]) { b.box(s * 27.2 - 0.12, s * 27.2 + 0.12, 0, 1.5, -48, 14, '#e9d2a0'); b.box(s * 27.2 - 0.18, s * 27.2 + 0.18, 1.5, 1.62, -48, 14, '#a33b2e'); } b.box(-27, 27, 0, 1.5, 14, 14.3, '#e9d2a0'); b.cyl(-9, 4.5, -45.5, 0.06, 9, '#d8d8d8', 6); ['#ff9933', '#ffffff', '#138808'].forEach((q, i) => b.cube(-8.1, 8.7 - i * 0.36, -45.5, 1.7, 0.36, 0.03, q)); b.cyl(-8.1, 8.34, -45.47, 0.14, 0.05, '#1a3a8f', 12, 1, Math.PI / 2);
    b.cyl(21, 1.8, -36, 0.09, 3.6, '#444', 6); b.cube(21, 3.6, -35.7, 1.7, 1.1, 0.06, '#f5f1e6'); for (let i = 0; i < 6; i++) { b.cube(-24.5, 0.45, -8 + i * 2.2, 0.5, 0.06, 1.7, '#2f6fb0'); b.cube(-24.5, 0.22, -8 + i * 2.2, 0.4, 0.4, 0.1, '#555'); }
    skyline(c, 28, 62, 95, 6, 0, [0, 6.283], 22); lamp(c, -10, 7.5, -5, 1.6); lamp(c, 10, 7.5, -18, -1.6);
    w.anchors = [-3, -12, -21].map(z => [V3(-10, 6.2, z), V3(10, 6.2, z)]); for (const q of w.anchors) for (const e of q) b.cyl(e.x, 3.1, e.z, 0.06, 6.2, '#3d4650', 6); w.mandap = V3(9, 0, -45); w.splat = [20, -40, 9]; w.fans = [[-23.4, -6], [-23.4, -1.6], [-23.4, 2.6], [22, -30]];
  },
  stadium(c) { bowl(c, 54, false); }, arena(c) { bowl(c, 60, true); },
};
const P_boxes = (c, id, side) => c.P.boxes.filter(x => x.id === id && Math.sign(x.x0) === side && Math.abs(x.x1) < 8);

function bowl(c, R, grand) {
  const { b, g, w, night, updates, anim } = c, CZ = -9, tex = canvasTex(1024, 1024, (q, W) => { q.fillStyle = '#3f9142'; q.fillRect(0, 0, W, W); for (let i = 0; i < 16; i++) { q.fillStyle = i % 2 ? '#4aa04b' : '#3b8a3f'; q.fillRect(0, i * W / 16, W, W / 16); } q.globalAlpha = 0.06; for (let i = 0; i < 9000; i++) { q.fillStyle = i % 2 ? '#1f5f25' : '#9fd07a'; q.fillRect(Math.random() * W, Math.random() * W, 3, 3); } q.globalAlpha = 0.9; q.strokeStyle = '#f5f1e6'; q.lineWidth = 3; q.beginPath(); q.arc(W / 2, W / 2, 27 / (R + 8) * W / 2, 0, 7); q.stroke(); });
  const f = new THREE.Mesh(new THREE.CircleGeometry(R + 8, 64), new THREE.MeshLambertMaterial({ map: tex })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, CZ); f.receiveShadow = true; g.add(f); b.box(-1.7, 1.7, 0.003, 0.008, -c.P.L - 2.4, 2.4, '#c9b07a', 0); strip(c, '#d6bf8b');
  const at = (t, r, y) => V3(Math.cos(t) * r, y, CZ + Math.sin(t) * r), N = 72; for (let i = 0; i < N * 2; i++) b.beam(at(i / N * Math.PI, R, 0.12), at((i + 1) / N * Math.PI, R, 0.12), 0.14, i % 4 < 2 ? '#ffffff' : '#e4572e', 5);
  const tiers = grand ? [[R + 9, R + 24, 1.4, 11], [R + 22, R + 38, 14, 26]] : [[R + 9, R + 24, 1.4, 11]], crowd = [];
  const r = seeded(77); for (const [r0, r1, y0, y1] of tiers) {
    const rows = 10; for (let k = 0; k < rows; k++) { const ra = r0 + (r1 - r0) * k / rows, rb = r0 + (r1 - r0) * (k + 1) / rows, y = y0 + (y1 - y0) * (k + 1) / rows; const s = new THREE.Mesh(new THREE.RingGeometry(ra, rb, 64), stepMat(k, grand, night)); s.rotation.x = -Math.PI / 2; s.position.set(0, y, CZ); g.add(s); const s2 = new THREE.Mesh(new THREE.CylinderGeometry(ra, ra, (y1 - y0) / rows, 64, 1, true), stepMat(k + 1, grand, night)); s2.position.set(0, y - (y1 - y0) / rows / 2, CZ); g.add(s2); const n = Math.floor(ra * 3.1); for (let i = 0; i < n; i++) if (r() < 0.78) crowd.push([(i + r() * 0.4) / n * 6.283, (ra + rb) / 2, y]); }
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, y0 + 0.2, 64, 1, true), new THREE.MeshLambertMaterial({ color: '#1f2f5f', side: 2 })); wall.position.set(0, y0 / 2, CZ); g.add(wall);
  }
  const top = tiers.at(-1), roof = new THREE.Mesh(new THREE.RingGeometry(top[1] - 11, top[1] + 3, 64), new THREE.MeshLambertMaterial({ color: night ? '#3a4478' : '#eef2f4', side: 2 })); roof.rotation.x = -Math.PI / 2; roof.position.set(0, top[3] + 7, CZ); g.add(roof); const back = new THREE.Mesh(new THREE.CylinderGeometry(top[1] + 1, top[1] + 1, top[3] + 7, 64, 1, true), new THREE.MeshLambertMaterial({ color: night ? '#1d2550' : '#b9c6d2', side: 2 })); back.position.set(0, (top[3] + 7) / 2, CZ); g.add(back); for (let i = 0; i < 32; i++) { const a = at(i / 32 * 6.283, top[1], top[3]); b.cyl(a.x, top[3] + 3.5, a.z, 0.16, 7, '#e9eef2', 6); }
  const mat = new THREE.MeshLambertMaterial(), cheer = { value: 0 }, time = { value: 0 }; mat.onBeforeCompile = s => { s.uniforms.cheer = cheer; s.uniforms.tt = time; s.vertexShader = 'uniform float cheer;uniform float tt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3; transformed.y+=abs(sin(tt*7.+ph))*(.05+cheer*.75);'); };
  const body = new Builder(); body.cube(0, 0.35, 0, 0.5, 0.7, 0.4, '#ffffff'); body.ball(0, 0.92, 0, 0.2, 0.23, 0.2, '#8a5a3c', 1); mat.vertexColors = true; const im = new THREE.InstancedMesh(body.geo(), mat, crowd.length), m4 = new THREE.Matrix4(), cc = new THREE.Color(); crowd.forEach(([t, rr, y], i) => { const p = at(t, rr, y); m4.makeRotationY(-t - Math.PI / 2).setPosition(p); im.setMatrixAt(i, m4); im.setColorAt(i, cc.set(r() < 0.5 ? (grand ? '#2f6fd6' : '#f3a712') : SHIRTS[Math.floor(r() * 8)])); }); g.add(im); updates.push(t => { time.value = t; cheer.value = anim.cheer; });
  ['चाय चौक', 'GULLY CUP', 'वडापाव एक्सप्रेस', 'बॅट-बॉल स्टोअर', 'आनंद चाळ XI', 'GULLY CUP'].concat(['चाय चौक', 'GULLY CUP', 'वडापाव एक्सप्रेस', 'बॅट-बॉल स्टोअर', 'आनंद चाळ XI', 'GULLY CUP']).forEach((s, i, a) => { const t = i / a.length * 6.283 + 0.1, p = at(t, R + 4, 0.65), m = addSign(g, s, 13, 1.2, ['#d6336c', '#1f3f8f', '#f2b705', '#1f6f5f'][i % 4], i % 4 === 2 ? '#8a1c1c' : '#fff', p.x, p.y, p.z, 0, { glow: night, border: false }); m.lookAt(0, 0.65, CZ); });
  for (const t of [0.8, 2.35, 3.95, 5.5]) { const p = at(t, top[1] + 4, 0), h = top[3] + 17; b.cyl(p.x, h / 2, p.z, 0.55, h, '#8b97a3', 8, 0.6); const q = new Builder(); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) q.ball(x * 1.2 - 3, y * 1.2 - 1.8, 0, 0.5, 0.5, 0.2, night ? '#fffdf0' : '#e3e7ea'); const m = q.mesh({ glow: true }), o = new THREE.Group(); o.add(m, new Builder().cube(0, 0, -0.3, 8, 5.4, 0.3, '#5b6670').mesh({ cast: false })); o.position.set(p.x, h + 1, p.z); o.lookAt(0, 0, CZ); g.add(o); }
  const scr = addSign(g, grand ? 'FINAL\nगल्ली कप' : 'गल्ली\nक्रिकेट', 15, 7.5, '#10163a', '#ffd23f', 0, top[3] - 1, CZ - top[1] + 3, 0, { glow: true }); scr.scale.setScalar(1); b.box(-4, 4, 0, 4.5, CZ - R - 7, CZ - R - 6.8, '#f7f7f2');
  w.anchors = []; w.mandap = null; w.splat = [R * 0.8, -R * 0.8, R * 0.5]; w.fans = []; w.stand = { r: top[1] - 1, y: top[3] + 6.6 };
}
const mats = {}; const stepMat = (k, grand, night) => (mats[`${k % 2}${grand}${night}`] ||= new THREE.MeshLambertMaterial({ color: k % 2 ? (grand ? '#3a5fc0' : '#d98b2b') : '#cfd5da', side: 2 }));

function festive(c) {
  const { g, w, opt, updates, P } = c, f = opt.fest; if (!f || f === 'none') return;
  const b = new Builder(), q = new Builder(), r = seeded(55);
  if (w.stand) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, e = (i + 1) / 24 * 6.283; w.anchors.push([V3(Math.cos(a) * w.stand.r, w.stand.y, -9 + Math.sin(a) * w.stand.r), V3(Math.cos(e) * w.stand.r, w.stand.y, -9 + Math.sin(e) * w.stand.r)]); }
  const big = w.stand ? 3.4 : 1;
  if (f === 'diwali') {
    w.anchors.forEach(([a, e], k) => { let p = a; for (let i = 1; i <= 16; i++) { const u = i / 16, n = a.clone().lerp(e, u); n.y -= Math.sin(u * Math.PI) * 0.8 * big; b.beam(p, n, 0.012 * big, '#333', 3); q.ball(n.x, n.y - 0.08, n.z, 0.075 * big, 0.1 * big, 0.075 * big, ['#ffd23f', '#ff5f6d', '#62e0c8', '#ff9f1c', '#c79bff'][(i + k) % 5], 0); p = n; } const m = a.clone().lerp(e, 0.5), y = m.y - 1.35 * big; if (k % 2 === 0) { q.ball(m.x, y, m.z, 0.36 * big, 0.42 * big, 0.36 * big, '#ff8c2b', 1); for (let t = 0; t < 5; t++) b.cube(m.x + (t - 2) * 0.11 * big, y - 0.65 * big, m.z, 0.05 * big, 0.5 * big, 0.02, '#ffd23f'); } });
    for (const s of [-1, 1]) for (let z = -P.L; z <= 1; z += 1.5) { b.cyl(s * 1.9, 0.05, z, 0.1, 0.08, '#b5562f', 8, 1.3); q.ball(s * 1.9, 0.16, z, 0.035, 0.08, 0.035, '#ffcf5a', 0); }
    const ran = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshLambertMaterial({ transparent: true, map: canvasTex(256, 256, x => { const cs = ['#e0457b', '#ffd23f', '#3bb273', '#ffffff', '#ff8c2b', '#7768ae']; for (let k = 6; k > 0; k--) for (let i = 0; i < k * 4; i++) { const a = i / (k * 4) * 6.283; x.fillStyle = cs[(k + i % 2) % 6]; x.beginPath(); x.ellipse(128 + Math.cos(a) * k * 17, 128 + Math.sin(a) * k * 17, 15, 9, a, 0, 7); x.fill(); } }) })); ran.rotation.x = -Math.PI / 2; ran.position.set(-3.4, 0.02, -2.4); g.add(ran);
  } else if (f === 'holi') {
    const cs = ['#ff2e88', '#ffcf1f', '#22c55e', '#2f8bff', '#ff7a1a', '#a855f7']; const sx = w.splat[0]; for (let i = 0; i < 46; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(1, 14), new THREE.MeshLambertMaterial({ color: cs[i % 6], transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); const k = (0.3 + r() * 0.9) * (w.stand ? 2.4 : 1); const a = s.geometry.attributes.position; for (let j = 1; j < a.count; j++) { const u = 0.6 + r() * 0.7; a.setXY(j, a.getX(j) * u, a.getY(j) * u); } s.scale.setScalar(k); s.rotation.x = -Math.PI / 2; s.position.set((r() - 0.5) * 2 * sx, 0.02 + i * 0.0004, w.splat[1] + r() * (w.splat[2] - w.splat[1])); g.add(s); }
    w.anchors.forEach(([a, e], k) => { for (let i = 1; i < 14; i++) { const u = i / 14, n = a.clone().lerp(e, u); n.y -= Math.sin(u * Math.PI) * 0.6 * big; b.cube(n.x, n.y - 0.2 * big, n.z, 0.42 * big, 0.42 * big, 0.02, cs[(i + k) % 6], 0, 0, 0.78); } });
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; b.cyl(s * (2.4 + i * 0.1), 0.12, -1 - i * 1.8, 0.3, 0.1, '#c9ccd1', 12, 1.2); b.cyl(s * (2.4 + i * 0.1), 0.28, -1 - i * 1.8, 0.27, 0.26, cs[i], 12, 0.05); }
  } else if (f === 'ganpati') {
    w.anchors.forEach(([a, e], k) => { for (let i = 0; i <= 34; i++) { const u = i / 34, n = a.clone().lerp(e, u); n.y -= Math.sin(u * Math.PI) * 0.9 * big; b.ball(n.x, n.y, n.z, 0.13 * big, 0.13 * big, 0.13 * big, i % 3 ? '#ff9a1f' : '#ffd23f', 0); if (i % 5 === 2) b.cube(n.x, n.y - 0.35 * big, n.z, 0.14 * big, 0.42 * big, 0.03, '#2f8a3c'); } });
    const m = w.mandap; if (m) { const B = (x0, x1, y0, y1, z0, z1, k) => b.box(m.x + x0, m.x + x1, y0, y1, m.z + z0, m.z + z1, k); B(-2.3, 2.3, 0, 0.5, -1.2, 1.2, '#b3261e'); for (const x of [-2.1, 2.1]) { b.cyl(m.x + x, 2, m.z + 1, 0.14, 3.2, '#ffd23f', 10); b.cyl(m.x + x, 2, m.z - 1, 0.14, 3.2, '#ffd23f', 10); } B(-2.5, 2.5, 3.5, 3.9, -1.3, 1.3, '#d6336c'); b.cyl(m.x, 4.6, m.z, 1.6, 1.5, '#ff8c2b', 8, 0.05); b.ball(m.x, 5.5, m.z, 0.16, 0.22, 0.16, '#ffd23f'); B(-2, 2, 0.5, 3.4, -1.1, -1, '#8a1f5c'); for (let i = 0; i <= 16; i++) { const x = -2.1 + i * 4.2 / 16; b.ball(m.x + x, 3.4 - Math.sin(i / 16 * Math.PI) * 0.5, m.z + 1.25, 0.13, 0.13, 0.13, i % 2 ? '#ff9a1f' : '#ffd23f', 0); } q.cyl(m.x, 2.1, m.z - 0.9, 0.75, 0.05, '#ffe9a0', 24, 1, Math.PI / 2); B(-0.6, 0.6, 0.5, 1.2, -0.8, 0, '#ffd23f'); for (let i = 0; i < 5; i++) b.cyl(m.x - 1 + i * 0.5, 0.62, m.z + 0.7, 0.12, 0.24, '#fff3d6', 8, 0.05); addSign(g, 'गणपती बाप्पा मोरया', 4.2, 0.62, '#b3261e', '#ffe7a8', m.x, 3.72, m.z + 1.35, 0, { border: false }); }
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, x = s * Math.min(w.splat[0], 7.5) * 0.93, z = -2 - i * 2.6; b.cyl(x, 1.5, z, 0.03, 3, '#8a5a33', 5); const fl = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.8, 0, 1, -0.4, 0], 3)), new THREE.MeshBasicMaterial({ color: '#ff7a1a', side: 2 })); fl.position.set(x, 3, z); g.add(fl); updates.push(t => { fl.rotation.y = (s > 0 ? Math.PI : 0) + Math.sin(t * 2 + i) * 0.5; }); }
  }
  if (b.p.length) g.add(b.mesh()); if (q.p.length) g.add(q.mesh({ glow: true }));
}
function monsoon(c) {
  const { g, w, updates, P, night } = c, r = seeded(13), n = 1100, a = new Float32Array(n * 6), pos = []; for (let i = 0; i < n; i++) pos.push([(r() - 0.5) * 34, r() * 15, 9 - r() * 42, 15 + r() * 6]);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#dbe9f2', transparent: true, opacity: night ? 0.28 : 0.45 })); m.frustumCulled = false; g.add(m);
  updates.push((t, dt) => { pos.forEach((p, i) => { p[1] -= p[3] * dt; if (p[1] < 0) p[1] += 15; a.set([p[0], p[1], p[2], p[0] + 0.06, p[1] + 0.5, p[2]], i * 6); }); geo.attributes.position.needsUpdate = true; });
  const sx = Math.min(w.splat[0], 12); for (let i = 0; i < 13; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshPhongMaterial({ color: night ? '#34446c' : '#8fa3ad', transparent: true, opacity: 0.62, shininess: 140, specular: '#ffffff', depthWrite: false })); const k = 0.5 + r() * 1.1; s.scale.set(k, k * (0.5 + r() * 0.5), 1); s.rotation.x = -Math.PI / 2; s.rotation.z = r() * 3; s.position.set((r() - 0.5) * 2 * sx, 0.021 + i * 0.0003, 4 - r() * (P.L + 14)); g.add(s); }
  const rip = []; for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 14), new THREE.MeshBasicMaterial({ color: '#eaf4f8', transparent: true })); s.rotation.x = -Math.PI / 2; g.add(s); rip.push({ s, t: r() }); } updates.push((t, dt) => rip.forEach(q => { q.t += dt * 2; if (q.t > 1) { q.t = 0; q.s.position.set((Math.random() - 0.5) * 2 * sx, 0.03, 4 - Math.random() * 24); } q.s.scale.setScalar(0.02 + q.t * 0.22); q.s.material.opacity = (1 - q.t) * 0.5; }));
}
