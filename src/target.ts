import { TARGET_POINTS, TARGET_RADIUS, TARGET_SPIN_SPEED, WHITE } from './constants';
import type { Mesh } from './mesh';
import { SceneNode } from './scene-node';

export class Target {
  readonly node: SceneNode;
  readonly radius = TARGET_RADIUS;
  readonly points = TARGET_POINTS;

  constructor(mesh: Mesh, texture: WebGLTexture, position: readonly [number, number, number]) {
    const diameter = TARGET_RADIUS * 2;
    this.node = new SceneNode({
      mesh,
      texture,
      color: WHITE,
      position,
      size: [diameter, diameter, diameter],
    });
  }

  get alive(): boolean {
    return this.node.visible;
  }

  update(dt: number): void {
    if (!this.alive) return;
    this.node.rotation[1] += TARGET_SPIN_SPEED * dt;
  }

  hit(): void {
    this.node.visible = false;
  }

  reset(): void {
    this.node.visible = true;
    this.node.rotation[1] = 0;
  }
}
