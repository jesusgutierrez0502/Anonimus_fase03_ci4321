import { WHITE, type ObstacleSpec } from './constants';
import { aabbFromCenterSize, type Aabb } from './collision';
import type { Mesh } from './mesh';
import { SceneNode } from './scene-node';

export class Obstacle {
  readonly node: SceneNode;
  readonly bounds: Aabb;

  constructor(mesh: Mesh, texture: WebGLTexture, spec: ObstacleSpec) {
    this.node = new SceneNode({
      mesh,
      texture,
      color: WHITE,
      position: spec.position,
      size: spec.size,
      uvScale: spec.uvScale,
    });
    this.bounds = aabbFromCenterSize(spec.position, spec.size);
  }
}
