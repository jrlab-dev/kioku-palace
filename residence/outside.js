import * as T from './vendor/three.module.js';
export function neighborhood() {
  const group = new T.Group(),
    dummy = new T.Object3D(),
    items = [],
    leaves = [];
  let seed = 187;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  function add(x, y, z, w, h, d, color) {
    items.push([x, y, z, w, h, d, color]);
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(64, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float h;void main(){
  gl_FragColor=vec4(mix(vec3(.94,.968,1.),vec3(.28,.59,.9),smoothstep(-.1,.64,h)),1.);
  #include <colorspace_fragment>
  }`,
    }),
  );
  group.add(sky);
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      const x = 3 + i * 9,
        z = side > 0 ? 27 + random() * 11 : -14 - random() * 9,
        floors = 2 + Math.floor(random() * 4);
      const color = ['#e6daca', '#d2cfc6', '#b2a99b', '#d2c1b4'][Math.floor(random() * 4)];
      add(x, floors * 1.45 - 4, z, 8.5, floors * 2.9, 6, color);
      add(x, floors * 2.9 - 4, z, 8.7, 0.21, 6.4, '#919599');
      add(x + 1, floors * 2.9 - 3.2, z, 2.35, 1.6, 2, color);
      for (let j = 0; j < floors; j++) {
        const y = j * 2.9 - 3.85;
        add(x, y, z - side * 3.45, 8.7, 0.14, 1.3, '#f1e8de');
        add(x, y + 0.55, z - side * 4, 8.7, 0.88, 0.12, '#b8b6ad');
        add(x, y + 1.15, z - side * 4, 8.7, 0.052, 0.12, '#7b8288');
        for (let k = -1; k <= 1; k++) {
          add(
            x + 2.75 * k,
            y + 1.33,
            z - side * 3.03,
            1.95,
            1.82,
            0.07,
            random() > 0.43 ? '#708591' : '#a0b2b8',
          );
          add(x + 2.75 * k, y + 1.33, z - side * 3.08, 0.06, 1.82, 0.07, '#cccacf');
          add(x + 2.75 * k + 1.28, y + 1.33, z - side * 3.55, 0.1, 2.9, 1.06, color);
        }
      }
    }
    for (let i = -6; i <= 6; i++) {
      const x = 3 + i * 3.4,
        z = side > 0 ? 17 + random() * 5 : -5 - random() * 4,
        y = random() * 4 - 1;
      add(x, (y - 4) * 0.5, z, 0.18, y + 4, 0.18, '#735f4e');
      for (let k = 0; k < 150; k++) {
        const a = random() * 6.28,
          r = 2 * Math.sqrt(random()),
          v = random() * 2 - 1;
        const scale = 0.65 + random() * 0.79;
        leaves.push([
          x + r * Math.cos(a) * Math.sqrt(1 - v * v),
          y + v * 2.16,
          z + r * Math.sin(a) * Math.sqrt(1 - v * v),
          scale,
          scale,
          scale,
          new T.Color().setHSL(
            0.2 + random() * 0.068,
            0.18 + random() * 0.19,
            0.11 + random() * 0.14 + 0.07 * v,
          ),
        ]);
      }
    }
  }
  add(0, -4.2, 4, 80, 0.1, 75, '#8b986d');
  for (const z of [23, -9]) {
    add(0, -4.13, z, 80, 0.06, 4, '#757a7c');
    for (let x = -25; x <= 25; x += 3) add(x, -4.089, z, 1.4, 0.02, 0.08, '#e2dfcf');
    for (const s of [-1, 1]) add(0, -4.06, z + 2.6 * s, 80, 0.16, 1.25, '#b7b1a6');
  }
  for (const [arr, g] of [
    [items, new T.BoxGeometry()],
    [leaves, new T.PlaneGeometry(1, 1)],
  ]) {
    let material = new T.MeshLambertMaterial();
    if (arr === leaves) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d');
      for (let i = 0; i < 690; i++) {
        const a = random() * 6.28,
          r = 55 * Math.sqrt(random()),
          u = 64 + Math.cos(a) * r,
          v = 64 + Math.sin(a) * r;
        ctx.beginPath();
        ctx.ellipse(u, v, 2 + random() * 5, 1 + random() * 2, random() * 6, 0, 7);
        const f = Math.floor(140 + random() * 115);
        ctx.fillStyle = 'rgb(' + [f, f, f].join(',') + ')';
        ctx.fill();
      }
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.42 });
    }
    const o = new T.InstancedMesh(g, material, arr.length);
    arr.forEach(([x, y, z, w, h, d, col], i) => {
      if (arr === leaves) dummy.rotation.set(random() - 0.5, random() * 3.14, random() * 3.14);
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      o.setMatrixAt(i, dummy.matrix);
      o.setColorAt(i, new T.Color(col));
    });
    group.add(o);
  }
  return group;
}
