import { doors, point, scale } from './layout.js';

// A route must intersect the actual opening. The distance to the hinge alone
// cannot distinguish the opposite doors in the hall.
export function crossedDoors(path) {
  const result = new Set();
  for (const d of doors) {
    const axis = d.axis,
      normal = axis === 'x' ? 'z' : 'x',
      origin = point(d.x, d.z);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        length = b[normal] - a[normal];
      if (Math.abs(length) < 1e-9) continue;
      const t = (origin[normal] - a[normal]) / length;
      if (t < 0 || t > 1) continue;
      const u = (a[axis] + t * (b[axis] - a[axis]) - origin[axis]) * d.sign;
      if (u >= 0 && u <= d.w / scale) {
        result.add(d.id);
        break;
      }
    }
  }
  return result;
}
