import { vec3, type ReadonlyVec3 } from 'gl-matrix';

export interface Aabb {
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
}

export function aabbFromCenterSize(center: ReadonlyVec3, size: ReadonlyVec3): Aabb {
  const hx = size[0] * 0.5;
  const hy = size[1] * 0.5;
  const hz = size[2] * 0.5;
  return {
    min: [center[0] - hx, center[1] - hy, center[2] - hz],
    max: [center[0] + hx, center[1] + hy, center[2] + hz],
  };
}

export function testAabb(a: Aabb, b: Aabb, out: vec3): [boolean, vec3] {
  const ox = Math.min(a.max[0], b.max[0]) - Math.max(a.min[0], b.min[0]);
  if (ox <= 0) {
    vec3.set(out, 0, 0, 0);
    return [false, out];
  }

  const oy = Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1]);
  if (oy <= 0) {
    vec3.set(out, 0, 0, 0);
    return [false, out];
  }

  const oz = Math.min(a.max[2], b.max[2]) - Math.max(a.min[2], b.min[2]);
  if (oz <= 0) {
    vec3.set(out, 0, 0, 0);
    return [false, out];
  }

  const cxA = (a.min[0] + a.max[0]) * 0.5;
  const cyA = (a.min[1] + a.max[1]) * 0.5;
  const czA = (a.min[2] + a.max[2]) * 0.5;
  const cxB = (b.min[0] + b.max[0]) * 0.5;
  const cyB = (b.min[1] + b.max[1]) * 0.5;
  const czB = (b.min[2] + b.max[2]) * 0.5;

  if (ox <= oy && ox <= oz) {
    vec3.set(out, cxA < cxB ? -ox : ox, 0, 0);
  } else if (oz <= oy) {
    vec3.set(out, 0, 0, czA < czB ? -oz : oz);
  } else {
    vec3.set(out, 0, cyA < cyB ? -oy : oy, 0);
  }

  return [true, out];
}

export function testSphereAabb(center: ReadonlyVec3, radius: number, box: Aabb): boolean {
  const cx = Math.min(Math.max(center[0], box.min[0]), box.max[0]);
  const cy = Math.min(Math.max(center[1], box.min[1]), box.max[1]);
  const cz = Math.min(Math.max(center[2], box.min[2]), box.max[2]);
  const dx = center[0] - cx;
  const dy = center[1] - cy;
  const dz = center[2] - cz;
  return dx * dx + dy * dy + dz * dz <= radius * radius;
}
