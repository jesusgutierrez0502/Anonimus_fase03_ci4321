import type { ReadonlyVec3 } from 'gl-matrix';
import {
  ARENA_HALF_X,
  ARENA_HALF_Z,
  BUSH_ASPECT,
  BUSH_GRID_STEP,
  BUSH_HEIGHT,
  BUSH_MARGIN,
  BUSH_NOISE_SCALE,
  BUSH_NOISE_THRESHOLD,
  BUSH_OBSTACLE_PAD,
  BUSH_SPAWN_CLEARANCE,
  TANK_START,
  WHITE,
} from './constants';
import type { Mesh } from './mesh';
import { perlin2d } from './noise';
import type { Obstacle } from './obstacle';
import { SceneNode } from './scene-node';
import type { FixedFunction } from './vendor/ff/ff';

interface BillboardItem {
  readonly node: SceneNode;
  distSq: number;
}

function insideObstacle(x: number, z: number, obstacles: readonly Obstacle[]): boolean {
  for (const obstacle of obstacles) {
    const { min, max } = obstacle.bounds;
    if (
      x >= min[0] - BUSH_OBSTACLE_PAD &&
      x <= max[0] + BUSH_OBSTACLE_PAD &&
      z >= min[2] - BUSH_OBSTACLE_PAD &&
      z <= max[2] + BUSH_OBSTACLE_PAD
    ) {
      return true;
    }
  }
  return false;
}

export class BillboardField {
  private readonly items: BillboardItem[] = [];

  constructor(mesh: Mesh, texture: WebGLTexture, obstacles: readonly Obstacle[]) {
    const limitX = ARENA_HALF_X - BUSH_MARGIN;
    const limitZ = ARENA_HALF_Z - BUSH_MARGIN;
    const spawnDistSq = BUSH_SPAWN_CLEARANCE * BUSH_SPAWN_CLEARANCE;

    for (let x = -limitX; x <= limitX; x += BUSH_GRID_STEP) {
      for (let z = -limitZ; z <= limitZ; z += BUSH_GRID_STEP) {
        const n = perlin2d(x * BUSH_NOISE_SCALE, z * BUSH_NOISE_SCALE);
        if (n <= BUSH_NOISE_THRESHOLD) continue;

        const px = x + perlin2d(x * 0.37 + 11.3, z * 0.37) * 1.4;
        const pz = z + perlin2d(x * 0.37, z * 0.37 + 23.7) * 1.4;

        const dx = px - TANK_START[0];
        const dz = pz - TANK_START[2];
        if (dx * dx + dz * dz < spawnDistSq) continue;
        if (insideObstacle(px, pz, obstacles)) continue;

        const height = BUSH_HEIGHT * (0.85 + Math.min(n - BUSH_NOISE_THRESHOLD, 0.4) * 0.9);
        this.items.push({
          node: new SceneNode({
            mesh,
            texture,
            color: WHITE,
            emissive: WHITE,
            position: [px, height / 2, pz],
            size: [height * BUSH_ASPECT, height, 1],
          }),
          distSq: 0,
        });
      }
    }
  }

  update(cameraEye: ReadonlyVec3): void {
    for (const item of this.items) {
      const pos = item.node.position;
      const dx = cameraEye[0] - pos[0];
      const dy = cameraEye[1] - pos[1];
      const dz = cameraEye[2] - pos[2];

      if (dx * dx + dz * dz > 1e-4) {
        item.node.rotation[1] = Math.atan2(dx, dz);
      }
      item.distSq = dx * dx + dy * dy + dz * dz;
      item.node.updateWorld(null);
    }
  }

  draw(gl: WebGL2RenderingContext, ff: FixedFunction): void {
    this.items.sort((a, b) => b.distSq - a.distSq);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    for (const item of this.items) {
      item.node.draw(gl, ff, true);
    }

    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
}
