// Small helpers that turn many coloured shapes into one mesh, so each place draws quickly on a phone.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

const UB = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), cache = {};
const cylG = (s, t) => (cache['c' + s + t] ||= new THREE.CylinderGeometry(t, 1, 1, s).toNonIndexed());
const sphG = d => (cache['s' + d] ||= new THREE.IcosahedronGeometry(1, d));
const col = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), N3 = new THREE.Matrix3();

export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, shade = 0.12) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); N3.getNormalMatrix(M);
    const gp = g.attributes.position, gn = g.attributes.normal; col.set(color);
    for (let i = 0; i < gp.count; i++) {
      const low = gp.getY(i) < 0 ? 1 - shade : 1;
      V.fromBufferAttribute(gp, i).applyMatrix4(M); this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
      this.c.push(col.r * low, col.g * low, col.b * low);
    }
    return this;
  }
  box(x0, x1, y0, y1, z0, z1, c, shade) { return this.add(UB, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, 0, 0, 0, shade); }
  cube(x, y, z, sx, sy, sz, c, rx, ry, rz) { return this.add(UB, x, y, z, sx, sy, sz, c, rx, ry, rz); }
  cyl(x, y, z, r, h, c, seg = 10, top = 1, rx = 0, rz = 0) { return this.add(cylG(seg, top), x, y, z, r, h, r, c, rx, 0, rz); }
  ball(x, y, z, sx, sy, sz, c, d = 1) { return this.add(sphG(d), x, y, z, sx, sy, sz, c); }
  beam(a, b, r, c, seg = 5) {
    const d = new THREE.Vector3().subVectors(b, a), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q);
    return this.add(cylG(seg, 1), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, d.length(), r, c, e.x, e.y, e.z, 0);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
  mesh(o = {}) {
    const m = new THREE.Mesh(this.geo(), o.glow ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, ...(o.mat || {}) }));
    if (!o.glow) { m.castShadow = o.cast !== false; m.receiveShadow = true; }
    return m;
  }
}
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); }
  return t;
}
export function sign(text, w, h, bg, fg, o = {}) {
  const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 6; if (o.border !== false) g.strokeRect(9, 9, W - 18, H - 18);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n'); lines.forEach((l, i) => { let s = H / lines.length * (o.size || 0.62); g.font = `800 ${s}px "Baloo 2","Noto Sans Devanagari",sans-serif`; while (g.measureText(l).width > W * 0.88) { s *= 0.94; g.font = `800 ${s}px "Baloo 2","Noto Sans Devanagari",sans-serif`; } g.fillText(l, W / 2, H * (i + 0.54) / lines.length); });
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t }));
}
export function ground(base, spots, rep, o = {}) {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.05 + r() * 0.12; const q = 1 + r() * (i % 40 ? 3 : 34); g.beginPath(); g.ellipse(r() * W, r() * H, q, q * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; o.more?.(g, W, H, r);
  }, { rep });
}
