import { vec3 } from 'gl-matrix';
import { testAabb } from './collision';
import {
  ARENA_HALF_X,
  ARENA_HALF_Z,
  ELEVATION_ACCEL,
  ELEVATION_MAX,
  ELEVATION_MIN,
  ELEVATION_SPEED,
  ELEVATION_START,
  FORCE_LEVELS,
  TANK_COLORS,
  TANK_DIMENSIONS,
  TANK_MOVE_ACCEL,
  TANK_MOVE_SPEED,
  TANK_START,
  TANK_TINTS,
  TANK_TURN_ACCEL,
  TANK_TURN_SPEED,
  TURRET_TURN_ACCEL,
  TURRET_TURN_SPEED,
} from './constants';
import type { MeshSet } from './mesh';
import type { Obstacle } from './obstacle';
import { SceneNode } from './scene-node';
import type { TextureSet } from './texture';

function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

export class Tank {
  readonly root = new SceneNode();
  x: number = TANK_START[0];
  z: number = TANK_START[2];
  bodyYaw = 0;
  turretYaw = 0;
  elevation = ELEVATION_START;
  forceLevel = 1;
  colorIndex = 0;

  private driveDir = 0;
  private turnDir = 0;
  private turretDir = 0;
  private aimDir = 0;
  private driveVelocity = 0;
  private turnVelocity = 0;
  private turretVelocity = 0;
  private elevationVelocity = 0;

  private readonly body: SceneNode;
  private readonly turret: SceneNode;
  private readonly dome: SceneNode;
  private readonly pivot: SceneNode;
  private readonly bars: SceneNode[] = [];
  private readonly scratch = vec3.create();
  private readonly push = vec3.create();
  private readonly minBounds: [number, number, number] = [0, 0, 0];
  private readonly maxBounds: [number, number, number] = [0, 0, 0];
  private readonly box = { min: this.minBounds, max: this.maxBounds };

  constructor(meshes: MeshSet, textures: TextureSet) {
    const d = TANK_DIMENSIONS;
    const tint = TANK_TINTS[this.colorIndex];

    this.body = this.root.add(
      new SceneNode({
        mesh: meshes.cube,
        texture: textures.camo,
        color: tint,
        position: [0, d.bodyY, 0],
        size: d.bodySize,
      }),
    );

    for (let i = 0; i < FORCE_LEVELS; i++) {
      this.bars.push(
        this.body.add(
          new SceneNode({
            mesh: meshes.cube,
            color: TANK_COLORS.barOff,
            position: [0, (i - 1) * d.barStep, d.bodySize[2] / 2 + d.barSize[2] / 2],
            size: d.barSize,
          }),
        ),
      );
    }

    this.turret = this.body.add(
      new SceneNode({
        position: [0, d.bodySize[1] / 2, 0],
      }),
    );

    this.dome = this.turret.add(
      new SceneNode({
        mesh: meshes.sphere,
        texture: textures.camo,
        color: tint,
        size: d.domeSize,
      }),
    );

    this.pivot = this.turret.add(new SceneNode());

    const barrel = this.pivot.add(
      new SceneNode({
        mesh: meshes.cylinder,
        color: TANK_COLORS.barrel,
        position: [0, d.barrelLength / 2, 0],
        size: [d.barrelDiameter, d.barrelLength, d.barrelDiameter],
      }),
    );

    barrel.add(
      new SceneNode({
        mesh: meshes.cylinder,
        color: TANK_COLORS.muzzle,
        position: [0, d.barrelLength / 2 - d.muzzleSize[1] / 2, 0],
        size: d.muzzleSize,
      }),
    );

    this.apply();
  }

  setIntent(driveDir: number, turnDir: number, turretDir: number, aimDir: number): void {
    this.driveDir = driveDir;
    this.turnDir = turnDir;
    this.turretDir = turretDir;
    this.aimDir = aimDir;
  }

  setForceLevel(level: number): void {
    this.forceLevel = Math.min(Math.max(level, 1), FORCE_LEVELS);
  }

  cycleForceLevel(): void {
    this.forceLevel = (this.forceLevel % FORCE_LEVELS) + 1;
  }

  cycleColor(): void {
    this.colorIndex = (this.colorIndex + 1) % TANK_TINTS.length;
    this.applyColor();
  }

  reset(): void {
    this.x = TANK_START[0];
    this.z = TANK_START[2];
    this.bodyYaw = 0;
    this.turretYaw = 0;
    this.elevation = ELEVATION_START;
    this.forceLevel = 1;
    this.colorIndex = 0;
    this.driveDir = 0;
    this.turnDir = 0;
    this.turretDir = 0;
    this.aimDir = 0;
    this.driveVelocity = 0;
    this.turnVelocity = 0;
    this.turretVelocity = 0;
    this.elevationVelocity = 0;
    this.applyColor();
    this.apply();
  }

  update(dt: number, obstacles: readonly Obstacle[]): void {
    this.turnVelocity = approach(this.turnVelocity, this.turnDir * TANK_TURN_SPEED, TANK_TURN_ACCEL * dt);
    this.bodyYaw += this.turnVelocity * dt;

    this.driveVelocity = approach(this.driveVelocity, this.driveDir * TANK_MOVE_SPEED, TANK_MOVE_ACCEL * dt);
    this.x -= Math.sin(this.bodyYaw) * this.driveVelocity * dt;
    this.z -= Math.cos(this.bodyYaw) * this.driveVelocity * dt;

    this.resolveObstacles(obstacles);

    this.turretVelocity = approach(
      this.turretVelocity,
      this.turretDir * TURRET_TURN_SPEED,
      TURRET_TURN_ACCEL * dt,
    );
    this.turretYaw += this.turretVelocity * dt;

    this.elevationVelocity = approach(
      this.elevationVelocity,
      this.aimDir * ELEVATION_SPEED,
      ELEVATION_ACCEL * dt,
    );
    this.elevation += this.elevationVelocity * dt;
    if (this.elevation > ELEVATION_MAX || this.elevation < ELEVATION_MIN) {
      this.elevation = Math.min(Math.max(this.elevation, ELEVATION_MIN), ELEVATION_MAX);
      this.elevationVelocity = 0;
    }

    this.apply();
  }

  forwardDirection(out: vec3): vec3 {
    return vec3.set(out, -Math.sin(this.bodyYaw), 0, -Math.cos(this.bodyYaw));
  }

  muzzlePosition(out: vec3): vec3 {
    return vec3.transformMat4(out, [0, TANK_DIMENSIONS.barrelLength, 0], this.pivot.world);
  }

  aimDirection(out: vec3): vec3 {
    vec3.transformMat4(out, [0, 1, 0], this.pivot.world);
    vec3.transformMat4(this.scratch, [0, 0, 0], this.pivot.world);
    return vec3.normalize(out, vec3.subtract(out, out, this.scratch));
  }

  isMoving(): boolean {
    return Math.abs(this.driveVelocity) > 0.5;
  }

  exhaustPosition(out: vec3): vec3 {
    return vec3.transformMat4(out, [0, -0.25, TANK_DIMENSIONS.bodySize[2] / 2 + 0.15], this.body.world);
  }

  private resolveObstacles(obstacles: readonly Obstacle[]): void {
    const [hx, hy, hz] = TANK_DIMENSIONS.collisionHalf;
    const limitX = ARENA_HALF_X - hx;
    const limitZ = ARENA_HALF_Z - hz;

    this.x = Math.min(Math.max(this.x, -limitX), limitX);
    this.z = Math.min(Math.max(this.z, -limitZ), limitZ);

    for (let pass = 0; pass < 2; pass++) {
      for (const obstacle of obstacles) {
        this.minBounds[0] = this.x - hx;
        this.minBounds[1] = 0;
        this.minBounds[2] = this.z - hz;
        this.maxBounds[0] = this.x + hx;
        this.maxBounds[1] = hy * 2;
        this.maxBounds[2] = this.z + hz;

        const [hit, push] = testAabb(this.box, obstacle.bounds, this.push);
        if (hit) {
          this.x += push[0];
          this.z += push[2];
        }
      }
    }
  }

  private applyColor(): void {
    const tint = TANK_TINTS[this.colorIndex];
    this.body.color = tint;
    this.dome.color = tint;
  }

  private apply(): void {
    this.root.position[0] = this.x;
    this.root.position[2] = this.z;
    this.root.rotation[1] = this.bodyYaw;
    this.turret.rotation[1] = this.turretYaw;
    this.pivot.rotation[0] = this.elevation - Math.PI / 2;

    this.bars.forEach((bar, i) => {
      bar.color = i < this.forceLevel ? TANK_COLORS.barOn : TANK_COLORS.barOff;
    });
  }
}
