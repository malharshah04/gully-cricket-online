// The players. Each is a small jointed figure: poses are joint angles, and hands can reach for a point.
import { THREE, Builder, canvasTex } from './build.js';

const V = THREE.Vector3, v1 = new V(), v2 = new V(), q1 = new THREE.Quaternion(), A = 0.29, UP = new V(0, 1, 0);
const capG = {}; const cap = (r, l) => (capG[r + '_' + l] ||= new THREE.CapsuleGeometry(r, l, 4, 10).toNonIndexed());
const limb = (b, r, l, c, y = -l / 2, o = {}) => b.add(cap(r, Math.max(0.01, l - r)), o.x || 0, y, o.z || 0, o.sx || 1, 1, o.sz || 1, c, 0, 0, 0, 0);

export const SKINS = ['#a86b42', '#8a5532', '#c68a5c', '#6f4327'];
const ZERO = { y: 0, px: 0, pz: 0, tilt: 0, roll: 0, lean: 0, twist: 0, side: 0, hl: 0, kl: 0, hr: 0, kr: 0, spread: 0.06, al: 0.1, az: 0.12, el: 0.25, ar: 0.1, rz: 0.12, er: 0.25, head: 0, nod: 0 };

export class Person {
  constructor(o) {
    this.o = o; this.p = { ...ZERO }; const g = this.root = new THREE.Group(), sc = o.scale || 1; g.scale.setScalar(sc);
    const skin = o.skin || SKINS[0], pro = o.pro, top = o.shirt, leg = pro ? (o.pants || o.shirt) : o.shorts || '#39506b', mk = f => { const b = new Builder(); f(b); return b.mesh(); };
    this.body = new THREE.Group(); g.add(this.body); this.hips = new THREE.Group(); this.hips.position.y = 0.86; this.body.add(this.hips); this.torso = new THREE.Group(); this.hips.add(this.torso);
    if (o.aunty) {
      this.hips.add(mk(b => { b.cyl(0, -0.4, 0, 0.36, 0.92, top, 14, 0.62); b.cyl(0, -0.82, 0, 0.37, 0.07, '#ffd23f', 14, 1); b.cube(-0.12, -0.15, 0.27, 0.16, 0.7, 0.04, '#ffd23f', 0.12); }));
      this.torso.add(mk(b => { b.ball(0, 0.18, 0, 0.27, 0.34, 0.22, top, 2); b.ball(0, 0.4, 0, 0.25, 0.17, 0.18, '#ffd23f', 2); b.cube(0.08, 0.28, 0.17, 0.15, 0.62, 0.05, top, -0.1, 0, -0.5); b.cube(0.16, 0.22, -0.2, 0.2, 0.75, 0.04, top, 0.1, 0, 0.1); }));
    } else {
      this.hips.add(mk(b => { b.ball(0, 0, 0, 0.19, 0.15, 0.15, leg, 2); }));
      this.torso.add(mk(b => {
        b.add(cap(0.165, 0.2), 0, 0.27, 0, 1.16, 1.06, 0.84, top, 0, 0, 0, 0); b.ball(0, 0.43, 0, 0.235, 0.1, 0.135, top, 2); b.cyl(0, 0.5, 0, 0.066, 0.12, skin, 8); b.cyl(0, 0.495, 0, 0.1, 0.03, o.trim || '#ffffff', 12, 0.85);
        b.cyl(0, 0.02, 0, 0.185, 0.04, o.trim || '#ffffff', 14); if (o.trim) b.cube(0, 0.33, 0.138, 0.3, 0.05, 0.03, o.trim);
      }));
      const tex = canvasTex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.fillStyle = o.trim || '#fff'; c.textAlign = 'center'; c.font = '800 24px "Baloo 2",sans-serif'; c.fillText((o.name || '').slice(0, 9).toUpperCase(), 64, 30, 120); c.font = '800 78px "Baloo 2",sans-serif'; c.fillText(String(o.num ?? 7), 64, 104); });
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.29), new THREE.MeshLambertMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 })); back.position.set(0, 0.29, -0.15); back.rotation.y = Math.PI; this.torso.add(back);
    }
    this.headG = new THREE.Group(); this.headG.position.y = 0.55; this.torso.add(this.headG);
    this.headG.add(mk(b => {
      const hair = o.hair || '#1c1512'; b.ball(0, 0.13, 0, 0.135, 0.16, 0.14, skin, 3); b.ball(0, 0.1, 0.13, 0.022, 0.028, 0.026, skin, 1); for (const s of [-1, 1]) { b.ball(s * 0.135, 0.12, 0, 0.02, 0.035, 0.028, skin, 1); b.ball(s * 0.05, 0.145, 0.118, 0.026, 0.028, 0.016, '#ffffff', 1); b.ball(s * 0.05, 0.145, 0.133, 0.013, 0.016, 0.007, '#1b1210', 1); b.cube(s * 0.05, 0.188, 0.126, 0.05, 0.011, 0.012, hair, 0, 0, s * (o.aunty ? -0.25 : 0.1)); } b.cube(0, 0.058, 0.122, 0.055, 0.013, 0.012, '#7a2f2a');
      if (o.helmet) { b.ball(0, 0.18, -0.01, 0.17, 0.155, 0.175, o.helmet, 2); b.cube(0, 0.2, 0.17, 0.22, 0.02, 0.1, o.helmet); for (const y of [0.05, 0.1]) b.cube(0, y, 0.19, 0.2, 0.01, 0.01, '#d8dde2'); }
      else if (o.cap) { b.ball(0, 0.2, -0.01, 0.15, 0.115, 0.155, o.cap, 2); b.cube(0, 0.205, 0.17, 0.19, 0.02, 0.13, o.cap, 0.1); }
      else { b.ball(0, 0.2, -0.025, 0.147, 0.115, 0.145, hair, 2); if (o.style === 1) for (let i = 0; i < 5; i++) b.ball(-0.08 + i * 0.04, 0.29, 0.06, 0.035, 0.06, 0.05, hair, 0); if (o.style === 2) for (let i = 0; i < 9; i++) b.ball(Math.cos(i) * 0.11, 0.24 + (i % 3) * 0.03, Math.sin(i) * 0.1 - 0.02, 0.06, 0.06, 0.06, hair, 1); }
      if (o.beard) b.ball(0, 0.03, 0.05, 0.1, 0.065, 0.09, hair, 2);
      if (o.aunty) { b.ball(0, 0.17, -0.17, 0.085, 0.085, 0.08, hair, 2); b.ball(0, 0.25, -0.17, 0.05, 0.03, 0.05, '#ffffff', 1); b.ball(0, 0.185, 0.138, 0.014, 0.014, 0.006, '#d61f3a', 1); }
      if (o.elder) { b.ball(0, 0.03, 0.06, 0.1, 0.1, 0.09, '#f1eee8', 2); for (const s of [-1, 1]) b.cube(s * 0.05, 0.145, 0.145, 0.06, 0.045, 0.006, '#39506b'); }
    }));
    const arm = s => { const S = new THREE.Group(); S.position.set(s * 0.22, 0.44, 0); S.add(mk(b => { limb(b, 0.056, 0.3, pro ? top : skin, -0.145); b.add(cap(0.073, 0.05), 0, -0.055, 0, 1, 1.15, 1, o.aunty ? '#ffd23f' : top, 0, 0, 0, 0); })); const E = new THREE.Group(); E.position.y = -A; S.add(E); E.add(mk(b => { limb(b, 0.045, 0.27, skin, -0.125); b.ball(0, -0.29, 0, 0.05, 0.062, 0.05, o.gloves || skin, 2); if (o.gloves) b.ball(0, -0.29, 0.01, 0.078, 0.09, 0.06, o.gloves, 1); if (o.aunty) b.cyl(0, -0.22, 0, 0.053, 0.05, '#22c55e', 10); })); this.torso.add(S); const h = new THREE.Object3D(); h.position.y = -0.31; E.add(h); return { S, E, h }; };
    this.L = arm(1); this.R = arm(-1);
    if (!o.aunty) { const lg = s => { const H = new THREE.Group(); H.position.set(s * 0.1, -0.02, 0); H.add(mk(b => { limb(b, 0.078, 0.42, pro ? leg : skin, -0.2); if (!pro) b.add(cap(0.097, 0.12), 0, -0.1, 0, 1, 1.1, 1, leg, 0, 0, 0, 0); })); const K = new THREE.Group(); K.position.y = -0.41; H.add(K); K.add(mk(b => { limb(b, 0.06, 0.4, pro ? leg : skin, -0.19); if (o.pads) b.cube(0, -0.14, 0.06, 0.16, 0.5, 0.09, '#fdfbf4'); b.ball(0, -0.4, 0.05, 0.062, 0.045, 0.13, o.shoes || (pro ? '#ffffff' : '#3a2a22'), 2); if (!pro) b.cube(0, -0.375, 0.07, 0.11, 0.02, 0.05, '#e4572e'); })); this.hips.add(H); return { H, K }; }; this.l = lg(1); this.r = lg(-1); }
  }
  // Blend towards a pose. k = 1 snaps.
  pose(t, k = 1) {
    const p = this.p; for (const n in ZERO) { const to = t[n] ?? ZERO[n]; p[n] += (to - p[n]) * k; }
    this.body.position.set(p.px, p.y, p.pz); this.hips.position.y = 0.86; this.body.rotation.set(0, 0, 0);
    this.hips.rotation.set(p.tilt, 0, p.roll); this.torso.rotation.set(p.lean, p.twist, p.side); this.headG.rotation.set(p.nod, p.head, 0);
    this.L.S.rotation.set(-p.al, 0, p.az); this.L.E.rotation.set(-p.el, 0, 0); this.R.S.rotation.set(-p.ar, 0, -p.rz); this.R.E.rotation.set(-p.er, 0, 0);
    if (this.l) { this.l.H.rotation.set(-p.hl, 0, p.spread); this.l.K.rotation.x = p.kl; this.r.H.rotation.set(-p.hr, 0, -p.spread); this.r.K.rotation.x = p.kr; }
  }
  // Put a hand on a world point, bending the elbow as needed.
  reach(side, w, blend = 1) {
    const a = this[side]; this.root.updateWorldMatrix(true, true); v1.copy(w); this.torso.worldToLocal(v1).sub(a.S.position);
    const L2 = 0.31, d = Math.min(Math.max(v1.length(), 0.12), A + L2 - 0.004), c = (d * d - A * A - L2 * L2) / (2 * A * L2), b = Math.acos(Math.max(-1, Math.min(1, c)));
    v2.set(0, -A - L2 * Math.cos(b), L2 * Math.sin(b)).normalize(); q1.setFromUnitVectors(v2, v1.normalize());
    if (blend >= 1) { a.S.quaternion.copy(q1); a.E.rotation.set(-b, 0, 0); } else { a.S.quaternion.slerp(q1, blend); a.E.rotation.x += (-b - a.E.rotation.x) * blend; }
  }
  hand(side, out) { return this[side].h.getWorldPosition(out); }
}

const s = Math.sin, c = Math.cos;
export const POSES = {
  idle: t => ({ y: s(t * 2) * 0.006, lean: 0.03, al: 0.05, ar: 0.05, el: 0.3, er: 0.3, head: s(t * 0.6) * 0.3 }),
  ready: t => ({ y: -0.17 + s(t * 3) * 0.012, lean: 0.55, hl: 0.72, hr: 0.72, kl: 1, kr: 1, spread: 0.2, al: 0.85, ar: 0.85, el: 0.7, er: 0.7, nod: -0.4 }),
  keep: t => ({ y: -0.4 + s(t * 3) * 0.01, lean: 0.45, hl: 1.45, hr: 1.45, kl: 2, kr: 2, spread: 0.3, al: 0.9, ar: 0.9, el: 0.6, er: 0.6, nod: -0.35 }),
  run: (t, sp = 1) => { const q = t * 11 * sp, a = s(q), b = c(q); return { y: Math.abs(b) * 0.06 - 0.02, lean: 0.25, hl: a * 0.95 + 0.25, hr: -a * 0.95 + 0.25, kl: Math.max(0.15, 0.85 - b * 0.9), kr: Math.max(0.15, 0.85 + b * 0.9), al: -a * 0.95, ar: a * 0.95, el: 1.5, er: 1.5, twist: a * 0.14 }; },
  walk: t => { const q = t * 6, a = s(q); return { y: Math.abs(c(q)) * 0.02, lean: 0.05, hl: a * 0.45, hr: -a * 0.45, kl: Math.max(0, -c(q)) * 0.5, kr: Math.max(0, c(q)) * 0.5, al: -a * 0.45, ar: a * 0.45, el: 0.35, er: 0.35 }; },
  sit: t => ({ y: -0.42, hl: 1.5, hr: 1.5, kl: 1.5, kr: 1.5, lean: 0.12, al: 0.5, ar: 0.5, el: 0.7, er: 0.7, head: s(t * 0.7) * 0.35 }),
  stand: () => ({ y: -0.06, lean: 0.1, hl: 0.3, hr: 0.2, kl: 0.4, kr: 0.35, spread: 0.18, nod: -0.1 }),
  pick: u => ({ y: -0.36 * u, lean: 0.95 * u, hl: 1.25 * u, hr: 0.5 * u, kl: 1.4 * u, kr: 1.5 * u, al: 0.9, ar: 0.9, nod: -0.5 * u }),
  jump: () => ({ hl: 0.25, kl: 0.5, hr: -0.35, kr: 0.9, lean: -0.08, spread: 0.12, nod: -0.5 }),
  dive: () => ({ tilt: 1.28, lean: 0.06, hl: -0.1, hr: -0.35, kl: 0.25, kr: 0.6, spread: 0.16, nod: -0.85, al: 2.9, ar: 2.9, el: 0.1, er: 0.1 }),
  prone: () => ({ tilt: 1.5, lean: 0.03, hl: -0.05, hr: -0.1, kl: 0.15, kr: 0.3, spread: 0.14, nod: -0.8, al: 2.8, ar: 2.8, el: 0.3, er: 0.3 }),
  kneel: () => ({ y: -0.42, lean: 0.35, tilt: 0.1, hl: 1.45, kl: 1.55, hr: 0.1, kr: 1.6, al: 0.7, ar: 0.7, el: 0.8, er: 0.8 }),
  bowl: t => { // t is seconds from release
    if (t < -0.42) return { ...POSES.run(t, 0.85), az: 0.2 };
    const u = (t + 0.42) / 0.42, a = Math.max(0, Math.min(1.75, u)), j = Math.max(0, s(Math.min(1, u) * Math.PI)) * 0.16;
    return { y: j, lean: -0.22 + a * 0.5, twist: -0.5 + a * 0.55, ar: -Math.min(a, 1.7) * Math.PI, er: 0.05, rz: 0.1, al: 2.7 - a * 2.9, el: 0.2, az: 0.2, hl: a < 1 ? 0.95 : 0.55 - (a - 1) * 0.3, kl: a < 0.7 ? 0.9 : 0.12, hr: a < 1 ? -0.35 : 0.2 + (a - 1) * 0.9, kr: a < 1 ? 0.5 : 1.1 };
  },
  throw: u => ({ lean: -0.15 + u * 0.5, twist: -0.7 + u * 1.1, ar: -0.6 - u * 2.9 > -2.6 ? -2.5 : 2.9 - u * 1.5, rz: 0.5 - u * 0.4, er: 1.5 - u * 1.4, al: 1.5 - u * 1.2, el: 0.3, hl: 0.5, kl: 0.25, hr: -0.35, kr: 0.35 }),
  sad: () => ({ lean: 0.2, nod: 0.55, al: 0, ar: 0.05, el: 0.1, er: 0.1 }),
  argue: t => ({ lean: 0.1, ar: 1.3 + s(t * 9) * 0.25, er: 0.7 + s(t * 9) * 0.3, al: 1.1 + s(t * 7) * 0.3, el: 1.1, az: 0.5, rz: 0.4, twist: s(t * 3) * 0.2 }),
};
export const DANCES = [
  { name: 'Jump and roar', f: t => ({ y: Math.abs(s(t * 7)) * 0.35, al: 2.9, ar: 2.9, el: 0.25, er: 0.25, az: 0.3, rz: 0.3, hl: 0.3, kl: 0.6, hr: 0.1, kr: 0.5 }) },
  { name: 'Bhangra', f: t => { const a = s(t * 7); return { y: Math.abs(a) * 0.14, al: 2.5 + a * 0.4, ar: 2.5 - a * 0.4, el: 0.9, er: 0.9, az: 0.5, rz: 0.5, hl: Math.max(0, a) * 1.1, kl: Math.max(0, a) * 1.5, hr: Math.max(0, -a) * 1.1, kr: Math.max(0, -a) * 1.5, side: a * 0.18 }; } },
  { name: 'Nagin dance', f: t => ({ y: -0.16 + s(t * 5) * 0.08, lean: -0.1, side: s(t * 5) * 0.4, al: 2.7, ar: 2.7, el: 1.5, er: 1.5, az: -0.15, rz: -0.15, hl: 0.5, kl: 0.8, hr: 0.5, kr: 0.8, twist: s(t * 2.5) * 0.5 }) },
  { name: 'Aeroplane', f: t => ({ ...POSES.run(t), al: 0, ar: 0, az: 1.45, rz: 1.45, el: 0, er: 0, side: s(t * 3) * 0.3 }) },
  { name: 'Ganpati visarjan', f: t => { const a = s(t * 9); return { y: Math.abs(a) * 0.1, al: 2.3 + a * 0.7, ar: 2.3 + a * 0.7, el: 0.5, er: 0.5, az: 0.35, rz: 0.35, hl: a > 0 ? 0.6 : 0, kl: a > 0 ? 0.9 : 0.1, hr: a < 0 ? 0.6 : 0, kr: a < 0 ? 0.9 : 0.1, twist: s(t * 4.5) * 0.4 }; } },
];

export const BATS = {
  tape: { name: 'Taped bat', desc: 'Old, heavy, trusted', power: 1, need: 0 }, plank: { name: 'Wooden plank', desc: 'From the building site. Wide edges', power: 0.96, need: 0 },
  paddle: { name: 'Washing paddle', desc: "Aunty's dhoka. Small but mean", power: 1.03, need: 2 }, willow: { name: 'English willow', desc: "Cousin's bat from Nagpur", power: 1.06, need: 4 }, gold: { name: 'Golden bat', desc: 'Only for a gully champion', power: 1.1, need: 8 },
};
export function makeBat(kind) {
  const b = new Builder(), h = c => { b.cyl(0, -0.03, 0, 0.018, 0.34, c, 8); };
  if (kind === 'plank') { h('#a87b4e'); b.cube(0, -0.52, 0, 0.13, 0.66, 0.035, '#b98a57'); b.cube(0.02, -0.5, 0.019, 0.02, 0.5, 0.002, '#8f6739'); }
  else if (kind === 'paddle') { h('#8a5a33'); b.cube(0, -0.42, 0, 0.12, 0.5, 0.07, '#a87344'); b.cube(0, -0.68, 0, 0.1, 0.05, 0.065, '#8a5a33'); for (let i = 0; i < 4; i++) b.cube(0, -0.28 - i * 0.1, 0.036, 0.11, 0.015, 0.004, '#6e4526'); }
  else { const g = kind === 'gold', w = g ? '#f6c52e' : kind === 'willow' ? '#edd9ab' : '#d6b477'; h(g ? '#7a1020' : kind === 'willow' ? '#1f3f8f' : '#2b2b30'); b.cube(0, -0.5, 0, 0.11, 0.6, 0.045, w); b.cube(0, -0.56, -0.026, 0.05, 0.44, 0.028, w); b.ball(0, -0.8, 0, 0.055, 0.04, 0.022, w, 1); if (kind === 'tape') for (const y of [-0.42, -0.7]) b.cube(0, y, 0, 0.114, 0.07, 0.05, '#31343a'); else b.cube(0, -0.36, 0.0235, 0.085, 0.16, 0.002, g ? '#b3261e' : '#d6336c'); }
  return b.mesh();
}
const X = new V(), Y = new V(), Z = new V(), MM = new THREE.Matrix4();
// Point the bat from its grip along dir, with the face towards `face`.
export function aimBat(bat, grip, dir, face) { Y.copy(dir).normalize().negate(); Z.copy(face).addScaledVector(Y, -Y.dot(face)).normalize(); X.crossVectors(Y, Z); bat.quaternion.setFromRotationMatrix(MM.makeBasis(X, Y, Z)); bat.position.copy(grip); }

export const SHIRT_COLORS = ['#e4572e', '#1f6fd6', '#f2b705', '#1f9d61', '#d6336c', '#7a3ff2', '#f5f1e6', '#15151a'];
export const NAMES = ['Bunty', 'Pappu', 'Raju', 'Sonu', 'Chintu', 'Vicky', 'Golu', 'Mahesh', 'Tushar', 'Aakash', 'Imran', 'Joseph'];

export function animal(kind) {
  const b = new Builder(), g = new THREE.Group(), legs = [], m = kind === 'cow' ? { c: '#f0e6d6', d: '#6b4a34', s: 1 } : { c: '#c98a4b', d: '#7a4f28', s: 0.5 };
  b.ball(0, 0.95, 0, 0.33, 0.36, 0.72, m.c, 2); b.ball(0.12, 1.02, -0.2, 0.25, 0.28, 0.3, m.d, 1); b.ball(0, 1.2, 0.72, 0.16, 0.2, 0.26, m.c, 2); b.ball(0, 1.12, 0.94, 0.11, 0.1, 0.12, kind === 'cow' ? '#d9a68f' : m.d, 1); for (const s of [-1, 1]) { b.ball(s * 0.2, 1.3, 0.66, 0.11, 0.045, 0.06, m.d, 1); b.ball(s * 0.1, 1.27, 0.88, 0.024, 0.024, 0.02, '#111', 1); if (kind === 'cow') b.cyl(s * 0.1, 1.45, 0.66, 0.035, 0.24, '#e9dfc8', 6, 0.2, 0, -s * 0.4); } if (kind === 'cow') { b.ball(0, 1.24, -0.12, 0.17, 0.2, 0.22, m.c, 2); for (let i = 0; i < 9; i++) b.ball(Math.cos(i * 0.7) * 0.2, 1.06 + Math.sin(i * 0.7) * 0.17, 0.56, 0.05, 0.05, 0.05, i % 2 ? '#ff9a1f' : '#ffd23f', 0); }
  b.cyl(0, 0.85, -0.74, 0.025, 0.55, m.d, 5, 1, kind === 'cow' ? 0.15 : -0.9); g.add(b.mesh());
  for (const [x, z] of [[-0.18, 0.42], [0.18, 0.42], [-0.18, -0.42], [0.18, -0.42]]) { const q = new Builder(); q.cyl(0, -0.32, 0, 0.065, 0.66, m.c, 7, 1.2); q.cube(0, -0.63, 0.02, 0.12, 0.08, 0.15, '#3a2a22'); const l = q.mesh(); l.position.set(x, 0.68, z); g.add(l); legs.push(l); }
  g.scale.setScalar(m.s); return { g, step: t => legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 6 / Math.sqrt(m.s) + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4; }) };
}
