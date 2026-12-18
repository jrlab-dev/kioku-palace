import { crossedDoors } from './door-route.js';
import { fixtures } from './detail.js?v=daylight-5';
import * as T from './vendor/three.module.js';
import { doors, places, point, outside, navigationOptions } from './layout.js';
import { findPath } from './navigation.js';
import { build } from './structure.js?v=daylight-5';
import { surfaces, reflections } from './materials.js?v=daylight-5';
import { assemble, lightData } from './lighting.js?v=daylight-5';
import { neighborhood } from './outside.js?v=daylight-5';

export function createScene(container, { onBusy, onError }) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  container.prepend(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color('#ccdfe8');
  const camera = new T.PerspectiveCamera(69, 1, 0.026, 95);
  camera.rotation.order = 'YXZ';
  const markers = new T.Group(),
    doorObjects = new Map(),
    nav = navigationOptions(),
    scenery = neighborhood();
  const dynamic = new T.Group(),
    m = surfaces();
  let destination = new T.Vector3(),
    look = new T.Vector3(),
    yaw = 0,
    pitch = 0,
    drag = null,
    path = [],
    callback = null,
    paused = false,
    reduced = false,
    last = 0,
    stage = 'outside',
    frontOpen = false,
    number = 201,
    wait = 0,
    overviewState = null;
  let dirty = true,
    active = -1;
  document.addEventListener('visibilitychange', () => {
    dirty = true;
  });
  const data = lightData().catch((e) => {
    console.warn(e);
    return null;
  });
  const house = build(),
    ceilings = house.ceilings;
  scene.add(
    new T.AmbientLight('#ffffff', Math.PI * 0.76),
    new T.HemisphereLight('#fffbef', '#65768a', 0.25),
  );
  reflections(scene, renderer);
  const reflect = fixtures(scene, renderer);
  scene.add(markers, scenery, dynamic);
  let loaded = false;
  const lighting = data.then((colors) => {
    assemble([house.world, ceilings], colors);
    scene.add(house.world, ceilings);
    loaded = true;
    dirty = true;
  });
  function box(x, y, z, w, h, d, key, parent = dynamic) {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m(key));
    if (key.startsWith('oak') || key.startsWith('walnut')) {
      const uv = o.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
    }
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function cylinder(x, y, z, r, h, key, parent) {
    const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 24), m(key));
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function sprite(text, color = '#344c42', background = '#fffaee', height = 0.22) {
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d');
    ctx.font = '600 58px system-ui';
    c.width = Math.min(1024, Math.max(180, Math.ceil(ctx.measureText(text).width) + 60));
    c.height = 128;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(0, 0, c.width, 128, 18);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = '600 58px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, 66, c.width - 35);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const o = new T.Sprite(new T.SpriteMaterial({ map: tex }));
    o.scale.set((height * c.width) / 128, height, 1);
    return o;
  }
  function numberPlate(parent, n) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 186;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#363739';
    ctx.fillRect(0, 0, 512, 186);
    ctx.fillStyle = '#fff2cf';
    ctx.font = '500 116px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.fillText(n, 256, 131);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const o = new T.Mesh(new T.PlaneGeometry(0.247, 0.09), new T.MeshBasicMaterial({ map }));
    o.position.set(45 / 88, 1.664, -0.052);
    o.rotation.y = Math.PI;
    parent.add(o);
  }
  function makeDoor(d) {
    const p = point(d.x, d.z),
      pivot = new T.Group();
    pivot.position.set(p.x, d.front ? 0 : 0.12, p.z);
    dynamic.add(pivot);
    const along = d.axis === 'x',
      w = d.w / 88,
      leaf = new T.Group();
    pivot.add(leaf);
    if (!along) leaf.rotation.y = (-d.sign * Math.PI) / 2;
    const panel = (x, y, z, width, height, depth, key) => box(x, y, z, width, height, depth, key, leaf);
    const ring = (x, y, z, r, h, key) => {
      const o = cylinder(x, y, z, r, h, key, leaf);
      o.rotation.x = Math.PI / 2;
      return o;
    };
    const col = d.front ? 'walnut:#756456' : d.id === 'bath' ? 'enamel' : 'oak:#d9b894';
    if (d.glass) {
      for (const y of [0.06, 0.98, 1.97]) panel(w / 2, y, 0, w, 0.04, 0.055, 'dark');
      for (const x of [0.022, w - 0.022]) panel(x, 1, 0, 0.044, 2, 0.054, 'dark');
      const glass = panel(w / 2, 1, 0, w - 0.05, 1.91, 0.007, 'glass');
      glass.material = new T.MeshStandardMaterial({
        transparent: true,
        opacity: 0.115,
        roughness: 0.09,
        color: '#bbd6de',
        depthWrite: false,
      });
      leaf.position.z = -0.077;
    } else if (d.front) {
      panel(w / 2, 1.058, 0, w - 0.025, 2.102, 0.052, col);
      for (const x of [0.031, w - 0.031, 0.217])
        panel(x, 1.06, -0.031, 0.012, 2.07, 0.009, 'steel:#b7ab93');
      for (const y of [0.065, 0.46, 1.29, 1.91, 2.074])
        panel(w / 2, y, -0.028, w - 0.065, 0.006, 0.005, 'dark');
      panel(w / 2, 1.664, -0.037, 0.263, 0.108, 0.026, 'brass');
      ring(w / 2, 1.443, -0.036, 0.026, 0.022, 'brass');
      ring(w / 2, 1.443, -0.048, 0.016, 0.005, 'glass');
      panel(w - 0.127, 1.01, -0.038, 0.075, 0.595, 0.023, 'dark');
      for (const y of [0.77, 1.246]) {
        ring(w - 0.127, y, -0.057, 0.031, 0.022, 'steel');
        ring(w - 0.127, y, -0.069, 0.019, 0.005, 'brass');
        panel(w - 0.127, y, -0.073, 0.004, 0.017, 0.004, 'dark');
      }
      for (const y of [0.86, 1.156]) panel(w - 0.127, y, -0.078, 0.028, 0.029, 0.078, 'steel');
      cylinder(w - 0.127, 1.009, -0.124, 0.022, 0.362, 'steel', leaf);
      panel(w - 0.127, 1, 0.063, 0.105, 0.036, 0.092, 'steel');
      panel(0.24, 2.023, 0.071, 0.32, 0.08, 0.09, 'steel');
      for (const y of [0.25, 1, 1.85]) cylinder(0.024, y, -0.032, 0.015, 0.142, 'steel', leaf);
    } else if (d.id === 'living' || d.id === 'bath') {
      const pane = d.id === 'living' ? 0.25 : w - 0.12,
        l = (w - pane) / 2;
      for (const x of [l / 2, w - l / 2]) panel(x, 1, 0, l, 2, 0.042, col);
      panel(w / 2, 0.134, 0, pane, 0.26, 0.042, col);
      panel(w / 2, 1.93, 0, pane, 0.14, 0.042, col);
      const glass = panel(w / 2, 1.066, 0, pane, 1.6, 0.012, 'glass');
      glass.material = new T.MeshStandardMaterial({
        color: '#d0e1df',
        roughness: 0.38,
        transparent: true,
        opacity: 0.73,
      });
      for (const y of [0.72, 1.34]) panel(w / 2, y, 0, pane, 0.022, 0.025, col);
    } else {
      panel(w / 2, 1, 0, w - 0.015, 1.985, 0.042, d.slide ? 'plaster:#e2d8bc' : col);
      for (const side of [-1, 1])
        for (const x of [0.056, w - 0.056]) panel(x, 1, side * 0.022, 0.005, 1.98, 0.003, 'walnut');
      if (d.slide) leaf.position.z = 0.064;
    }
    if (!d.front)
      for (const side of [-1, 1]) {
        const t = d.slide ? 0.092 : w - 0.099;
        ring(t, 0.985, side * 0.031, 0.034, 0.024, 'steel');
        if (!d.slide) {
          ring(t, 0.985, side * 0.063, 0.015, 0.067, 'steel');
          panel(t - 0.043, 0.985, side * 0.091, 0.121, 0.021, 0.024, 'steel');
        }
      }
    doorObjects.set(d.id, { ...d, pivot, amount: 0, target: 0, origin: p });
  }
  for (const d of doors) makeDoor(d);
  const glazing = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.1,
    color: '#a7c1d3',
    metalness: 0.26,
    roughness: 0.09,
    depthWrite: false,
    side: T.DoubleSide,
  });
  for (const [x, z, w, base] of [
    [141, 180, 132, 0.9],
    [493, 180, 157, 0.9],
    [285, 1080, 115, 0.15],
    [500, 1080, 150, 0.15],
  ]) {
    const p = point(x + w / 2, z),
      pane = new T.Mesh(new T.PlaneGeometry(w / 88, 2.14 - base), glazing);
    pane.position.set(p.x, (2.14 + base) / 2, p.z);
    dynamic.add(pane);
  }
  function floorY(p) {
    return p.z < (232 - 180) / 88 ||
      (p.x > (340 - 100) / 88 && p.x < (460 - 100) / 88 && p.z < (359 - 180) / 88)
      ? 0
      : p.z > (1084 - 180) / 88
        ? 0.02
        : 0.12;
  }
  function setLocation(p, target) {
    dirty = true;
    camera.position.set(p.x, 1.56 + floorY(p), p.z);
    destination.set(target.x, target.y ?? 1.5, target.z);
    look.copy(destination);
    yaw = 0;
    pitch = 0;
  }
  function reset(n = 201) {
    if (overviewState) overview();
    number = n;
    const k = (n - 201) % 4;
    house.m('linen:#8d9e92').color.set(['#8d9e92', '#9aafbc', '#bf9e87', '#a4a6ba'][k]);
    m('walnut:#756456').color.set(['#856751', '#546471', '#795341', '#655f70'][k]);
    dirty = true;
    path = [];
    callback = null;
    paused = false;
    active = -1;
    stage = 'outside';
    frontOpen = false;
    for (const d of doorObjects.values()) {
      d.used = false;
      d.amount = 0;
      d.target = 0;
      d.pivot.rotation.y = 0;
      d.pivot.position.set(d.origin.x, d.front ? 0 : 0.12, d.origin.z);
    }
    const front = doorObjects.get('front');
    const old = front.pivot.children.find((c) => c.geometry?.type === 'PlaneGeometry');
    if (old) {
      old.material.map.dispose();
      old.material.dispose();
      old.geometry.dispose();
      front.pivot.remove(old);
    }
    numberPlate(front.pivot, n);
    setLocation(outside, { ...point(400, 230), y: 1.2 });
    onBusy(false);
  }
  function openFront() {
    frontOpen = !frontOpen;
    doorObjects.get('front').target = frontOpen ? 1 : 0;
    return frontOpen;
  }
  function move(p, target, cb) {
    if (path.length) return false;
    if (overviewState) overview();
    const result = findPath({ x: camera.position.x, z: camera.position.z }, p, nav);
    if (!result.ok) {
      onError('この場所への通路が見つかりませんでした。場所を選び直してください。');
      return false;
    }
    yaw = 0;
    pitch = 0;
    destination.set(target.x, target.y ?? 1.5, target.z);
    callback = cb;
    paused = false;
    path = result.path.slice(1);
    wait = 0.65;
    const needed = crossedDoors(result.path);
    for (const d of doorObjects.values()) if (!d.front) d.used = needed.has(d.id);
    dirty = true;
    onBusy(true);
    if (reduced) {
      setLocation(p, target);
      path = [];
      settle();
    }
    return true;
  }
  function settle() {
    if (stage === 'inside') {
      frontOpen = false;
      doorObjects.get('front').target = 0;
    }
    if (stage === 'outside') {
      frontOpen = false;
      for (const d of doorObjects.values()) d.target = 0;
    }
    const cb = callback;
    callback = null;
    onBusy(false);
    cb?.();
  }
  function enter(cb, firstStop = false) {
    if (!frontOpen) return false;
    active = 0;
    stage = 'inside';
    return move(places[0].stand, { ...point(400, 640), y: 1.5 }, () => {
      if (firstStop) focusEntrance();
      cb?.();
    });
  }
  function visit(i, cb) {
    if (stage !== 'inside') return false;
    const p = places[i];
    active = i;
    const focus = [
      1.18, 0.33, 0.84, 0.76, 1.47, 1.38, 0.98, 1.09, 0.74, 0.68, 1.25, 1.15, 1.39, 0.78, 1.26, 1.02, 1.04,
      1.06, 0.98, 0.76, 0.53, 0.97, 1.01, 0.19, 1.46, 1.67, 0.66,
    ];
    return move(p.stand, { ...p.target, y: focus[i] }, cb);
  }
  function exit(cb) {
    frontOpen = true;
    doorObjects.get('front').target = 1;
    const ok = move(outside, { ...point(400, 230), y: 1.2 }, () => {
      active = -1;
      stage = 'outside';
      frontOpen = false;
      for (const d of doorObjects.values()) d.target = 0;
      cb?.();
    });
    return ok;
  }
  function overview() {
    dirty = true;
    if (path.length) return false;
    if (overviewState) {
      camera.position.copy(overviewState.position);
      destination.copy(overviewState.destination);
      look.copy(destination);
      yaw = overviewState.yaw;
      pitch = overviewState.pitch;
      overviewState = null;
      [ceilings, scenery].forEach((o) => (o.visible = true));
      scene.background.set('#ccdfe8');
      resize();
      return false;
    }
    overviewState = { position: camera.position.clone(), destination: destination.clone(), yaw, pitch };
    [ceilings, scenery].forEach((o) => (o.visible = false));
    scene.background.set('#e6e8df');
    camera.position.set(5.2, 12.6, 9.55);
    destination.set(3.45, 0, 5.45);
    look.copy(destination);
    yaw = 0;
    pitch = 0;
    resize();
    return true;
  }
  // Place cards just in front of each landmark. A card for the current stop
  // stays readable even when the object has a tall back or a deep shelf.
  function focusEntrance() {
    if (
      !overviewState &&
      stage === 'inside' &&
      !path.length &&
      active === 0 &&
      destination.z > places[0].target.z + 1
    ) {
      const { x, z } = places[0].target;
      destination.set(x, 1.18, z);
      if (reduced) look.copy(destination);
      yaw = 0;
      pitch = 0;
      dirty = true;
    }
  }
  function sync(slots, hide = false) {
    dirty = true;
    for (const c of [...markers.children]) {
      c.material.map.dispose();
      c.material.dispose();
      markers.remove(c);
    }
    if (slots[places[0].id]?.word) focusEntrance();
    if (hide) return;
    places.forEach((p, i) => {
      const word = slots[p.id]?.word;
      if (!word) return;
      const label = sprite(i + 1 + '  ' + word, '#493a24', '#fff1c6', 0.16);
      const ratio = label.scale.x / label.scale.y;
      label.position.set(p.target.x, p.target.y + 0.28, p.target.z);
      label.userData = { i, ratio };
      markers.add(label);
    });
  }
  const viewPoint = new T.Vector3();
  function positionCards() {
    const focus = stage === 'inside' && !path.length && !overviewState;
    for (const label of markers.children) {
      const { i, ratio } = label.userData,
        p = places[i],
        selected = focus && i === active;
      const behind = overviewState || path.length || stage === 'outside';
      const x = p.target.x,
        z = p.target.z;
      label.visible = true;
      label.position.set(x, p.target.y + 0.28, z);
      if (selected) {
        label.position.lerp(camera.position, 0.14);
        label.position.y = destination.y + 0.14;
        if (i === 0 && destination.z > p.target.z + 1) label.position.set(x - 0.19, 1.29, z);
      } else if (!behind && p.zone !== places[active]?.zone) {
        label.visible = false;
        continue;
      }
      viewPoint.copy(label.position).applyMatrix4(camera.matrixWorldInverse);
      const height = -2 * viewPoint.z * Math.tan((camera.fov * Math.PI) / 360);
      if (height <= 0.01) {
        label.visible = false;
        continue;
      }
      const h = selected
        ? Math.min(0.113 * height, (0.74 * height * camera.aspect) / ratio)
        : Math.min(0.155, 0.073 * height);
      label.scale.set(h * ratio, h, 1);
      label.material.depthTest = !selected;
      label.material.depthWrite = false;
      label.renderOrder = selected ? 3 : 2;
    }
  }
  const resize = () => {
    dirty = true;
    const w = container.clientWidth,
      h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = overviewState
      ? Math.max(67, T.MathUtils.radToDeg(2 * Math.atan(0.545 / camera.aspect)))
      : camera.aspect < 1.14
        ? 76
        : 69;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(container);
  resize();
  renderer.domElement.addEventListener('pointerdown', (e) => {
    drag = [e.clientX, e.clientY];
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!drag) return;
    dirty = true;
    yaw += (e.clientX - drag[0]) * 0.004;
    pitch = T.MathUtils.clamp(pitch - (e.clientY - drag[1]) * 0.003, -1, 1);
    drag = [e.clientX, e.clientY];
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    renderer.domElement.addEventListener(event, () => (drag = null));
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    onError('3Dの表示が止まりました。保存済みの記憶は残っています。再読み込みしてください。');
  });
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, 0.045);
    last = t;
    if (document.hidden || !loaded) return;
    if (
      !dirty &&
      !path.length &&
      look.distanceToSquared(destination) < 1e-8 &&
      ![...doorObjects.values()].some((d) => d.amount !== d.target)
    )
      return;
    dirty = false;
    for (const d of doorObjects.values()) {
      if (!overviewState && !d.front && stage === 'inside')
        d.target =
          d.used && Math.hypot(camera.position.x - d.origin.x, camera.position.z - d.origin.z) < 1.85
            ? 1
            : 0;
      d.amount = T.MathUtils.damp(d.amount, d.target, 8, dt);
      if (reduced || Math.abs(d.amount - d.target) < 0.0003) d.amount = d.target;
      if (d.slide) {
        d.pivot.position.z = d.origin.z + (d.axis === 'z' ? (d.w / 88) * d.amount : 0);
        d.pivot.position.x = d.origin.x + (d.axis === 'x' ? (d.w / 88) * d.amount : 0);
      } else d.pivot.rotation.y = d.turn * d.amount;
    }
    const opening = [...doorObjects.values()].some(
      (d) =>
        d.target === 1 &&
        d.amount < 0.98 &&
        Math.hypot(camera.position.x - d.origin.x, camera.position.z - d.origin.z) < 1.15,
    );
    if (path.length && !paused && !opening) {
      if (wait > 0) wait -= dt;
      else {
        const p = path[0],
          distance = Math.hypot(camera.position.x - p.x, camera.position.z - p.z),
          step = dt * 1.65;
        if (distance <= step) {
          camera.position.x = p.x;
          camera.position.z = p.z;
          path.shift();
          if (!path.length) settle();
        } else {
          camera.position.x += ((p.x - camera.position.x) / distance) * step;
          camera.position.z += ((p.z - camera.position.z) / distance) * step;
        }
        camera.position.y = T.MathUtils.damp(camera.position.y, 1.56 + floorY(camera.position), 8, dt);
      }
    }
    if (path.length) {
      // Aim past short path segments so that a turn does not whip the view around.
      const aim = camera.position.clone();
      let remaining = 1.1;
      for (const p of path) {
        const next = new T.Vector3(p.x, camera.position.y - 0.085, p.z),
          length = next.distanceTo(aim);
        aim.lerp(next, Math.min(1, remaining / Math.max(0.001, length)));
        remaining -= length;
        if (remaining <= 0) break;
      }
      aim.lerp(destination, T.MathUtils.smoothstep(remaining, 0, 1.1));
      look.lerp(aim, 1 - Math.exp(-dt * 6));
    } else look.lerp(destination, 1 - Math.exp(-dt * 6));
    camera.lookAt(look);
    camera.rotation.y += yaw;
    camera.rotation.x += pitch;
    markers.visible = false;
    reflect(camera);
    markers.visible = true;
    positionCards();
    renderer.render(scene, camera);
  }
  reset();
  requestAnimationFrame(frame);
  return {
    lighting,
    reset,
    openFront,
    enter,
    visit,
    exit,
    sync,
    overview,
    isOverview: () => !!overviewState,
    setReduced: (v) => {
      reduced = v;
    },
    pause: () => {
      paused = !paused;
      return paused;
    },
    face: () => {
      dirty = true;
      yaw = 0;
      pitch = 0;
    },
    turn: (a) => {
      dirty = true;
      yaw += a;
    },
    getPosition: () => ({ x: camera.position.x, z: camera.position.z }),
    getDoorState: () => Object.fromEntries([...doorObjects].map(([k, v]) => [k, v.target])),
  };
}
