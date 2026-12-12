import * as T from './vendor/three.module.js';
import { rooms, walls, doors, furniture, point } from './layout.js';
import { surfaces } from './materials.js?v=daylight-5';
import { interior } from './interior.js?v=daylight-5';

export function build() {
  const world = new T.Group(),
    ceilings = new T.Group(),
    lamps = [],
    m = surfaces();
  // Architectural coordinates use 88 drawing units per metre, height in metres.
  function place(g, x, y, z, key, parent = world) {
    const o = new T.Mesh(g, m(key));
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function box(x, y, z, w, h, d, key, r = 0, parent = world) {
    const large = Math.max(w, h, d);
    const step = large < 0.35 ? 0.13 : large < 0.67 ? 0.086 : large > 4 ? 0.083 : 0.058;
    const seg = (a) => Math.max(1, Math.ceil(a / step));
    r = Math.min(r, 0.49 * Math.min(w, h, d));
    const cuts = (a) => (r ? Math.max(5, seg(a) + 4) : seg(a));
    const g = new T.BoxGeometry(w, h, d, cuts(w), cuts(h), cuts(d));
    const { position: P, normal: N, uv: UV } = g.attributes;
    const v = new T.Vector3(),
      n = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
      lo = b.clone().negate();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      n.fromBufferAttribute(N, i);
      if (r) {
        // Sample two extra bands around each arris without losing the flat middle.
        for (const [k, len] of [
          ['x', w],
          ['y', h],
          ['z', d],
        ]) {
          const count = cuts(len),
            sign = Math.sign(v[k]),
            s = Math.round((0.5 - Math.abs(v[k]) / len) * count);
          v[k] = sign * (s < 2 ? len / 2 - s * r * 0.5 : (len - 2 * r) * (0.5 - (s - 2) / (count - 4)));
        }
        a.copy(v).clamp(lo, b);
        const q = v.clone().sub(a);
        if (q.lengthSq() > 1e-12) {
          q.normalize();
          N.setXYZ(i, q.x, q.y, q.z);
          v.copy(a).addScaledVector(q, r);
        }
        P.setXYZ(i, v.x, v.y, v.z);
      }
      let u = n.x ? v.z : v.x,
        t = n.y ? v.z : v.y;
      if (
        (key.startsWith('oak') || key.startsWith('walnut') || key.startsWith('ash')) &&
        (n.y || h < Math.max(w, d) * 0.4)
      )
        [u, t] = [t, u];
      UV.setXY(i, u + (n.x ? z : x), t + (n.y ? z : y));
    }
    return place(g, x, y, z, key, parent);
  }
  function B(x, z, w, d, h, key, y = 0.12, r = 0, parent = world) {
    const p = point(x + w / 2, z + d / 2);
    return box(p.x, y + h / 2, p.z, w / 88, h, d / 88, key, r, parent);
  }
  function ell(x, z, y, w, h, d, key) {
    const p = point(x, z),
      g = new T.SphereGeometry(1, 24, 16);
    g.scale(w / 176, h / 2, d / 176);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 32, uv.getY(i) * h * 2);
    return place(g, p.x, y, p.z, key);
  }
  function cyl(x, z, y, r, h, key, base = r, parent = world) {
    const p = point(x, z);
    return place(new T.CylinderGeometry(r, base, h, 24, Math.ceil(h / 0.08)), p.x, y, p.z, key, parent);
  }
  function pipe(points, r, key) {
    const path = new T.CatmullRomCurve3(
      points.map(([x, z, y]) => {
        const p = point(x, z);
        return new T.Vector3(p.x, y, p.z);
      }),
    );
    return place(new T.TubeGeometry(path, points.length * 5, r, 10, false), 0, 0, 0, key);
  }
  function lamp(x, z, y, r, power) {
    const p = point(x, z);
    lamps.push([p.x, y, p.z, r, power]);
  }
  function wall(x, z, u, v) {
    const w = u - x,
      d = v - z;
    B(x - 4, z - 4, w + 8, d + 8, 2.57, 'plaster', 0);
    if (z !== 230 && z !== 180) B(x - 4.7, z - 4.7, w + 9.4, d + 9.4, 0.072, 'ash:#d6c1a5', 0.12);
  }
  function windowPanel(x, z, w, low = 0.9) {
    B(x, z - 4, w, 8, 2.57 - 2.15, 'plaster', 2.15);
    B(x, z - 4, w, 8, low, 'plaster', 0);
    B(x - 1, z - 6, w + 2, 12, 0.034, 'ash', low - 0.02);
    for (const y of [low, 2.105]) B(x, z - 3, w, 6, 0.048, 'dark:#736b63', y);
    for (const dx of [0, w / 2, w - 3]) B(x + dx, z - 2.5, 3, 5, 2.15 - low, 'dark:#736b63', low);
    B(x + w / 2 - 1, z - 3.3, 1, 6.6, 2.15 - low, 'steel', low);
    const dir = z === 180 ? 1 : -1;
    B(x + w / 2 - 1, z + dir * 4 - 1, 3, 2, 0.098, 'steel', 1.055);
    B(x + w / 2, z + dir * 5 - 1, 7, 2, 0.021, 'dark', 1.09, 0.006);
  }
  for (const a of walls) {
    if (a[1] === 180 && a[3] === 180) {
      const [wx, ww] = a[0] === 100 ? [141, 132] : [493, 157];
      wall(a[0], 180, wx, 180);
      wall(wx + ww, 180, a[2], 180);
      windowPanel(wx, 180, ww);
    } else wall(...a);
  }
  windowPanel(285, 1080, 115, 0.15);
  windowPanel(500, 1080, 150, 0.15);
  B(336, 790, 124, 27, 0.105, 'floor', 0.015);
  B(170, 1076, 115, 10, 0.113, 'steel', 0.008);
  B(170, 1085, 115, 3, 0.032, 'dark', 0.02);
  B(344, 226, 112, 6, 0.105, 'tile:#bcb3a7', -0.105);
  B(336, 790, 124, 27, 0.068, 'plaster', 2.57, 0, ceilings);
  for (const [id, , x, z, w, d] of rooms) {
    const y = id === 'entrance' ? 0 : id === 'balcony' ? 0.02 : 0.12;
    const key =
      {
        entrance: 'tile:#bcb3a7',
        balcony: 'stone',
        wash: 'tile',
        bath: 'tile',
        toilet: 'stone:#ede8df',
        tatami: 'ash',
      }[id] || 'floor';
    const px = id === 'hall' ? 4 : 0,
      pz = ['hall', 'living', 'kitchen', 'entrance'].includes(id) ? 0 : 4;
    B(x - px, z - pz, w + 2 * px, d + 2 * pz, 0.105, key, y - 0.105);

    if (id === 'balcony') continue;
    B(
      x - 4,
      z - 4,
      w + 8,
      d + 8,
      0.068,
      'plaster',
      2.57 + 0.0003 * rooms.findIndex((r) => r[0] === id),
      0,
      ceilings,
    );
    if (['hall', 'entrance'].includes(id)) continue;
    const r = id === 'living' ? 0.28 : 0.155;
    cyl(x + w / 2, z + d / 2, 2.535, r, 0.07, 'enamel', r, ceilings);
    cyl(x + w / 2, z + d / 2, 2.498, r * 0.93, 0.01, 'light', r * 0.93, ceilings);
    lamp(
      x + w / 2,
      z + d / 2,
      2.47,
      r,
      { living: 2.6, storage: 1.4, toilet: 1.2, bath: 1.8, wash: 1.8, kitchen: 2.3 }[id] || 1.1,
    );
  }
  for (const z of [295, 480, 675, 805]) {
    cyl(400, z, 2.563, 0.081, 0.012, 'enamel', 0.081, ceilings);
    cyl(400, z, 2.554, 0.064, 0.009, 'light', 0.064, ceilings);
    lamp(400, z, 2.52, 0.075, 1.37);
  }
  // Door reveals, frame stops, and thresholds.
  for (const d of doors) {
    const x = d.x,
      z = d.z,
      w = d.w * d.sign,
      a = d.axis === 'x',
      key = d.front ? 'dark:#6f6354' : 'oak:#ccab88';
    for (const t of [0, w]) {
      B(x + (a ? t - 2 : -5.8), z + (a ? -5.8 : t - 2), a ? 4 : 11.6, a ? 11.6 : 4, 2.15, key, 0);
      if (!d.slide) {
        const shift = t === 0 ? Math.sign(w) * 3 : -Math.sign(w) * 3;
        B(
          x + (a ? t + shift - 1.3 : -5.1),
          z + (a ? -5.1 : t + shift - 1.3),
          a ? 2.6 : 10.2,
          a ? 10.2 : 2.6,
          2.12,
          key,
          0,
        );
      }
    }
    const X = x + (a ? Math.min(0, w) : -4),
      Z = z + (a ? -4 : Math.min(0, w));
    B(X, Z, a ? d.w : 8, a ? 8 : d.w, 0.408, d.front ? 'brick' : 'plaster', 2.162);
    B(X - 1.7, Z - 1.7, (a ? d.w : 8) + 3.4, (a ? 8 : d.w) + 3.4, 0.05, key, 2.12);
    B(X, Z, a ? d.w : 8, a ? 8 : d.w, 0.012, d.front || d.glass ? 'steel' : 'oak', d.front ? 0.012 : 0.12);
    if (!d.front) B(X, Z, a ? d.w : 8, a ? 8 : d.w, 0.095, 'oak', 0.023);
  }
  B(344, 356, 112, 11, 0.135, 'oak', 0, 0.005);
  // Covered communal walkway. Continuous deck and soffit around the recessed entrance.
  B(80, 45, 640, 131, 0.13, 'tile:#b9b1a4', -0.13);
  B(344, 176, 112, 50, 0.13, 'tile:#b9b1a4', -0.13);
  B(80, 45, 640, 135, 0.09, 'plaster', 2.57, 0, ceilings);
  B(344, 180, 112, 50, 0.09, 'plaster', 2.57, 0, ceilings);
  B(80, 45, 640, 6, 0.88, 'brick', 0);
  for (let x = 84; x < 720; x += 34) B(x, 47, 2, 2, 0.3, 'steel', 0.88);
  B(80, 45, 640, 6, 0.05, 'steel', 1.18);
  for (const x of [82, 705]) {
    B(x, 52, 13, 125, 2.57, 'brick', 0);
    B(x, 45, 13, 10, 2.57, 'brick', 0);
  }
  B(344, 228, 112, 4, 0.022, 'steel', 0);
  for (const x of [104, 696]) B(x, 1086, 2, 110, 0.072, 'stone:#837969', 0.02);
  for (const x of [344, 455]) B(x - 0.45, 175, 0.9, 51, 2.57, 'brick', 0);
  for (const x of [344, 445]) B(x, 225, 11, 1, 2.57, 'brick', 0);
  for (const [x, w] of [
    [104, 37],
    [273, 71],
    [456, 37],
    [650, 46],
  ])
    B(x, 175, w, 1, 2.57, 'brick', 0);
  for (const [x, w] of [
    [141, 132],
    [493, 157],
  ]) {
    B(x, 175, w, 1, 0.9, 'brick', 0);
    B(x, 175, w, 1, 0.42, 'brick', 2.15);
    for (let dx = 4; dx < w; dx += 11) B(x + dx, 170, 0.9, 1, 1.3, 'dark', 0.86);
    for (const y of [0.86, 2.14]) B(x, 169, w, 3, 0.023, 'dark', y);
  }
  B(446, 222, 9, 3, 0.31, 'dark', 1.28);
  B(446.6, 221.6, 7.8, 0.5, 0.27, 'steel', 1.3);
  B(447, 221, 7, 1, 0.087, 'glass', 1.46);
  cyl(450.5, 220.5, 1.5, 0.019, 0.01, 'dark').rotation.x = Math.PI / 2;
  B(448, 220.5, 5, 1, 0.035, 'dark', 1.327, 0.004);
  for (let i = 0; i < 4; i++) B(448, 221, 5, 0.7, 0.003, 'dark', 1.39 + i * 0.01);
  lamp(400, 195, 2.48, 0.11, 1.8);
  cyl(400, 195, 2.55, 0.11, 0.04, 'light', 0.11, ceilings);
  for (const z of [493, 760]) {
    B(455.3, z, 0.7, 6.8, 0.12, 'enamel', 1.16);
    B(454.8, z + 1, 0.6, 4.8, 0.043, '#dddcd6', 1.2);
  }
  B(344, 486, 2, 14, 0.2, 'enamel', 1.33);
  B(346, 488, 0.5, 10, 0.11, 'glass', 1.4);
  B(346, 488, 0.5, 3, 0.02, 'steel', 1.355);
  // The balcony is one step lower. Rails are seated in brackets on the parapet.
  B(100, 1080, 600, 124, 0.09, 'plaster', 2.569, 0, ceilings);
  B(100, 1200, 600, 5, 0.83, 'brick:#d5cec1', 0.02);
  for (let x = 104; x <= 696; x += 22) B(x, 1199, 1.5, 3, 0.37, 'dark', 0.85);
  for (const y of [0.85, 1.22]) B(100, 1197, 600, 6, 0.038, 'steel', y);
  for (const x of [100, 696]) B(x, 1080, 4, 120, 2.56, 'plaster', 0);
  for (const x of [338, 467]) {
    B(x, 1194, 3, 4, 1.04, 'steel', 0.82);
    B(x, 1160, 3, 36, 0.046, 'steel', 1.77);
    for (const z of [1164, 1179]) {
      cyl(x + 1.5, z, 1.825, 0.037, 0.035, 'dark').rotation.z = Math.PI / 2;
    }
  }
  for (const z of [1164, 1179]) {
    cyl(400, z, 1.825, 0.016, 2.42, 'steel').rotation.z = Math.PI / 2;
    for (const x of [293, 507]) cyl(x, z, 1.825, 0.019, 0.06, '#444c49').rotation.z = Math.PI / 2;
  }
  interior({ B, box, ell, cyl, pipe, lamp, world, ceilings, place, m }, furniture);
  return { world, ceilings, lamps, m };
}
