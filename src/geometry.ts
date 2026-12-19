import { SKYBOX_ATLAS_HEIGHT, SKYBOX_ATLAS_WIDTH } from './constants';

export interface MeshData {
  vertices: Float32Array;
  indices: Uint16Array;
}

export function generateCube(): MeshData {
  const faces = [
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  ];
  const corners = [
    [-1, -1, 0, 0],
    [1, -1, 1, 0],
    [1, 1, 1, 1],
    [-1, 1, 0, 1],
  ];

  const vertices: number[] = [];
  const indices: number[] = [];

  faces.forEach((face, f) => {
    for (const [a, b, s, t] of corners) {
      vertices.push(
        0.5 * (face.n[0] + a * face.u[0] + b * face.v[0]),
        0.5 * (face.n[1] + a * face.u[1] + b * face.v[1]),
        0.5 * (face.n[2] + a * face.u[2] + b * face.v[2]),
        face.n[0],
        face.n[1],
        face.n[2],
        s,
        t,
      );
    }
    const base = f * 4;
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export function generateSphere(radius = 0.5, sectorCount = 36, stackCount = 18): MeshData {
  const vertices: number[] = [];
  const indices: number[] = [];

  const sectorStep = (2 * Math.PI) / sectorCount;
  const stackStep = Math.PI / stackCount;

  for (let i = 0; i <= stackCount; ++i) {
    const stackAngle = Math.PI / 2 - i * stackStep;
    const xz = radius * Math.cos(stackAngle);
    const y = radius * Math.sin(stackAngle);
    const t = 1 - i / stackCount;

    for (let j = 0; j <= sectorCount; ++j) {
      const sectorAngle = j * sectorStep;
      const x = xz * Math.cos(sectorAngle);
      const z = xz * Math.sin(sectorAngle);
      const s = j / sectorCount;

      vertices.push(x, y, z, x / radius, y / radius, z / radius, s, t);
    }
  }

  for (let i = 0; i < stackCount; ++i) {
    let k1 = i * (sectorCount + 1);
    let k2 = k1 + sectorCount + 1;

    for (let j = 0; j < sectorCount; ++j, ++k1, ++k2) {
      if (i !== 0) {
        indices.push(k1, k1 + 1, k2);
      }
      if (i !== stackCount - 1) {
        indices.push(k1 + 1, k2 + 1, k2);
      }
    }
  }

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export function generateCylinder(baseRadius = 0.5, topRadius = 0.5, height = 1.0, sectorCount = 36): MeshData {
  const vertices: number[] = [];
  const indices: number[] = [];

  const sectorStep = (2 * Math.PI) / sectorCount;

  for (let i = 0; i <= 1; ++i) {
    const y = -height / 2 + i * height;

    for (let j = 0; j <= sectorCount; ++j) {
      const sectorAngle = j * sectorStep;
      const x = (i === 0 ? baseRadius : topRadius) * Math.cos(sectorAngle);
      const z = (i === 0 ? baseRadius : topRadius) * Math.sin(sectorAngle);

      const nx = Math.cos(sectorAngle);
      const nz = Math.sin(sectorAngle);

      vertices.push(x, y, z, nx, 0, nz, j / sectorCount, i);
    }
  }

  for (let j = 0; j < sectorCount; ++j) {
    const k1 = j;
    const k2 = j + sectorCount + 1;

    indices.push(k1, k1 + 1, k2);
    indices.push(k2, k1 + 1, k2 + 1);
  }

  const baseCenterIndex = vertices.length / 8;
  vertices.push(0, -height / 2, 0, 0, -1, 0, 0.5, 0.5);

  for (let j = 0; j < sectorCount; ++j) {
    const sectorAngle = j * sectorStep;
    const cx = Math.cos(sectorAngle);
    const cz = Math.sin(sectorAngle);
    vertices.push(baseRadius * cx, -height / 2, baseRadius * cz, 0, -1, 0, 0.5 + 0.5 * cx, 0.5 + 0.5 * cz);
  }

  for (let j = 0; j < sectorCount; ++j) {
    const current = baseCenterIndex + 1 + j;
    const next = baseCenterIndex + 1 + ((j + 1) % sectorCount);
    indices.push(baseCenterIndex, next, current);
  }

  const topCenterIndex = vertices.length / 8;
  vertices.push(0, height / 2, 0, 0, 1, 0, 0.5, 0.5);

  for (let j = 0; j < sectorCount; ++j) {
    const sectorAngle = j * sectorStep;
    const cx = Math.cos(sectorAngle);
    const cz = Math.sin(sectorAngle);
    vertices.push(topRadius * cx, height / 2, topRadius * cz, 0, 1, 0, 0.5 + 0.5 * cx, 0.5 + 0.5 * cz);
  }

  for (let j = 0; j < sectorCount; ++j) {
    const current = topCenterIndex + 1 + j;
    const next = topCenterIndex + 1 + ((j + 1) % sectorCount);
    indices.push(topCenterIndex, current, next);
  }

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export function generateQuad(): MeshData {
  const vertices = new Float32Array([
    -0.5, -0.5, 0, 0, 0, 1, 0, 0,
    0.5, -0.5, 0, 0, 0, 1, 1, 0,
    0.5, 0.5, 0, 0, 0, 1, 1, 1,
    -0.5, 0.5, 0, 0, 0, 1, 0, 1,
  ]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  return { vertices, indices };
}

export function generateUiQuad(): MeshData {
  const vertices = new Float32Array([
    0, 1, 0, 0, 0, 1, 0, 0,
    1, 1, 0, 0, 0, 1, 1, 0,
    1, 0, 0, 0, 0, 1, 1, 1,
    0, 0, 0, 0, 0, 1, 0, 1,
  ]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  return { vertices, indices };
}

export function generateSkyboxCube(): MeshData {
  const faces = [
    { col: 1, row: 0, c: [0, 1, 0], r: [1, 0, 0], u: [0, 0, 1] },
    { col: 1, row: 2, c: [0, -1, 0], r: [1, 0, 0], u: [0, 0, -1] },
    { col: 1, row: 1, c: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0] },
    { col: 3, row: 1, c: [0, 0, 1], r: [-1, 0, 0], u: [0, 1, 0] },
    { col: 2, row: 1, c: [1, 0, 0], r: [0, 0, 1], u: [0, 1, 0] },
    { col: 0, row: 1, c: [-1, 0, 0], r: [0, 0, -1], u: [0, 1, 0] },
  ];

  const epsS = 0.5 / SKYBOX_ATLAS_WIDTH;
  const epsT = 0.5 / SKYBOX_ATLAS_HEIGHT;
  const vertices: number[] = [];
  const indices: number[] = [];

  faces.forEach((face, f) => {
    const s0 = face.col / 4 + epsS;
    const s1 = (face.col + 1) / 4 - epsS;
    const t1 = 1 - face.row / 3 - epsT;
    const t0 = 1 - (face.row + 1) / 3 + epsT;

    const corners = [
      [-1, -1, s0, t0],
      [1, -1, s1, t0],
      [1, 1, s1, t1],
      [-1, 1, s0, t1],
    ];

    for (const [a, b, s, t] of corners) {
      vertices.push(
        0.5 * (face.c[0] + a * face.r[0] + b * face.u[0]),
        0.5 * (face.c[1] + a * face.r[1] + b * face.u[1]),
        0.5 * (face.c[2] + a * face.r[2] + b * face.u[2]),
        -face.c[0],
        -face.c[1],
        -face.c[2],
        s,
        t,
      );
    }

    const base = f * 4;
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}
