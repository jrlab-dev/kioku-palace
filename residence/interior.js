import * as T from './vendor/three.module.js';
import { point } from './layout.js';
export function interior({ B, box, ell, cyl, pipe, lamp, world, ceilings, place, m }, furniture) {
  const ink = '#2d3839',
    rust = '#b26642',
    cream = '#fff7e6',
    forest = '#415f57',
    gold = '#d8ac60',
    steel = 'steel',
    white = 'porcelain',
    linen = 'linen:',
    wood = 'oak',
    nut = 'walnut';
  const palette = [forest, rust, cream, '#52738a', gold, '#b2b9a4', '#723f3d'];
  const feet = (x, z, w, d, h, key = nut) => {
    for (const dx of [3, w - 7]) for (const dz of [3, d - 7]) B(x + dx, z + dz, 4, 4, h, key, 0.12, 0.006);
  };
  function mug(x, z, y, col = cream) {
    cyl(x, z, y + 0.046, 0.045, 0.092, col, 0.036);
    cyl(x, z, y + 0.093, 0.039, 0.002, '#583321');
    pipe(
      [
        [x + 3, z, y + 0.075],
        [x + 6, z, y + 0.077],
        [x + 6, z, y + 0.04],
        [x + 3, z, y + 0.025],
      ],
      0.006,
      col,
    );
  }
  function pot(x, z, y, s = 1) {
    cyl(x, z, y + 0.112 * s, 0.128 * s, 0.224 * s, rust, 0.09 * s);
    cyl(x, z, y + 0.21 * s, 0.138 * s, 0.042 * s, '#bf7553');
    cyl(x, z, y + 0.232 * s, 0.119 * s, 0.008 * s, '#443322');
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = (11 + (i % 3) * 5) * s,
        dx = Math.cos(a) * r,
        dz = Math.sin(a) * r,
        t = y + (0.39 + i * 0.032) * s;
      pipe(
        [
          [x, z, y + 0.225 * s],
          [x + dx * 0.34, z + dz * 0.34, t - 0.055 * s],
          [x + dx * 0.85, z + dz * 0.85, t],
        ],
        0.003 * s,
        forest,
      );
      const o = ell(
        x + dx,
        z + dz,
        t,
        18 * s,
        0.013 * s,
        8 * s,
        ['#547437', '#355c38', '#769245', '#355738'][i % 4],
      );
      o.rotation.order = 'YXZ';
      o.rotation.y = -a;
      o.rotation.z = 0.45 - (i % 4) * 0.2;
      o.rotation.x = Math.sin(a) * 0.6;
    }
  }
  function vase(x, z, y) {
    ell(x, z, y + 0.081, 12, 0.167, 12, 'enamel:#c4d3cc');
    cyl(x, z, y + 0.173, 0.028, 0.095, 'enamel:#c4d3cc');
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        X = x + 6 * Math.cos(a),
        Z = z + 9 * Math.sin(a),
        Y = y + 0.32 + 0.048 * (j % 4);
      pipe(
        [
          [x, z, y + 0.2],
          [X, Z, Y],
        ],
        0.002,
        forest,
      );
      for (let i = 0; i < 5; i++)
        ell(
          X + 1.4 * Math.sin(i * 1.26),
          Z + 1.4 * Math.cos(i * 1.26),
          Y,
          3,
          0.028,
          3,
          j % 2 ? cream : '#efb37e',
        );
      ell(X, Z, Y + 0.014, 1.6, 0.016, 1.6, gold);
      ell((X + x) / 2, (Z + z) / 2, Y - 0.06, 2, 0.014, 6, forest).rotation.y = a;
    }
  }
  function bottle(x, z, y, h, key) {
    cyl(x, z, y + h * 0.39, 0.037, h * 0.78, key);
    cyl(x, z, y + h * 0.81, 0.019, h * 0.06, key, 0.037);
    cyl(x, z, y + h * 0.91, 0.013, h * 0.14, steel);
    B(x - 3, z - 0.8, 4, 1.6, 0.013, ink, y + h * 0.97);
    cyl(x, z, y + h * 0.45, 0.0375, h * 0.32, cream);
  }
  function books(x, z, y, w, d) {
    for (let i = 0; i < 3; i++) {
      const dx = x + i * 0.8,
        dz = z - i * 0.6;
      B(dx, dz, w, d, 0.035, palette[i + 2], y + i * 0.036, 0.003);
      B(dx + 0.5, dz - 0.1, w - 1, d + 0.2, 0.027, '#efe6cd', y + i * 0.036 + 0.004);
    }
  }
  // Curved cloth with broad, weighted folds plus smaller wrinkles near the hem.
  function curtain(x, z, w, bottom, col) {
    const h = 2.32 - bottom,
      geom = new T.PlaneGeometry(w / 88, h, 42, 20);
    const a = geom.attributes.position,
      uv = geom.attributes.uv;
    for (let i = 0; i < a.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i),
        phase = u * Math.PI * 10 + 0.25 * Math.sin(v * 5 + u * 6);
      a.setXYZ(
        i,
        a.getX(i) * (1 + 0.15 * (1 - v)),
        a.getY(i) + 0.008 * Math.cos(phase) * (1 - v),
        0.036 * Math.sin(phase) + 0.011 * Math.cos(phase * 2),
      );
      uv.setXY(i, (u * w) / 88, v * h);
    }
    geom.computeVertexNormals();
    const p = point(x + w / 2, z);
    const c = place(geom, p.x, bottom + h / 2, p.z, linen + col);
    c.material.side = T.DoubleSide;
  }
  for (const [x, z, w, b, col] of [
    [133, 190, 148, 0.78, '#acb8aa'],
    [485, 190, 172, 0.79, '#8bafba'],
    [151, 1067, 264, 0.138, '#eadccc'],
  ]) {
    cyl(x + w / 2, z, 2.34, 0.014, w / 88, 'dark').rotation.z = Math.PI / 2;
    for (const dx of [0, w - 25]) curtain(x + dx, z, 25, b, col);
  }
  // Raised tatami, sewn borders parallel to the long sides.
  for (const [x, z, w, d] of [
    [464, 843, 155, 77.5],
    [619, 843, 77, 155],
    [541, 998, 155, 78],
    [464, 920.5, 77, 155.5],
    [541, 920.5, 78, 77.5],
  ]) {
    const mat = B(x, z, w, d, 0.044, 'tatami', 0.12);
    const uv = mat.geometry.attributes.uv;
    if (d > w) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
    for (const edge of [0, 1])
      B(
        x + (d > w ? edge * (w - 2) : 0),
        z + (d > w ? 0 : edge * (d - 2)),
        d > w ? 2 : w,
        d > w ? d : 2,
        0.004,
        linen + '#506044',
        0.164,
      );
  }
  for (const x of [501, 638]) {
    B(x, 1071, 12, 2, 1.94, 'ash', 0.17);
    for (let i = 0; i < 10; i++) B(x, 1070, 12, 1, 0.016, nut, 0.18 + i * 0.205);
  }
  // A recessed runner leaves the step at the entrance visible.
  B(354, 371, 92, 41, 0.009, linen + '#879792', 0.121);
  for (const z of [373, 377, 405, 409]) B(354, z, 92, 1, 0.002, linen + cream, 0.131);
  // Landscape print above the seating, two on the bedroom wall.
  function print(z, y, w, h, c) {
    B(104, z, w * 0.05, w, h, nut, y);
    B(104 + w * 0.05, z + 1, w * 0.025, w - 2, h - 0.025, cream, y + 0.012);
    const x = 104 + w * 0.075;
    B(x, z + 5, 0.2, w - 10, h - 0.12, c, y + 0.06);
  }
  print(838, 1.16, 75, 0.85, '#bacdca');
  print(305, 1.16, 47, 0.59, '#cfddd6');
  print(368, 1.16, 47, 0.59, '#e4bc99');
  for (const [type, zone, x, z, w, d, h] of furniture) {
    const X = x + w / 2,
      Z = z + d / 2,
      top = 0.12 + h;
    if (type === 'shoe') {
      B(x, z, w, d, 0.96, nut, 0.076, 0.008);
      B(x - 1, z - 1, w + 2, d + 2, 0.034, 'stone', 1.036, 0.006);
      for (const t of [0, 1]) {
        B(x - 1, z + 0.25 + (t * d) / 2, 1.6, d / 2 - 0.5, 0.946, wood, 0.082, 0.004);
        B(x - 2.4, Z + (t ? 3 : -4), 1.6, 1, 0.145, 'brass', 0.77, 0.005);
      }
      vase(X, z + 15, 1.07);
      ell(X, Z + 5, 1.086, 15, 0.035, 21, 'enamel:#47625e');
      cyl(X, Z + 3, 1.107, 0.029, 0.006, 'brass');
      B(X - 1, Z + 4, 1.5, 6, 0.006, steel, 1.11);
      for (const u of [0, 1]) {
        ell(421 - u * 10, 332, 0.031, 8, 0.05, 21, '#645040');
        ell(421 - u * 10, 328, 0.058, 8, 0.058, 13, linen + '#b89e78');
      }
    }
    if (type === 'bed' || type === 'bedChild') {
      const child = type === 'bedChild',
        col = child ? '#7fa3bf' : '#92a79c';
      feet(x, z, w, d, 0.17);
      B(x, z, w, d, 0.205, nut, 0.225, 0.019);
      B(x, z, w, 4, 0.91, nut, 0.12, 0.016);
      B(x + 1, z + 4, w - 2, d - 4, 0.203, linen + cream, 0.405, 0.066);
      for (let i = 0; i < (child ? 1 : 2); i++) {
        const cx = child ? X : X + (i ? 32 : -32);
        ell(cx, z + 26, 0.673, 63, 0.186, 38, linen + '#fffdf3').rotation.y = i ? 0.05 : -0.08;
        const pillow = B(cx - 23, z + 30, 46, 26, 0.172, linen + (child ? gold : '#c9c2ae'), 0.61, 0.083);
        pillow.rotation.x = 0.23;
      }
      const quilt = B(x + 0.6, z + 53, w - 1.2, d - 54, 0.165, linen + col, 0.552, 0.08);
      const { position: P } = quilt.geometry.attributes;
      for (let i = 0; i < P.count; i++) {
        const u = P.getX(i),
          v = P.getZ(i);
        P.setY(
          i,
          P.getY(i) +
            0.011 * Math.sin(15 * u + v * 3) +
            0.006 * Math.cos(31 * u - 5 * v) +
            0.007 * Math.sin(v * 24),
        );
      }
      quilt.geometry.computeVertexNormals();
      B(x + 1, z + 48, w - 2, 23, 0.11, linen + (child ? '#b3ccdf' : '#c3cec0'), 0.66, 0.05);
      B(x, z + d - 41, w, 29, 0.069, linen + (child ? '#425d70' : '#527064'), 0.697, 0.033);
      for (let j = 0; j < 3; j++) B(x + 3, z + d - 24 + j * 2, w - 6, 0.68, 0.003, linen + cream, 0.766);
      if (child) {
        ell(X, z + 46, 0.907, 16, 0.168, 15, '#c69760');
        for (const u of [-1, 1]) {
          ell(X + u * 6, z + 45, 0.97, 6, 0.062, 5, '#b0814d');
          ell(X + u * 3, z + 52, 0.925, 1.5, 0.018, 1.5, ink);
        }
        ell(X, z + 53, 0.884, 7, 0.045, 4, cream);
        ell(X, z + 54.8, 0.89, 2, 0.02, 1, ink);
        ell(X, z + 51, 0.79, 14, 0.15, 14, '#cc9d60');
      }
    }
    if (type === 'night') {
      feet(x, z, w, d, 0.11);
      B(x, z, w, d, h - 0.1, nut, 0.22, 0.009);
      B(x + 1, z + d - 1, w - 2, 2, 0.156, wood, top - 0.176, 0.006);
      cyl(X, z + d + 1, top - 0.09, 0.017, 0.025, 'brass').rotation.x = Math.PI / 2;
      cyl(X - 4, Z - 5, top + 0.019, 0.089, 0.038, 'brass');
      cyl(X - 4, Z - 5, top + 0.18, 0.013, 0.33, 'brass');
      const shade = point(X - 4, Z - 5);
      const cloth = new T.CylinderGeometry(0.09, 0.136, 0.176, 60, 6, true);
      const pos = cloth.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const r = (i % 61) % 2 ? 1.025 : 0.975;
        pos.setXYZ(i, pos.getX(i) * r, pos.getY(i), pos.getZ(i) * r);
      }
      cloth.computeVertexNormals();
      const shadeFabric = 'linen:#ffe6b5';
      const lampShade = place(cloth, shade.x, top + 0.33, shade.z, shadeFabric);
      lampShade.material.side = T.DoubleSide;
      lampShade.material.emissive.set('#ffce80');
      lampShade.material.emissiveIntensity = 0.75;
      ell(X - 4, Z - 5, top + 0.337, 8, 0.091, 8, 'light:#fff0cd');
      lamp(X - 4, Z - 5, top + 0.232, 0.085, 0.26);
      B(X - 4, Z + 7, 18, 7, 0.067, 'ash', top, 0.014);
      B(X - 3, Z + 13, 16, 1.1, 0.052, ink, top + 0.009);
      for (const [k, segments] of ['abcdef', 'bc', 'abdeg', 'abcdg'].entries()) {
        const a = X + 0.2 + 3.04 * k;
        for (const seg of segments) {
          const i = 'abcdefg'.indexOf(seg),
            b = [0, -1, -1, 0, 0, 0, 0][i],
            v = [2, 1.5, 0.5, 0, 0.5, 1.5, 1][i];
          B(
            a - b * 1.5,
            Z + 14.12,
            'adg'.includes(seg) ? 1.52 : 0.25,
            0.18,
            'adg'.includes(seg) ? 0.003 : 0.014,
            'light:#ffbf61',
            top + 0.019 + v * 0.015,
          );
        }
      }
    }
    if (type === 'wardrobe') {
      B(x, z, w, d, 0.05, nut);
      B(x, z, w, d, 0.045, nut, 2.155);
      if (d > w) {
        B(x, z, 1.8, d, 2, wood);
        B(x, z, w, 1.7, 2, wood);
        pipe(
          [
            [X, z, 1.887],
            [X, z + d, 1.887],
          ],
          0.017,
          steel,
        );
        for (let j = 0; j < 8; j++) {
          const a = z + 8 + j * 12,
            l = 0.71 + 0.13 * (j % 3),
            key = linen + palette[j % 7];
          pipe(
            [
              [X - 1, a, 1.87],
              [X, a, 1.918],
              [X + 2, a, 1.893],
              [X, a, 1.78],
              [X + 10, a, 1.7],
              [X - 10, a, 1.7],
              [X, a, 1.78],
            ],
            0.007,
            wood,
          );
          B(x + 2, a - 4, w - 4, 8, l, key, 1.73 - l, 0.041);
          for (const side of [-1, 1])
            B(X - 3, a + side * 2.25, 7, 2, 0.109, key, 1.67, 0.01).rotation.x = side * 0.51;
          for (let t = 0; t < 3; t++) B(x + w - 4, a - 3 + t * 2, 2, 2, l * 0.3, key, 1.73 - l, 0.01);
          B(x + w - 6, a - 4, 7, 8, l * 0.72, key, 1.7 - l * 0.72, 0.036).rotation.z = 0.1;
        }
      } else {
        B(x, z + d - 2, w, 2, 2, wood);
        B(x + w - 2, z, 2, d, 2, wood);
        for (let i = 0; i < 5; i++) {
          const y = 0.175 + 0.39 * i;
          B(x, z, w, d, 0.033, wood, y);
          for (let j = 0; j < 2; j++) {
            B(
              x + 3 + j * 38,
              z + 1,
              35,
              d - 2,
              0.272,
              linen + (i % 2 ? cream : '#a0aea7'),
              y + 0.034,
              0.019,
            );
            B(x + 16 + j * 38, z + 0.8, 9, 0.3, 0.033, '#665f53', y + 0.215);
          }
        }
      }
    }
    if (type === 'desk' || type === 'dining' || type === 'coffee') {
      feet(x, z, w, d, h - 0.044);
      B(x, z, w, d, 0.048, type === 'desk' ? 'ash' : wood, top - 0.048, 0.016);
      if (type === 'desk') {
        B(x + 16, z + 14, 36, 24, 0.015, cream, top);
        B(x + 34, z + 14, 0.5, 24, 0.002, '#b6ada1', top + 0.016);
        for (let i = 0; i < 9; i++) B(x + 18, z + 17 + i * 2, 14, 0.15, 0.001, '#9fb5bb', top + 0.016);
        cyl(X + 3, Z + 3, top + 0.023, 0.005, 0.175, rust).rotation.z = 1.16;
        cyl(x + 64, z + 10, top + 0.055, 0.046, 0.11, forest);
        for (let i = 0; i < 5; i++)
          cyl(x + 63 + (i % 3), z + 9 + (i % 2), top + 0.132, 0.005, 0.163, palette[i]).rotation.z =
            (2 - i) * 0.17;
        cyl(x + 9, z + 9, top + 0.012, 0.072, 0.024, ink);
        pipe(
          [
            [x + 9, z + 9, top],
            [x + 9, z + 9, top + 0.36],
            [x + 24, z + 11, top + 0.41],
          ],
          0.012,
          ink,
        );
        cyl(x + 24, z + 11, top + 0.36, 0.044, 0.118, gold, 0.087);
        lamp(x + 24, z + 11, top + 0.29, 0.07, 0.15);
        books(x + 55, z + 22, top, 19, 13);
      } else if (type === 'dining') {
        for (const side of [-1, 1]) {
          const a = X + side * 18,
            b = Z + side * 13;
          B(a - 17, b - 12, 34, 24, 0.004, linen + '#af967a', top);
          cyl(a, b, top + 0.021, 0.11, 0.032, white, 0.066);
          cyl(a, b, top + 0.038, 0.094, 0.003, '#ebede9');
          for (const k of [0, 1]) B(a + 12 + k * 1.1, b - 9, 0.6, 18, 0.006, nut, top + 0.005);
          mug(a + side * 13, b - 6, top + 0.005, side > 0 ? forest : rust);
        }
        vase(X, Z + 4, top);
        cyl(X, Z, 2.355, 0.006, 0.41, ink, 0.006, ceilings);
        cyl(X, Z, 2.11, 0.053, 0.168, 'dark:#47635b', 0.215, ceilings);
        cyl(X, Z, 2.025, 0.192, 0.006, 'light', 0.192, ceilings);
        lamp(X, Z, 2, 0.17, 1);
      } else {
        books(x + 6, z + 11, top, 23, 24);
        mug(x + 46, z + 16, top, forest);
        B(x + 36, z + 29, 18, 5, 0.02, ink, top, 0.007);
        for (let i = 0; i < 6; i++) B(x + 39 + 2 * i, z + 30, 1, 3, 0.004, steel, top + 0.02);
      }
    }
    if (type === 'chair') {
      const k = z === 812 ? z : z + d - 3;
      feet(x, z, w, d, h - 0.06);
      B(x, z, w, d, 0.078, linen + '#76867a', top - 0.072, 0.033);
      for (const dx of [2, w - 5]) B(x + dx, k, 3, 3, 0.39, nut, top - 0.025, 0.005);
      B(x - 0.15, k - 0.28, w + 0.3, 3.56, 0.15, wood, top + 0.24, 0.012);
    }
    if (type === 'shelf') {
      // Books face the aisle on the east, not the wall behind the viewer.
      B(x, z, 3, d, h, nut);
      for (const a of [z, z + d - 2]) B(x, a, w, 2, h, wood);
      for (let j = 0; j < 5; j++) {
        const y = 0.12 + (j * (h - 0.03)) / 4;
        B(x, z, w, d, 0.03, wood, y);
        if (j === 4) break;
        for (let i = 0; i < 12; i++) {
          const H = 0.19 + ((i * 3 + j) % 5) * 0.026,
            a = z + 3 + i * 4.56,
            k = palette[(i * 5 + j * 3) % 7];
          B(x + w - 21, a, 20, 4.31, H, k, y + 0.032, 0.007);
          for (const dy of [0.035, H - 0.03])
            B(x + w - 1, a + 0.25, 0.2, 3.75, 0.006, cream, y + 0.03 + dy);
          B(x + w - 1, a + 1.3, 0.2, 1.4, 0.067, cream, y + 0.12);
        }
      }
      pot(X, Z, top, 0.55);
    }
    if (type === 'sofa') {
      const fabric = 'linen:#8d9e92';
      feet(x, z, w, d, 0.16);
      B(x, z, w, d, 0.216, fabric, 0.245, 0.045);
      B(x, z + d - 13, w, 13, 0.626, fabric, 0.335, 0.064);
      for (const dx of [0, w - 13]) B(x + dx, z, 13, d, 0.446, fabric, 0.285, 0.063);
      for (let j = 0; j < 2; j++) {
        const xx = x + 13 + j * 58;
        B(xx, z, 57.5, d - 13, 0.156, fabric, 0.424, 0.067);
        B(xx, z + d - 26, 57.5, 16, 0.455, fabric, 0.55, 0.083).rotation.x = 0.15;
        const cushion = B(
          j ? x + w - 51 : x + 17,
          z + 20,
          34,
          14,
          0.364,
          linen + (j ? '#d49554' : '#ece1c5'),
          0.573,
          0.078,
        );
        cushion.rotation.set(0.24, j ? -0.38 : 0.31, j ? 0.16 : -0.11);
      }
      B(270, 959, 122, 100, 0.011, linen + '#bcafa0', 0.121);
      for (const a of [0, 1, 3, 4]) B(273, 963 + a * 2, 116, 0.69, 0.001, linen + cream, 0.133);
    }
    if (type === 'tv') {
      feet(x, z, w, d, 0.095);
      B(x, z, w, d, h - 0.095, nut, 0.215, 0.009);
      for (let i = 0; i < 2; i++) B(x - 1, z + 1 + (i * d) / 2, 2, d / 2 - 2, 0.318, 'oak', 0.243, 0.005);
      B(x + 5, z + 22, 14, 25, 0.022, ink, top, 0.009);
      B(X, z + 30, 3, 9, 0.13, ink, top);
      B(X - 2, z + 1, 4, d - 2, 0.46, '#191a19', top + 0.095, 0.009);
      B(X - 2.12, z + 2, 0.25, d - 4, 0.427, 'glass', top + 0.112);
      B(X - 2.4, Z, 0.3, 1, 0.004, 'light:#f28456', top + 0.102);
    }
    if (type === 'oshiire') {
      B(x, z, w, d - 3, h, nut);
      const a = w / 4;
      for (let j = 0; j < 4; j++) {
        const xx = x + j * a,
          b = z + d - 4 + (j % 2) * 1.5;
        B(xx, b, a, 2, h, 'walnut', 0.12);
        B(xx + 1.2, b + 1.6, a - 2.4, 0.6, h - 0.04, 'plaster:#fbf1da', 0.14);
        const X = xx + (j % 2 ? 5 : a - 5);
        cyl(X, b + 2.3, 1.06, 0.043, 0.015, 'brass').rotation.x = Math.PI / 2;
        cyl(X, b + 3, 1.06, 0.035, 0.006, ink).rotation.x = Math.PI / 2;
      }
      B(x, z + d - 4, w, 5, 0.137, 'walnut', 2.37);
      for (const a of [x + 3, x + w - 6]) B(a, z + d - 2, 3, 4, 2.35, 'walnut', 0.165);
    }
    if (type === 'aircon') {
      B(x, z, w, d, h, 'enamel', 0.02, 0.022);
      cyl(X, Z, 0.35, 0.22, 0.37, 'dark').rotation.x = Math.PI / 2;
      for (let i = 0; i < 15; i++) B(x + 3, z + d + 1, w - 6, 1, 0.009, 'enamel', 0.15 + i * 0.029);
      for (let i = 0; i < 11; i++) B(x + 6 + i * 3.3, z + d + 1, 0.7, 1, 0.41, 'enamel', 0.15);
      cyl(X, z + d + 2, 0.35, 0.064, 0.016, 'enamel').rotation.x = Math.PI / 2;
    }
    if (type === 'plant') pot(X, Z, 0.022, 1.38);
  }
  wetRoom({ B, ell, cyl, pipe, lamp, pot, bottle, place }, furniture);
}

// Join rounded rectangular profiles, from the outside edge down to the drain.
// Using a single continuous surface avoids seams between the rim and corners.
function bowl(place, x, z, y, profiles, material) {
  const vertices = [],
    uv = [],
    indices = [],
    steps = 80;
  for (let i = 0; i < profiles.length; i++) {
    const [w, d, level, n] = profiles[i];
    const power = (t) => Math.sign(t) * Math.pow(Math.abs(t), 2 / n);
    for (let j = 0; j < steps; j++) {
      const angle = (2 * Math.PI * j) / steps;
      const u = (w / 176) * power(Math.cos(angle)),
        v = (d / 176) * power(Math.sin(angle));
      vertices.push(u, level, v);
      uv.push(u, v);
      const k = i * steps + j,
        l = i * steps + ((j + 1) % steps);
      if (i) indices.push(k - steps, k, l, l, l - steps, k - steps);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const p = point(x, z);
  return place(g, p.x, y, p.z, material);
}

function wetRoom({ B, ell, cyl, pipe, lamp, pot, bottle, place }, furniture) {
  const nut = 'walnut',
    chrome = 'steel',
    black = 'glass',
    white = 'porcelain',
    blue = '#617f87';
  function cabinet(x, z, w, d, top, right) {
    B(x + 2, z + 2, w - 4, d - 4, 0.115, 'dark', 0.12);
    B(x, z, w, d, top - (right ? 0.265 : 0.4), 'walnut', 0.225);
    if (!right) {
      B(x + w - 4, z, 4, d, 0.144, 'walnut', top - 0.18);
      for (const edge of [z, z + d - 3]) B(x, edge, w, 3, 0.144, 'walnut', top - 0.18);
    }
    for (let j = 0; j < Math.round(d / 60); j++) {
      const l = d / Math.round(d / 60);
      for (let k = 0; k < 3; k++) {
        const y = 0.228 + ((top - 0.275) * k) / 3;
        B(
          right ? x + w - 1 : x - 1,
          z + j * l + 0.3,
          2,
          l - 0.6,
          (top - 0.275) / 3 - 0.005,
          'oak',
          y,
          0.003,
        );
        B(
          right ? x + w + 1 : x - 2,
          z + j * l + 5,
          1,
          l - 10,
          0.017,
          chrome,
          y + (top - 0.275) / 3 - 0.045,
        );
      }
    }
  }
  function sink(x, z, w, d, y, a, b, len, key) {
    const c = x + w / 2,
      t = z + b + len / 2;
    if (key === chrome) {
      B(x, z, w, b + 0.08, 0.047, white, y - 0.047, 0.002);
      B(x, z + b + len - 0.08, w, d - b - len + 0.08, 0.047, white, y - 0.047, 0.002);
      for (const u of [x, x + w - a]) B(u, z + b, a, len, 0.047, white, y - 0.047, 0.002);
      const width = w - 2 * a;
      bowl(
        place,
        c,
        t,
        y,
        [
          [width + 2, len + 2, -0.003, 50],
          [width + 2, len + 2, 0.002, 50],
          [width - 0.5, len - 0.5, 0.005, 14],
          [width - 2, len - 2, 0, 10],
          [width - 3, len - 3, -0.01, 9],
          [width - 4, len - 4, -0.104, 8],
          [width - 5, len - 5, -0.12, 8],
          [width - 8, len - 8, -0.13, 7],
          [width - 13, len - 13, -0.133, 6],
          [9, 9, -0.138, 2],
          [6, 6, -0.14, 2],
        ],
        key,
      );
    } else {
      bowl(
        place,
        c,
        t,
        y,
        [
          [w - 2, d - 2, -0.195, 14],
          [w, d, -0.184, 16],
          [w, d, -0.017, 16],
          [w - 0.4, d - 0.4, -0.005, 16],
          [w - 1, d - 1, 0, 16],
          [w - 2, d - 2, 0.002, 16],
          [w - 9, d - 9, 0.003, 9],
          [w - 16, d - 13, 0, 4],
          [w - 18, d - 15, -0.008, 3.6],
          [w - 19, d - 16, -0.022, 3.6],
          [w - 22, d - 18, -0.07, 3.3],
          [w - 26, d - 22, -0.104, 3.1],
          [w - 33, d - 28, -0.125, 2.8],
          [17, 19, -0.135, 2.2],
          [6, 6, -0.14, 2],
        ],
        white,
      );
    }
    cyl(c, t, y - 0.135, 0.048, 0.009, chrome);
    cyl(c, t, y - 0.13, 0.034, 0.005, 'dark');
    for (let i = -2; i <= 2; i++) B(c - 2, t + i * 0.9, 4, 0.32, 0.002, chrome, y - 0.127);
    pipe(
      [
        [x + w - 6, t, y],
        [x + w - 6, t, y + 0.21],
        [x + w - 12, t, y + 0.31],
        [c + 5, t, y + 0.31],
        [c, t, y + 0.239],
      ],
      0.016,
      chrome,
    );
    cyl(x + w - 6, t, y + 0.061, 0.028, 0.12, chrome);
    cyl(c, t, y + 0.237, 0.021, 0.025, chrome);
    cyl(c, t, y + 0.224, 0.014, 0.004, black);
    cyl(x + w - 6, t, y + 0.006, 0.038, 0.012, chrome);
    B(x + w - 15, t + 1, 10, 1.5, 0.014, chrome, y + 0.117);
  }
  for (const [type, , x, z, w, d, h] of furniture) {
    const top = 0.12 + h,
      X = x + w / 2,
      Z = z + d / 2;
    if (type === 'toilet') {
      B(x, z, w, 16, 0.77, white, 0.12, 0.07);
      B(x, z, w, 16, 0.049, white, 0.881, 0.024);
      bowl(
        place,
        X,
        Z + 6,
        0,
        [
          [30, 40, 0.12, 2.5],
          [31, 41, 0.138, 2.5],
          [31, 42, 0.22, 2.45],
          [34, 46, 0.289, 2.4],
          [41, 53, 0.383, 2.24],
          [42, 54, 0.42, 2.2],
          [42, 54, 0.478, 2.2],
          [41, 53, 0.5, 2.2],
          [35, 48, 0.503, 2],
          [32, 45, 0.492, 2],
          [29, 40, 0.412, 2],
          [24, 32, 0.366, 2],
          [18, 24, 0.332, 2],
          [10, 13, 0.3, 2],
        ],
        white,
      );
      ell(X, Z + 6, 0.34, 22, 0.025, 28, 'enamel:#afd3d9');
      bowl(
        place,
        X,
        Z + 6,
        0.5,
        [
          [38, 50, 0.006, 2.25],
          [41, 53, 0.016, 2.25],
          [41, 53, 0.039, 2.25],
          [39, 51, 0.051, 2.25],
          [33, 46, 0.054, 2.1],
          [28, 40, 0.044, 2],
          [27, 39, 0.033, 2],
          [27, 39, 0.012, 2],
          [30, 42, 0.006, 2],
        ],
        'enamel',
      );
      for (const u of [-10, 10]) cyl(X + u, z + 17, 0.528, 0.022, 0.08, chrome).rotation.z = Math.PI / 2;
      B(x + 4, z + 15, w - 8, 4, 0.48, white, 0.55, 0.021).rotation.x = -0.14;
      ell(X, z + 18, 0.822, w - 8, 0.489, 4, white).rotation.x = -0.14;
      B(240, 486, 1, 136, 2.43, 'plaster:#d2dbce', 0.12);
      for (const a of [505, 530]) B(241, a, 6, 2, 0.021, chrome, 1.19);
      B(246, 505, 1, 27, 0.024, chrome, 1.19);
      B(246, 507, 1.5, 20, 0.382, 'linen:#8aabac', 0.832, 0.007);
      B(x + 4, z + 5, w - 8, 9, 0.008, '#cbceca', 0.93, 0.003);
      pipe(
        [
          [X, 498, 0.91],
          [X, 498, 1.035],
          [X, 504, 1.04],
          [X, 505, 1.012],
        ],
        0.012,
        chrome,
      );
      B(335, 539, 1, 21, 0.131, 'enamel', 1.01);
      for (let j = 0; j < 4; j++) B(334, 541 + j * 4, 1, 3, 0.024, j === 0 ? blue : '#c0bbb4', 1.037);
      B(324, 538, 12, 14, 0.015, chrome, 0.797);
      cyl(330, 545, 0.734, 0.061, 0.13, white).rotation.x = Math.PI / 2;
      B(324, 540, 0.6, 11, 0.111, white, 0.644);
      B(240, 485, 96, 22, 0.287, 'ash', 1.75);
      pot(308, 496, 1.445, 0.38);
      B(240, 485, 96, 22, 0.033, 'oak', 1.412);
    }
    if (type === 'basin') {
      B(x, z, w, d, 0.52, 'enamel', 0.21, 0.01);
      for (const dz of [0, d / 2]) B(x - 1, z + dz, 1.5, d / 2 - 0.6, 0.463, white, 0.23, 0.005);
      sink(x, z, w, d, top, 10, 9, 47, white);
      B(x + w - 1, z - 3, 12, d + 6, 0.894, white, 1.06, 0.013);
      for (const k of [0, 1, 2]) B(x + w - 2, z - 2 + k * 23, 1.2, 22.5, 0.837, 'glass:#bad1d5', 1.092);
      B(x + w - 8, z - 2, 10, d + 3, 0.054, 'light', 1.918);
      lamp(x + w - 9, Z, 1.888, 0.13, 0.54);
      bottle(x + 33, z + 4, top, 0.18, blue);
      for (const a of [0, 1]) {
        B(x + w - 9, z + 1 + 49 * a, 10, 16, 0.024, white, 1.11, 0.005);
        bottle(x + w - 6, z + 6 + 49 * a, 1.134, 0.185, a ? '#84a299' : '#c39771');
      }
    }
    if (type === 'washer') {
      B(x - 3, z - 2, w + 6, d + 5, 0.085, white, 0.12, 0.02);
      B(x, z, w, d, h - 0.065, 'enamel', 0.193, 0.047);
      B(x, z, w, d, 0.072, '#e9edeb', top - 0.04, 0.032);
      B(x + 10, z + 3, w - 16, d - 6, 0.041, 'dark', top + 0.02, 0.02);
      B(x + 12, z + 5, w - 20, d - 10, 0.024, black, top + 0.046, 0.011);
      B(x + 12, z + 17, 3, 21, 0.018, chrome, top + 0.064, 0.008);
      B(x + 1, z + 3, 8, d - 6, 0.023, chrome, top + 0.024, 0.01);
      for (let i = 0; i < 7; i++)
        B(x + 2, z + 5 + i * 6, 5, 4, 0.005, i === 6 ? blue : i === 2 ? black : white, top + 0.047, 0.002);
      pipe(
        [
          [x + w - 6, Z, top],
          [x + w - 5, Z, 1.33],
          [692, Z, 1.414],
          [697, Z, 1.414],
        ],
        0.017,
        white,
      );
      cyl(695, Z, 1.414, 0.047, 0.02, chrome).rotation.z = Math.PI / 2;
      cyl(691, Z, 1.414, 0.025, 0.103, chrome).rotation.z = Math.PI / 2;
      cyl(689, Z, 1.439, 0.016, 0.067, chrome);
      cyl(689, Z, 1.48, 0.031, 0.027, chrome);
      cyl(689, Z, 1.494, 0.013, 0.004, blue);
      B(669, 715, 27, 64, 0.037, 'ash', 1.655);
      bottle(679, 727, 1.692, 0.235, '#e3d6bc');
      for (let i = 0; i < 3; i++)
        B(672, 741, 23, 32, 0.056, 'linen:' + (i === 1 ? blue : '#f6f0e3'), 1.693 + i * 0.056, 0.026);
    }
    if (type === 'tub') {
      B(464, 484, 232, 1.4, 2.44, 'walnut:#af8267');
      B(694, 484, 2, 132, 2.44, 'tile');
      B(x, z, w, d, 0.15, white, 0.12, 0.045);
      for (const u of [x, x + w - 8]) B(u, z, 8, d, h, white, 0.12, 0.032);
      for (const v of [z, z + d - 9]) B(x + 6, v, w - 12, 9, h, white, 0.12, 0.034);

      pipe(
        [
          [691, Z - 22, 0.93],
          [687, Z - 19, 0.93],
          [687, Z + 19, 0.93],
          [691, Z + 22, 0.93],
        ],
        0.017,
        chrome,
      );
      for (const b of [-22, 22]) cyl(692, Z + b, 0.93, 0.036, 0.076, chrome).rotation.z = Math.PI / 2;
      B(x + 7, z + 8, w - 14, d - 16, 0.019, 'water:#98c9cb', top - 0.108, 0.009);
      for (let j = 0; j < 3; j++) {
        B(x + 10, z + 5, 42, 15, 0.048, 'linen:' + (j === 1 ? blue : '#fff7ea'), top + j * 0.048, 0.02);
      }
      B(509, 485, 47, 2, 0.98, 'glass:#afced3', 0.763);
      cyl(489, 491, 1.418, 0.014, 1.115, chrome);
      for (const a of [1, 1.918]) B(487, 485, 4, 8, 0.045, chrome, a);
      pipe(
        [
          [481, 497, 0.806],
          [476, 507, 0.477],
          [501, 517, 0.307],
          [505, 505, 0.822],
          [489, 498, 1.55],
        ],
        0.012,
        chrome,
      );
      pipe(
        [
          [489, 496, 1.43],
          [489, 501, 1.67],
          [489, 511, 1.739],
        ],
        0.021,
        chrome,
      );
      for (const i of [0, 1])
        cyl(
          489,
          512 + i,
          1.746 - i * 0.016,
          i ? 0.067 : 0.074,
          i ? 0.009 : 0.036,
          i ? '#535d5f' : chrome,
        ).rotation.x = -0.7;
      for (let i = 0; i < 38; i++) {
        const r = 0.009 * Math.sqrt(i),
          u = r * Math.cos(i * 2.4),
          v = r * Math.sin(i * 2.4);
        cyl(489 + u * 88, 514.1 + v * 67.3, 1.719 + v * 0.644, 0.0026, 0.006, '#bbc8c8').rotation.x = -0.7;
      }
      cyl(488, 496, 0.818, 0.038, 0.306, chrome).rotation.z = Math.PI / 2;
      for (const a of [478, 498]) cyl(a, 496, 0.818, 0.04, 0.065, white).rotation.z = Math.PI / 2;
      B(509, 485, 47, 13, 0.041, '#535452', 0.674, 0.011);
      for (let j = 0; j < 3; j++)
        bottle(518 + j * 13, 491, 0.715, 0.21 + j * 0.02, [white, blue, '#b4814d'][j]);
    }
    if (type === 'fridge') {
      B(x, z, w - 4, d, h, 'enamel:#dbdcd9', 0.12, 0.032);
      let b = 0.14;
      for (const [i, l] of [0.326, 0.282, 0.271, 0.882].entries()) {
        const count = i === 3 ? 2 : 1;
        for (let j = 0; j < count; j++) {
          const a = z + (j * d) / count;
          B(x + w - 6, a, 6, d / count - 0.35, l, 'enamel:#eceae3', b, 0.017);
          B(x + w - 0.5, a + 1, 0.6, d / count - 2, 0.021, chrome, b + (i === 3 ? 0.028 : l - 0.032));
          B(x + w - 1, a + 2, 1, d / count - 4, 0.018, 'dark', b + (i === 3 ? 0.006 : l - 0.012));
        }
        b += l + 0.006;
      }
      B(x + w, z + 5, 1, 7, 0.191, black, 1.29);
      for (let i = 0; i < 3; i++) B(x + w + 1, z + 6, 0.25, 5, 0.006, 'light:#b4eaff', 1.32 + i * 0.044);
      for (let k = 0; k < 2; k++) {
        B(
          x + w + 0.1,
          z + 38 + k * 10,
          0.2,
          12,
          0.156,
          k ? '#f7e8c1' : '#eccf82',
          1.441 + k * 0.046,
        ).rotation.x = k ? 0.11 : -0.11;
        cyl(
          x + w + 0.5,
          z + 44 + k * 10,
          1.586 + k * 0.046,
          0.016,
          0.012,
          k ? blue : '#ae6045',
        ).rotation.z = Math.PI / 2;
      }
    }
    if (type === 'cook') {
      cabinet(x, z, w, d, top, true);
      B(x, z, w, d, 0.048, white, top - 0.048, 0.006);
      B(104, z, 9, d, 1.3, 'tile', 0.91);
      B(x + 3, z + 10, w - 7, 65, 0.02, black, top, 0.009);
      for (const [a, b, r] of [
        [17, 41, 0.095],
        [36, 24, 0.116],
        [36, 58, 0.116],
      ]) {
        cyl(x + a, z + b, top + 0.022, r, 0.005, '#8d918f');
        cyl(x + a, z + b, top + 0.025, r - 0.006, 0.004, '#202426');
        cyl(x + a, z + b, top + 0.028, r * 0.55, 0.003, '#404343');
        for (let i = 0; i < 4; i++)
          B(x + a - 0.45, z + b - r * 88, 1, r * 176, 0.003, 'dark', top + 0.03).rotation.y = i * 0.785;
      }

      cyl(x + 17, z + 42, top + 0.114, 0.112, 0.158, 'enamel:#a8462e', 0.097);
      cyl(x + 17, z + 42, top + 0.2, 0.12, 0.016, chrome);
      ell(x + 17, z + 42, top + 0.221, 20, 0.046, 20, 'enamel:#ac4934');
      cyl(x + 17, z + 42, top + 0.26, 0.031, 0.034, 'dark');
      for (const j of [-1, 1]) B(x + 14, z + 40 + j * 11, 6, 5, 0.031, 'dark', top + 0.159, 0.013);
      for (let j = 0; j < 7; j++) B(x + 50, z + 16 + j * 8, 1, 4, 0.004, chrome, top + 0.021);
      B(x - 5, z + 3, w + 6, 77, 0.116, chrome, 1.92, 0.013);
      B(x, z + 15, 31, 52, 0.54, chrome, 2.033);
      B(x + 4, z + 13, w - 14, 55, 0.015, 'dark', 1.91);
      B(x + 40, z + 24, 5, 33, 0.012, 'light', 1.904);
      lamp(x + 41, z + 36, 1.858, 0.131, 0.624);
    }
    if (type === 'sink') {
      cabinet(x, z, w, d, top, false);
      sink(x, z, w, d, top, 8, 72, 66, chrome);
      B(x + w - 1, z, 8, d, 0.182, 'oak', 0.903);
      B(x + w - 2, z, 10, d, 0.026, 'ash', 1.084, 0.007);
      B(x + 9, z + 14, 34, 43, 0.033, 'oak', top, 0.011);
      for (let i = 0; i < 3; i++) {
        const u = x + 18 + i * 8,
          v = z + 33 + Math.sin(i * 4) * 7;
        ell(u, v, top + 0.074, 8, 0.083, 8, i === 2 ? '#e5ba44' : '#bb4224');
        if (i !== 2)
          for (let j = 0; j < 5; j++)
            ell(
              u + Math.cos(j * 1.26),
              v + Math.sin(j * 1.26),
              top + 0.114,
              3,
              0.008,
              0.89,
              '#3b6128',
            ).rotation.y = -j * 1.26;
      }
      bottle(x + 46, z + 147, top, 0.195, blue);
      pot(x + 46, z + 8, top, 0.53);
      B(x, z, 53, 31, 0.48, 'ash', 1.853);
      B(x - 1, z, 2, 31, 0.025, chrome, 1.873);
    }
  }
}
