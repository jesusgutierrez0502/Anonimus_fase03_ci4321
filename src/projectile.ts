import { vec3, type ReadonlyVec3 } from 'gl-matrix';
import { testSphereAabb } from './collision';
import { PHYSICS_STEP, PROJECTILE_COLOR, PROJECTILE_RADIUS } from './constants';
import type { Mesh } from './mesh';
import type { Obstacle } from './obstacle';
import { pointAt } from './physics';
import { SceneNode } from './scene-node';
import type { Target } from './target';

export type ProjectileHit = 'none' | 'target' | 'obstacle' | 'ground';

export interface ProjectileUpdateResult {
  readonly points: number;
  readonly hit: ProjectileHit;
}

export class Projectile {
  readonly node: SceneNode;
  readonly radius = PROJECTILE_RADIUS;
  flying = false;

  private readonly origin = vec3.create();
  private readonly velocity = vec3.create();
  private elapsed = 0;
  private accumulator = 0;

  constructor(mesh: Mesh) {
    const diameter = PROJECTILE_RADIUS * 2;
    this.node = new SceneNode({
      mesh,
      color: PROJECTILE_COLOR,
      size: [diameter, diameter, diameter],
    });
  }

  follow(position: ReadonlyVec3): void {
    vec3.copy(this.node.position, position);
  }

  launch(position: ReadonlyVec3, direction: ReadonlyVec3, speed: number): void {
    vec3.copy(this.origin, position);
    vec3.scale(this.velocity, direction, speed);
    this.elapsed = 0;
    this.accumulator = 0;
    this.flying = true;
  }

  reset(): void {
    this.flying = false;
  }

  update(dt: number, targets: readonly Target[], obstacles: readonly Obstacle[]): ProjectileUpdateResult {
    if (!this.flying) return { points: 0, hit: 'none' };

    let points = 0;
    let hit: ProjectileHit = 'none';
    this.accumulator += dt;
    while (this.flying && this.accumulator >= PHYSICS_STEP) {
      this.accumulator -= PHYSICS_STEP;
      this.elapsed += PHYSICS_STEP;
      pointAt(this.node.position, this.origin, this.velocity, this.elapsed);
      const result = this.resolveCollisions(targets, obstacles);
      points += result.points;
      if (result.hit !== 'none') hit = result.hit;
    }
    return { points, hit };
  }

  private resolveCollisions(
    targets: readonly Target[],
    obstacles: readonly Obstacle[],
  ): ProjectileUpdateResult {
    for (const target of targets) {
      if (!target.alive) continue;
      const reach = target.radius + this.radius;
      if (vec3.squaredDistance(this.node.position, target.node.position) <= reach * reach) {
        target.hit();
        this.flying = false;
        return { points: target.points, hit: 'target' };
      }
    }

    for (const obstacle of obstacles) {
      if (testSphereAabb(this.node.position, this.radius, obstacle.bounds)) {
        this.flying = false;
        return { points: 0, hit: 'obstacle' };
      }
    }

    if (this.node.position[1] <= this.radius) {
      this.node.position[1] = this.radius;
      this.flying = false;
      return { points: 0, hit: 'ground' };
    }

    return { points: 0, hit: 'none' };
  }
}
