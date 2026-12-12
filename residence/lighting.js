import * as T from './vendor/three.module.js';

// The same ordered geometry is used by the offline light sampler and the renderer.
export async function lightData() {
  const response = await fetch(new URL('./daylight.bin?v=dec12e', import.meta.url));
  if (!response.ok) throw Error('Lighting ' + response.status);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
export function assemble(groups, colors) {
  let cursor = 0;
  for (const group of groups) {
    const batches = new Map();
    group.updateMatrixWorld(true);
    for (const o of group.children) {
      const g = o.geometry.applyMatrix4(o.matrixWorld),
        n = g.attributes.position.count;
      const rgb = new Float32Array(3 * n);
      for (let i = 0; i < 3 * n; i++) rgb[i] = colors ? Math.pow(colors[cursor + i] / 110, 2) : 0.67;
      cursor += rgb.length;
      g.setAttribute('color', new T.BufferAttribute(rgb, 3));
      const mat = o.material;
      if (!mat.isMeshBasicMaterial) mat.vertexColors = true;
      const key = mat.id + '_' + Math.floor(o.position.z / 3) + '_' + Math.floor(o.position.x / 3.42);
      if (!batches.has(key)) batches.set(key, { mat, list: [], verts: 0, indices: 0 });
      const b = batches.get(key);
      b.list.push(g);
      b.verts += n;
      b.indices += g.index.count;
    }
    group.clear();
    for (const { mat, list, verts, indices } of batches.values()) {
      const g = new T.BufferGeometry(),
        idx = new (verts > 65535 ? Uint32Array : Uint16Array)(indices);
      for (const k of ['position', 'normal', 'color', 'uv']) {
        const size = k === 'uv' ? 2 : 3,
          values = new Float32Array(size * verts);
        let offset = 0;
        for (const a of list) {
          const buffer = a.attributes[k].array;
          values.set(buffer, offset);
          offset += buffer.length;
        }
        g.setAttribute(k, new T.BufferAttribute(values, size));
      }
      let p = 0,
        v = 0;
      for (const a of list) {
        for (const i of a.index.array) idx[p++] = v + i;
        v += a.attributes.position.count;
      }
      g.setIndex(new T.BufferAttribute(idx, 1));
      group.add(new T.Mesh(g, mat));
    }
  }
  if (colors && cursor !== colors.length) throw Error('照明と住戸の版が異なります');
}
