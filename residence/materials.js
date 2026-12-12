import * as T from './vendor/three.module.js';

// Tileable surfaces. UVs on the building are measured in metres.
export function surfaces() {
  const cache = new Map(),
    maps = new Map();
  function texture(kind) {
    if (maps.has(kind)) return maps.get(kind);
    const N = 512,
      c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    let state = 3369;
    const rand = () => (state = (1664525 * state + 1013904223) >>> 0) / 4294967296;
    const rect = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    const data = g.createImageData(N, N),
      buf = data.data;
    const wood = ['oak', 'floor', 'walnut', 'ash'].includes(kind);
    const base = Array.from({ length: 512 }, () => rand() - 0.5);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = (x + y * N) * 4,
          a = (y * Math.PI) / 256,
          b = (x * Math.PI) / 256;
        let value = 226 + (rand() - 0.5) * 18;
        if (wood) {
          const t =
            x + 3 * Math.cos(a + 2 * b) + 2 * Math.sin(2 * a + b) + 6 * Math.sin(b * 5 + a) * Math.sin(a);
          value +=
            20 * base[(Math.floor(t) + 512) % 512] +
            6 * Math.sin((t * Math.PI) / 4) +
            5 * Math.sin((t * Math.PI) / 16) +
            5 * Math.sin((t * Math.PI) / 64 + a);
          value -= 18 * Math.pow(Math.abs(Math.sin(b * 4 + Math.cos(a) * 0.8)), 24);
        } else if (kind === 'linen')
          value += ((x % 4 < 2 ? 1 : -1) + (y % 4 < 2 ? 1 : -1)) * 8 + (rand() - 0.5) * 26;
        else if (kind === 'tatami')
          value += 16 * Math.sin(a * 36) + 17 * Math.sin(b * 128) + 44 * base[y] + 6 * Math.sin(16 * b);
        else if (kind === 'water')
          value += 4 * Math.sin(6 * a + 3 * Math.sin(b * 3)) + 3 * Math.sin(4 * b + 3 * Math.cos(a * 7));
        else if (kind === 'stone')
          value +=
            7 * Math.cos(6 * a + 3 * Math.sin(4 * b)) +
            5 * Math.cos(15 * b + Math.cos(a)) +
            40 * base[Math.floor(rand() * 512)];
        else value += 20 * base[(x + Math.floor(y / 5)) % 512];
        buf[i] = buf[i + 1] = buf[i + 2] = value;
        buf[i + 3] = 255;
      }
    g.putImageData(data, 0, 0);
    if (kind === 'floor') {
      for (let j = 0; j < 8; j++) {
        let x = j * 64,
          y = [45, 244, 88, 350, 145, 426, 298, 157][j];
        rect(x, 0, 64, N, 'rgba(93,47,12,' + rand() * 0.13 + ')');
        rect(x, 0, 1, 512, '#92796a');
        rect(x + 1, 0, 0.8, 512, '#fff1e1');
        rect(x, y, 64, 0.85, '#816957');
        rect(x, y + 1, 64, 0.6, '#fff8db');
      }
    }
    if (kind === 'tile' || kind === 'brick') {
      const step = kind === 'brick' ? 48 : 128;
      const h = step === 48 ? 32 : 128;
      for (let j = 0; j < 512 / h; j++)
        for (let i = -1; i < 4; i++) {
          const x = i * 128 + (j % 2 && kind === 'brick' ? 64 : 0),
            y = j * h;
          rect(x, y, 128, h, 'rgba(76,58,38,' + rand() * 0.14 + ')');
          rect(x, y, 128, 3, '#988e83');
          rect(x, y, 3, h, '#a39b92');
          rect(x + 3, y + 3, 125, 1, '#fff');
          rect(x + 3, y + 3, 1, h - 3, '#fff');
        }
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    const scale =
      {
        floor: 1.34,
        oak: 0.7,
        ash: 0.9,
        walnut: 0.74,
        linen: 0.42,
        stone: 0.64,
        tile: 1,
        brick: 0.86,
        tatami: 0.76,
      }[kind] || 0.6;
    t.repeat.set(1 / scale, kind === 'floor' ? 0.54 : 1 / scale);
    maps.set(kind, t);
    return t;
  }
  const types = {
    oak: ['#e1b27f', 0.48],
    walnut: ['#a46b47', 0.48],
    ash: ['#f2d5ad', 0.61],
    floor: ['#ebbf8e', 0.46],
    plaster: ['#fffdf9', 0.91],
    stone: ['#d6cdbc', 0.65],
    tile: ['#fffdf8', 0.41],
    brick: ['#b49c86', 0.68],
    water: ['#a2cacd', 0.16, 0.18],
    steel: ['#c4cbcf', 0.26, 0.82],
    brass: ['#d5a765', 0.29, 0.76],
    enamel: ['#fafafa', 0.23],
    glass: ['#253239', 0.13, 0.44],
    dark: ['#333331', 0.4, 0.46],
    porcelain: ['#fffdf6', 0.21],
    tatami: ['#dad39f', 0.91],
  };
  function material(key) {
    if (cache.has(key)) return cache.get(key);
    const [kind, tint] = key.split(':'),
      [tone, roughness = 0.68, metalness = 0] = types[kind] || [kind];
    const mat =
      kind === 'light'
        ? new T.MeshBasicMaterial({ color: tint || '#fff8e4', toneMapped: false })
        : new T.MeshStandardMaterial({ color: tint || tone, roughness, metalness });
    if (
      typeof document !== 'undefined' &&
      [
        'linen',
        'oak',
        'ash',
        'walnut',
        'floor',
        'stone',
        'tile',
        'brick',
        'plaster',
        'tatami',
        'water',
      ].includes(kind)
    ) {
      mat.map = texture(kind);
      if (!['floor', 'plaster'].includes(kind)) {
        mat.bumpMap = mat.map;
        mat.bumpScale = kind === 'brick' ? 0.012 : kind === 'water' ? 0.024 : 0.003;
      }
    }
    cache.set(key, mat);
    return mat;
  }
  return material;
}

// A studio-like surrounding for brushed steel, glazed ceramics and glossy screens.
export function reflections(scene, renderer) {
  const w = 256,
    h = 128,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const f = y / h,
        side = x % 64;
      let l = 0.12 + 0.54 * f;
      if (side > 13 && side < 29 && f > 0.32 && f < 0.69) l = 4.5;
      if (side > 30 && side < 44) l = 0.06;
      if (f > 0.73 && f < 0.79) l = 2;
      data.set([l, l * 0.98, l * 0.95, 1], 4 * (x + y * w));
    }
  const env = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  env.mapping = T.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  const gen = new T.PMREMGenerator(renderer);
  scene.environment = gen.fromEquirectangular(env).texture;
  scene.environmentIntensity = 0.46;
  gen.dispose();
  env.dispose();
}
