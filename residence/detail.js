import * as T from './vendor/three.module.js';
import { point } from './layout.js';

// A cropped, off-axis view from behind the mirror. The near plane is the glass,
// so the wall behind the glass cannot occlude the reflection.
export function fixtures(scene, renderer) {
  const mirrors = [],
    target = new T.WebGLRenderTarget(512, 512),
    virtual = new T.PerspectiveCamera();
  target.texture.offset.x = 1;
  target.texture.repeat.x = -1;
  function mirror(x, z, y, width, height, angle, tint) {
    const p = point(x, z),
      o = new T.Mesh(
        new T.PlaneGeometry(width / 88, height),
        new T.MeshBasicMaterial({ map: target.texture, color: tint }),
      );
    o.position.set(p.x, y, p.z);
    o.rotation.y = angle;
    scene.add(o);
    o.visible = false;
    const normal = new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
    mirrors.push({ o, normal, right: new T.Vector3(-normal.z, 0, normal.x), width: width / 88, height });
  }
  mirror(681.9, 671.5, 1.51, 68, 0.833, -Math.PI / 2, '#e3eeee');
  mirror(532.5, 487.2, 1.25, 46, 0.966, 0, '#d7dfdc');
  mirror(426.22, 1012.5, 1.026, 64, 0.422, -Math.PI / 2, '#313a42');
  function paint(z, y, w, h, seed) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d'),
      p = point(104 + w * 0.075 + 0.24, z + w / 2);
    let n = seed;
    const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = seed === 2 ? '#ecd3ab' : '#e8e6d8';
    ctx.fillRect(0, 0, 512, 512);
    ctx.beginPath();
    ctx.arc(120 + seed * 65, 128, 56, 0, 7);
    ctx.fillStyle = '#c56542';
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = ['#bfbeb1', '#a4b2a7', '#7d9890', '#597b78', '#355655', '#1e4041'][i];
      ctx.beginPath();
      ctx.moveTo(0, 512);
      let r = 0;
      for (let x = 0; x <= 512; x++) {
        r = r * 0.97 + rand() * 4 - 2;
        ctx.lineTo(
          x,
          230 + 44 * i + 55 * Math.sin(x * 0.01 + i * 3 + seed) + 16 * Math.sin(x * 0.039 + i) + r,
        );
      }
      ctx.lineTo(512, 512);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 15000; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#ffffff14' : '#00000011';
      ctx.fillRect(rand() * 512, rand() * 512, 1, 2);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const o = new T.Mesh(
      new T.PlaneGeometry((w - 10) / 88, h - 0.12),
      new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
    );
    o.rotation.y = Math.PI / 2;
    o.position.set(p.x, y + h / 2, p.z);
    scene.add(o);
  }
  paint(838, 1.16, 75, 0.85, 1);
  paint(305, 1.16, 47, 0.59, 2);
  paint(368, 1.16, 47, 0.59, 3);
  const delta = new T.Vector3(),
    projection = new T.Matrix4(),
    frustum = new T.Frustum();
  return (camera) => {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const { o } of mirrors) o.visible = false;
    for (const { o, normal, right, width, height } of mirrors) {
      o.updateMatrixWorld();
      delta.subVectors(camera.position, o.position);
      const d = normal.dot(delta);
      if (d < 0.04 || delta.length() > 2.45 || !frustum.intersectsObject(o)) continue;
      virtual.position.copy(camera.position).addScaledVector(normal, -2 * d);
      virtual.lookAt(virtual.position.clone().add(normal));
      const left = -delta.dot(right) - width / 2,
        top = -delta.y + height / 2;
      virtual.projectionMatrix.makePerspective(left, left + width, top, top - height, d + 0.003, 35);
      virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
      renderer.setRenderTarget(target);
      renderer.render(scene, virtual);
      renderer.setRenderTarget(null);
      o.visible = true;
      break;
    }
  };
}
