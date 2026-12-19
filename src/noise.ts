const GRADIENTS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [Math.SQRT1_2, Math.SQRT1_2],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [-Math.SQRT1_2, -Math.SQRT1_2],
];

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash(ix: number, iz: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 7;
}

function dotGrad(ix: number, iz: number, dx: number, dz: number): number {
  const g = GRADIENTS[hash(ix, iz)];
  return g[0] * dx + g[1] * dz;
}

export function perlin2d(x: number, z: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fz = z - z0;

  const u = fade(fx);
  const v = fade(fz);

  const n00 = dotGrad(x0, z0, fx, fz);
  const n10 = dotGrad(x0 + 1, z0, fx - 1, fz);
  const n01 = dotGrad(x0, z0 + 1, fx, fz - 1);
  const n11 = dotGrad(x0 + 1, z0 + 1, fx - 1, fz - 1);

  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}
