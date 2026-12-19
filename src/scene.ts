import { vec3, type ReadonlyVec3 } from 'gl-matrix';
import { BillboardField } from './billboard';
import { Camera } from './camera';
import {
  FORCE_SPEEDS,
  GROUND,
  OBSTACLES,
  SMOKE_VENTS,
  TARGET_POSITIONS,
  WHITE,
} from './constants';
import { easeInOutCubic, easeOutBack, easeOutExpo } from './easing';
import { Hud } from './hud';
import { createMeshSet } from './mesh';
import { Obstacle } from './obstacle';
import { ParticleEmitter, ParticleSystem } from './particles';
import { Projectile } from './projectile';
import { SceneNode } from './scene-node';
import { Skybox } from './skybox';
import { Tank } from './tank';
import { Target } from './target';
import type { TextureSet } from './texture';
import type { FixedFunction } from './vendor/ff/ff';

export class Scene {
  readonly root = new SceneNode();
  readonly tank: Tank;
  readonly projectile: Projectile;
  readonly targets: Target[];
  readonly obstacles: Obstacle[];
  readonly camera = new Camera();
  score = 0;

  private readonly skybox: Skybox;
  private readonly billboards: BillboardField;
  private readonly particles: ParticleSystem;
  private readonly hud: Hud;

  private readonly explosionSparks: ParticleEmitter;
  private readonly explosionCore: ParticleEmitter;
  private readonly explosionSmoke: ParticleEmitter;
  private readonly projectileTrail: ParticleEmitter;
  private readonly tankTrail: ParticleEmitter;
  private readonly muzzleSmoke: ParticleEmitter;
  private readonly muzzleFlash: ParticleEmitter;
  private readonly ambientSmoke: ParticleEmitter[] = [];
  private readonly vortexEmitters: ParticleEmitter[] = [];

  private smokeEnabled = true;
  private trailsEnabled = true;
  private vortexEnabled = true;

  private readonly muzzle = vec3.create();
  private readonly direction = vec3.create();
  private readonly exhaust = vec3.create();
  private readonly burstOrigin = vec3.create();

  constructor(gl: WebGL2RenderingContext, ff: FixedFunction, textures: TextureSet) {
    const meshes = createMeshSet(gl, ff);

    this.skybox = new Skybox(meshes.skybox, textures.skybox);

    this.root.add(
      new SceneNode({
        mesh: meshes.cube,
        texture: textures.floor,
        color: WHITE,
        position: GROUND.position,
        size: GROUND.size,
        uvScale: GROUND.uvScale,
      }),
    );

    this.obstacles = OBSTACLES.map(
      (spec) => new Obstacle(meshes.cube, spec.kind === 'wall' ? textures.wall : textures.crate, spec),
    );
    for (const obstacle of this.obstacles) this.root.add(obstacle.node);

    this.tank = new Tank(meshes, textures);
    this.root.add(this.tank.root);

    this.targets = TARGET_POSITIONS.map((position) => new Target(meshes.sphere, textures.target, position));
    for (const target of this.targets) this.root.add(target.node);

    this.projectile = new Projectile(meshes.sphere);
    this.root.add(this.projectile.node);

    this.billboards = new BillboardField(meshes.quad, textures.bush, this.obstacles);
    this.particles = new ParticleSystem(gl, ff, textures.particles);
    this.hud = new Hud(meshes, textures);

    this.explosionSparks = this.particles.add({
      sprite: 'spark',
      blend: 'additive',
      maxParticles: 240,
      rate: 0,
      shape: 'point',
      lifeMin: 0.35,
      lifeMax: 0.75,
      speedMin: 5,
      speedMax: 14,
      spread: Math.PI,
      gravity: -14,
      drag: 1.8,
      startSizeMin: 0.3,
      startSizeMax: 0.58,
      endSizeScale: 0.2,
      spinMin: -6,
      spinMax: 6,
      startColor: [1, 0.9, 0.45, 1],
      endColor: [1, 0.25, 0.05, 0],
      sizeEase: easeOutExpo,
      alphaEase: easeInOutCubic,
    });

    this.explosionCore = this.particles.add({
      sprite: 'soft',
      blend: 'additive',
      maxParticles: 60,
      rate: 0,
      shape: 'sphere',
      sphereRadius: 0.35,
      lifeMin: 0.22,
      lifeMax: 0.42,
      speedMin: 1,
      speedMax: 3.5,
      spread: Math.PI,
      gravity: 1,
      drag: 3,
      startSizeMin: 1.1,
      startSizeMax: 1.8,
      endSizeScale: 1.9,
      spinMin: -1,
      spinMax: 1,
      startColor: [1, 0.75, 0.25, 0.95],
      endColor: [0.95, 0.2, 0.05, 0],
      sizeEase: easeOutExpo,
      alphaEase: easeInOutCubic,
    });

    this.explosionSmoke = this.particles.add({
      sprite: 'smoke',
      blend: 'alpha',
      maxParticles: 90,
      rate: 0,
      shape: 'sphere',
      sphereRadius: 0.4,
      lifeMin: 0.8,
      lifeMax: 1.5,
      speedMin: 1.5,
      speedMax: 4.5,
      direction: [0, 1, 0],
      spread: Math.PI * 0.7,
      gravity: 2.2,
      drag: 2.2,
      startSizeMin: 0.7,
      startSizeMax: 1.2,
      endSizeScale: 2.2,
      spinMin: -2,
      spinMax: 2,
      startColor: [0.35, 0.33, 0.32, 0.65],
      endColor: [0.2, 0.2, 0.2, 0],
      fadeIn: 0.1,
      sizeEase: easeOutExpo,
      alphaEase: easeInOutCubic,
    });

    this.projectileTrail = this.particles.add({
      sprite: 'smoke',
      blend: 'alpha',
      maxParticles: 160,
      rate: 75,
      shape: 'sphere',
      sphereRadius: 0.08,
      lifeMin: 0.45,
      lifeMax: 0.75,
      speedMin: 0.2,
      speedMax: 0.8,
      spread: Math.PI,
      gravity: 0.8,
      drag: 2,
      startSizeMin: 0.35,
      startSizeMax: 0.55,
      endSizeScale: 1.9,
      spinMin: -2.5,
      spinMax: 2.5,
      startColor: [0.95, 0.92, 0.88, 0.55],
      endColor: [0.65, 0.65, 0.68, 0],
      fadeIn: 0.08,
    });
    this.projectileTrail.active = false;

    this.tankTrail = this.particles.add({
      sprite: 'smoke',
      blend: 'alpha',
      maxParticles: 120,
      rate: 32,
      shape: 'sphere',
      sphereRadius: 0.35,
      lifeMin: 0.65,
      lifeMax: 1.1,
      speedMin: 0.4,
      speedMax: 1.3,
      direction: [0, 1, 0],
      spread: Math.PI * 0.45,
      gravity: 0.9,
      drag: 2.2,
      startSizeMin: 0.75,
      startSizeMax: 1.15,
      endSizeScale: 2.2,
      spinMin: -1.8,
      spinMax: 1.8,
      startColor: [0.95, 0.95, 0.96, 0.82],
      endColor: [0.55, 0.55, 0.58, 0],
      fadeIn: 0.1,
    });
    this.tankTrail.active = false;

    this.muzzleSmoke = this.particles.add({
      sprite: 'smoke',
      blend: 'alpha',
      maxParticles: 60,
      rate: 0,
      shape: 'point',
      lifeMin: 0.65,
      lifeMax: 1.2,
      speedMin: 2.5,
      speedMax: 6.5,
      spread: 0.45,
      gravity: 1.4,
      drag: 3.2,
      startSizeMin: 0.4,
      startSizeMax: 0.65,
      endSizeScale: 2.3,
      spinMin: -2.5,
      spinMax: 2.5,
      startColor: [0.88, 0.88, 0.9, 0.65],
      endColor: [0.75, 0.75, 0.78, 0],
      fadeIn: 0.05,
      sizeEase: easeOutExpo,
      alphaEase: easeInOutCubic,
    });

    this.muzzleFlash = this.particles.add({
      sprite: 'spark',
      blend: 'additive',
      maxParticles: 24,
      rate: 0,
      shape: 'point',
      lifeMin: 0.09,
      lifeMax: 0.18,
      speedMin: 3,
      speedMax: 7,
      spread: 0.35,
      gravity: 0,
      drag: 4,
      startSizeMin: 0.55,
      startSizeMax: 0.85,
      endSizeScale: 0.4,
      spinMin: -4,
      spinMax: 4,
      startColor: [1, 0.9, 0.5, 1],
      endColor: [1, 0.45, 0.1, 0],
    });

    for (const pos of SMOKE_VENTS) {
      this.ambientSmoke.push(
        this.particles.add(
          {
            sprite: 'smoke',
            blend: 'alpha',
            maxParticles: 48,
            rate: 9,
            shape: 'sphere',
            sphereRadius: 0.35,
            lifeMin: 2.2,
            lifeMax: 3.4,
            speedMin: 0.8,
            speedMax: 1.5,
            direction: [0, 1, 0],
            spread: 0.35,
            gravity: 0.45,
            drag: 0.6,
            wind: [0.6, 0, -0.3],
            swayAmplitude: 0.7,
            swayFrequency: 2.1,
            startSizeMin: 0.65,
            startSizeMax: 0.95,
            endSizeScale: 2.6,
            spinMin: -0.9,
            spinMax: 0.9,
            startColor: [0.42, 0.42, 0.44, 0.42],
            endColor: [0.78, 0.78, 0.8, 0],
            fadeIn: 0.18,
            sizeEase: easeOutExpo,
            alphaEase: easeInOutCubic,
          },
          pos,
        ),
      );
    }

    for (const target of this.targets) {
      this.vortexEmitters.push(
        this.particles.add(
          {
            sprite: 'spark',
            blend: 'alpha',
            maxParticles: 45,
            rate: 24,
            shape: 'sphere',
            sphereRadius: 2.3,
            lifeMin: 1.6,
            lifeMax: 2.4,
            speedMin: 0.4,
            speedMax: 1.0,
            spread: Math.PI,
            gravity: 0,
            drag: 1.5,
            attractStrength: 7.5,
            swirlStrength: 9.0,
            startSizeMin: 0.55,
            startSizeMax: 0.85,
            endSizeScale: 0.45,
            spinMin: -4,
            spinMax: 4,
            startColor: [0.1, 0.85, 1, 0.95],
            endColor: [0.35, 0.2, 1, 0],
            fadeIn: 0.15,
            sizeEase: easeOutBack,
            alphaEase: easeInOutCubic,
          },
          target.node.position,
        ),
      );
    }

    this.syncFrame();
    this.prewarm();
  }

  fire(): void {
    if (this.projectile.flying) return;
    this.tank.muzzlePosition(this.muzzle);
    this.tank.aimDirection(this.direction);
    this.projectile.launch(this.muzzle, this.direction, FORCE_SPEEDS[this.tank.forceLevel - 1]);
    this.muzzleSmoke.emit(12, this.muzzle, this.direction);
    this.muzzleFlash.emit(6, this.muzzle, this.direction);
  }

  triggerExplosion(): void {
    this.tank.forwardDirection(this.direction);
    vec3.set(
      this.burstOrigin,
      this.tank.x + this.direction[0] * 8,
      2.2,
      this.tank.z + this.direction[2] * 8,
    );
    this.spawnExplosion(this.burstOrigin, true);
  }

  toggleSmoke(): void {
    this.smokeEnabled = !this.smokeEnabled;
    for (const emitter of this.ambientSmoke) emitter.active = this.smokeEnabled;
  }

  toggleVortex(): void {
    this.vortexEnabled = !this.vortexEnabled;
  }

  toggleTrails(): void {
    this.trailsEnabled = !this.trailsEnabled;
  }

  reset(): void {
    this.score = 0;
    this.tank.reset();
    this.projectile.reset();
    this.camera.reset();
    for (const target of this.targets) target.reset();
    this.smokeEnabled = true;
    this.trailsEnabled = true;
    this.vortexEnabled = true;
    for (const emitter of this.ambientSmoke) emitter.active = true;
    for (const emitter of this.vortexEmitters) emitter.active = true;
    this.particles.reset();
    this.syncFrame();
    this.prewarm();
  }

  update(dt: number): void {
    this.tank.update(dt, this.obstacles);
    for (const target of this.targets) target.update(dt);
    this.root.updateWorld(null);

    const result = this.projectile.update(dt, this.targets, this.obstacles);
    this.score += result.points;
    if (result.hit !== 'none') {
      this.spawnExplosion(this.projectile.node.position, result.hit === 'target');
    }

    this.syncFrame(dt);

    for (let i = 0; i < this.targets.length; i++) {
      this.vortexEmitters[i].active = this.vortexEnabled && this.targets[i].alive;
    }

    this.projectileTrail.active = this.trailsEnabled && this.projectile.flying;
    if (this.projectileTrail.active) {
      vec3.copy(this.projectileTrail.position, this.projectile.node.position);
    }

    this.tankTrail.active = this.trailsEnabled && this.tank.isMoving();
    if (this.tankTrail.active) {
      this.tank.exhaustPosition(this.exhaust);
      vec3.copy(this.tankTrail.position, this.exhaust);
    }

    this.particles.update(dt);
  }

  draw(gl: WebGL2RenderingContext, ff: FixedFunction): void {
    this.camera.apply(ff);
    this.skybox.draw(gl, ff, this.camera.eye);
    this.root.draw(gl, ff, true);
    this.billboards.draw(gl, ff);
    this.particles.draw(gl, ff, this.camera.view, this.camera.eye);
    this.hud.draw(gl, ff);
  }

  private spawnExplosion(origin: ReadonlyVec3, large: boolean): void {
    this.explosionSparks.emit(large ? 36 : 16, origin);
    this.explosionCore.emit(large ? 8 : 4, origin);
    this.explosionSmoke.emit(large ? 14 : 8, origin);
  }

  private prewarm(): void {
    for (let i = 0; i < 30; i++) {
      this.particles.update(0.1);
    }
  }

  private syncFrame(dt = 0): void {
    this.root.updateWorld(null);
    this.camera.update(this.tank, dt);
    this.projectile.node.visible = this.projectile.flying || !this.camera.isFirstPerson;
    if (!this.projectile.flying) this.projectile.follow(this.tank.muzzlePosition(this.muzzle));
    this.projectile.node.updateWorld(this.root.world);
    this.billboards.update(this.camera.eye);
    this.hud.update(
      this.camera.label,
      this.score,
      this.tank.forceLevel,
      this.camera.isFirstPerson && !this.camera.isTransitioning,
    );
  }
}
