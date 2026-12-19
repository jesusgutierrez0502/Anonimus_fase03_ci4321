import { mat3, mat4, vec3, type ReadonlyMat4, type ReadonlyVec3 } from 'gl-matrix';
import { WHITE } from './constants';
import type { EasingFn } from './easing';
import {
  ATTRIB,
  LIGHTING,
  TEXTURE_2D,
  TEXTURE_UNIT,
  type FixedFunction,
  type RGBA,
} from './vendor/ff/ff';

export type BlendMode = 'alpha' | 'additive';
export type EmitterShape = 'point' | 'sphere' | 'box';
export type ParticleSprite = 'smoke' | 'spark' | 'soft' | 'drop';

const IDENTITY3 = mat3.create();
const IDENTITY4 = mat4.create();
const MAX_BATCH = 1500;
const FLOATS_PER_VERTEX = 9;
const STRIDE_BYTES = FLOATS_PER_VERTEX * 4;
const COLOR_OFFSET_BYTES = 3 * 4;
const UV_OFFSET_BYTES = 7 * 4;
const UV_INSET = 1 / 256;

const SPRITE_UVS: Record<ParticleSprite, readonly [number, number, number, number]> = {
  smoke: [UV_INSET, 0.5 + UV_INSET, 0.5 - UV_INSET, 1 - UV_INSET],
  spark: [0.5 + UV_INSET, 0.5 + UV_INSET, 1 - UV_INSET, 1 - UV_INSET],
  soft: [UV_INSET, UV_INSET, 0.5 - UV_INSET, 0.5 - UV_INSET],
  drop: [0.5 + UV_INSET, UV_INSET, 1 - UV_INSET, 0.5 - UV_INSET],
};

export interface ParticleEmitterConfig {
  readonly sprite: ParticleSprite;
  readonly blend: BlendMode;
  readonly maxParticles: number;
  readonly rate: number;
  readonly shape: EmitterShape;
  readonly boxHalf?: readonly [number, number, number];
  readonly sphereRadius?: number;
  readonly lifeMin: number;
  readonly lifeMax: number;
  readonly speedMin: number;
  readonly speedMax: number;
  readonly direction?: readonly [number, number, number];
  readonly spread: number;
  readonly gravity: number;
  readonly drag: number;
  readonly wind?: readonly [number, number, number];
  readonly swayAmplitude?: number;
  readonly swayFrequency?: number;
  readonly startSizeMin: number;
  readonly startSizeMax: number;
  readonly endSizeScale: number;
  readonly spinMin: number;
  readonly spinMax: number;
  readonly startColor: RGBA;
  readonly endColor: RGBA;
  readonly aspect?: number;
  readonly fadeIn?: number;
  readonly killOnGround?: boolean;
  readonly randomRotation?: boolean;
  readonly attractStrength?: number;
  readonly swirlStrength?: number;
  readonly sizeEase?: EasingFn;
  readonly alphaEase?: EasingFn;
}

interface Particle {
  readonly config: ParticleEmitterConfig;
  alive: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  startSize: number;
  rotation: number;
  spin: number;
  phase: number;
  distSq: number;
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class ParticleEmitter {
  readonly position = vec3.create();
  readonly config: ParticleEmitterConfig;
  readonly pool: Particle[] = [];
  active = true;

  private accumulator = 0;
  private cursor = 0;
  private readonly dir = vec3.create();
  private readonly tangent = vec3.create();
  private readonly bitangent = vec3.create();
  private readonly upHelper = vec3.create();

  constructor(config: ParticleEmitterConfig, position?: ReadonlyVec3) {
    this.config = config;
    if (position) vec3.copy(this.position, position);

    for (let i = 0; i < config.maxParticles; i++) {
      this.pool.push({
        config,
        alive: false,
        age: 0,
        life: 1,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        startSize: 1,
        rotation: 0,
        spin: 0,
        phase: 0,
        distSq: 0,
      });
    }
  }

  emit(count: number, origin?: ReadonlyVec3, dirOverride?: ReadonlyVec3): void {
    const ox = origin ? origin[0] : this.position[0];
    const oy = origin ? origin[1] : this.position[1];
    const oz = origin ? origin[2] : this.position[2];

    for (let i = 0; i < count; i++) {
      this.spawnOne(ox, oy, oz, dirOverride);
    }
  }

  update(dt: number): void {
    if (this.active && this.config.rate > 0) {
      this.accumulator += dt * this.config.rate;
      const toSpawn = Math.floor(this.accumulator);
      if (toSpawn > 0) {
        this.accumulator -= toSpawn;
        this.emit(toSpawn);
      }
    } else {
      this.accumulator = 0;
    }

    const {
      gravity,
      drag,
      wind,
      swayAmplitude = 0,
      swayFrequency = 0,
      killOnGround = false,
      attractStrength = 0,
      swirlStrength = 0,
    } = this.config;
    const damp = Math.max(0, 1 - drag * dt);
    const wx = wind ? wind[0] : 0;
    const wy = wind ? wind[1] : 0;
    const wz = wind ? wind[2] : 0;
    const cx = this.position[0];
    const cy = this.position[1];
    const cz = this.position[2];

    for (const p of this.pool) {
      if (!p.alive) continue;

      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        continue;
      }

      if (attractStrength !== 0 || swirlStrength !== 0) {
        const dx = cx - p.x;
        const dy = cy - p.y;
        const dz = cz - p.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 1e-4 && attractStrength !== 0) {
          const pull = (attractStrength * dt) / dist;
          p.vx += dx * pull;
          p.vy += dy * pull;
          p.vz += dz * pull;
        }
        const horDist = Math.hypot(dx, dz);
        if (horDist > 1e-4 && swirlStrength !== 0) {
          const tang = (swirlStrength * dt) / horDist;
          p.vx -= dz * tang;
          p.vz += dx * tang;
        }
      }

      p.vy += gravity * dt;
      p.vx = (p.vx + wx * dt) * damp;
      p.vy = (p.vy + wy * dt) * damp;
      p.vz = (p.vz + wz * dt) * damp;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if (swayAmplitude > 0) {
        const sway = Math.sin(p.age * swayFrequency + p.phase) * swayAmplitude * dt;
        p.x += sway;
        p.z += Math.cos(p.age * swayFrequency + p.phase) * swayAmplitude * 0.5 * dt;
      }

      if (p.y <= 0.04) {
        if (killOnGround) {
          p.alive = false;
          continue;
        }
        p.y = 0.04;
        if (p.vy < 0) p.vy = -p.vy * 0.25;
      }

      p.rotation += p.spin * dt;
    }
  }

  clear(): void {
    this.accumulator = 0;
    for (const p of this.pool) p.alive = false;
  }

  private allocateSlot(): Particle {
    const len = this.pool.length;
    for (let i = 0; i < len; i++) {
      const idx = (this.cursor + i) % len;
      if (!this.pool[idx].alive) {
        this.cursor = (idx + 1) % len;
        return this.pool[idx];
      }
    }
    const slot = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % len;
    return slot;
  }

  private spawnOne(ox: number, oy: number, oz: number, dirOverride?: ReadonlyVec3): void {
    const c = this.config;
    const p = this.allocateSlot();

    p.alive = true;
    p.age = 0;
    p.life = randomRange(c.lifeMin, c.lifeMax);
    p.startSize = randomRange(c.startSizeMin, c.startSizeMax);
    p.rotation = c.randomRotation === false ? 0 : Math.random() * Math.PI * 2;
    p.spin = randomRange(c.spinMin, c.spinMax);
    p.phase = Math.random() * Math.PI * 2;

    if (c.shape === 'box' && c.boxHalf) {
      p.x = ox + randomRange(-c.boxHalf[0], c.boxHalf[0]);
      p.y = oy + randomRange(-c.boxHalf[1], c.boxHalf[1]);
      p.z = oz + randomRange(-c.boxHalf[2], c.boxHalf[2]);
    } else if (c.shape === 'sphere') {
      const r = (c.sphereRadius ?? 0.5) * Math.cbrt(Math.random());
      const z = randomRange(-1, 1);
      const phi = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - z * z);
      p.x = ox + r * s * Math.cos(phi);
      p.y = oy + r * z;
      p.z = oz + r * s * Math.sin(phi);
    } else {
      p.x = ox;
      p.y = oy;
      p.z = oz;
    }

    const baseDir = dirOverride ?? c.direction;
    if (baseDir) {
      vec3.normalize(this.dir, baseDir);
      if (Math.abs(this.dir[1]) < 0.99) vec3.set(this.upHelper, 0, 1, 0);
      else vec3.set(this.upHelper, 1, 0, 0);

      vec3.cross(this.tangent, this.upHelper, this.dir);
      vec3.normalize(this.tangent, this.tangent);
      vec3.cross(this.bitangent, this.dir, this.tangent);

      const cosMax = Math.cos(c.spread);
      const cosTheta = cosMax + Math.random() * (1 - cosMax);
      const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
      const phi = Math.random() * Math.PI * 2;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);

      const dx =
        this.dir[0] * cosTheta + (this.tangent[0] * cosPhi + this.bitangent[0] * sinPhi) * sinTheta;
      const dy =
        this.dir[1] * cosTheta + (this.tangent[1] * cosPhi + this.bitangent[1] * sinPhi) * sinTheta;
      const dz =
        this.dir[2] * cosTheta + (this.tangent[2] * cosPhi + this.bitangent[2] * sinPhi) * sinTheta;

      const speed = randomRange(c.speedMin, c.speedMax);
      p.vx = dx * speed;
      p.vy = dy * speed;
      p.vz = dz * speed;
    } else {
      const z = randomRange(-1, 1);
      const phi = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - z * z);
      const speed = randomRange(c.speedMin, c.speedMax);
      p.vx = s * Math.cos(phi) * speed;
      p.vy = z * speed;
      p.vz = s * Math.sin(phi) * speed;
    }
  }
}

export class ParticleSystem {
  private readonly emitters: ParticleEmitter[] = [];
  private readonly alphaList: Particle[] = [];
  private readonly additiveList: Particle[] = [];
  private readonly vertices = new Float32Array(MAX_BATCH * 4 * FLOATS_PER_VERTEX);
  private readonly vertexBuffer: WebGLBuffer;
  private readonly vao: WebGLVertexArrayObject;

  constructor(
    gl: WebGL2RenderingContext,
    private readonly ff: FixedFunction,
    private readonly texture: WebGLTexture,
  ) {
    this.vertexBuffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices.byteLength, gl.DYNAMIC_DRAW);

    const indices = new Uint16Array(MAX_BATCH * 6);
    for (let i = 0; i < MAX_BATCH; i++) {
      const v = i * 4;
      const base = i * 6;
      indices[base] = v;
      indices[base + 1] = v + 1;
      indices[base + 2] = v + 2;
      indices[base + 3] = v;
      indices[base + 4] = v + 2;
      indices[base + 5] = v + 3;
    }

    const indexBuffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.enableVertexAttribArray(ATTRIB.POSITION);
    gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
    gl.enableVertexAttribArray(ATTRIB.COLOR);
    gl.vertexAttribPointer(ATTRIB.COLOR, 4, gl.FLOAT, false, STRIDE_BYTES, COLOR_OFFSET_BYTES);
    gl.enableVertexAttribArray(ATTRIB.UV);
    gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bindVertexArray(null);
  }

  add(config: ParticleEmitterConfig, position?: ReadonlyVec3): ParticleEmitter {
    const emitter = new ParticleEmitter(config, position);
    this.emitters.push(emitter);
    return emitter;
  }

  update(dt: number): void {
    for (const emitter of this.emitters) {
      emitter.update(dt);
    }
  }

  reset(): void {
    for (const emitter of this.emitters) {
      emitter.clear();
    }
  }

  draw(
    gl: WebGL2RenderingContext,
    ff: FixedFunction,
    view: ReadonlyMat4,
    cameraEye: ReadonlyVec3,
  ): void {
    this.alphaList.length = 0;
    this.additiveList.length = 0;

    const ex = cameraEye[0];
    const ey = cameraEye[1];
    const ez = cameraEye[2];

    for (const emitter of this.emitters) {
      const isAdditive = emitter.config.blend === 'additive';
      for (const p of emitter.pool) {
        if (!p.alive) continue;
        if (isAdditive) {
          this.additiveList.push(p);
        } else {
          const dx = ex - p.x;
          const dy = ey - p.y;
          const dz = ez - p.z;
          p.distSq = dx * dx + dy * dy + dz * dz;
          this.alphaList.push(p);
        }
      }
    }

    if (this.alphaList.length === 0 && this.additiveList.length === 0) return;

    this.alphaList.sort((a, b) => b.distSq - a.distSq);

    const rx = view[0];
    const ry = view[4];
    const rz = view[8];
    const ux = view[1];
    const uy = view[5];
    const uz = view[9];

    ff.disable(LIGHTING);
    ff.enable(TEXTURE_2D);
    ff.setModelMatrix(IDENTITY4);
    ff.setTextureMatrix(IDENTITY3);
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.bindVertexArray(this.vao);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.depthMask(false);

    if (this.alphaList.length > 0) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.drawBatch(gl, this.alphaList, rx, ry, rz, ux, uy, uz);
    }

    if (this.additiveList.length > 0) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      this.drawBatch(gl, this.additiveList, rx, ry, rz, ux, uy, uz);
    }

    gl.bindVertexArray(null);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.BLEND);
    ff.setColor(WHITE);
    ff.disable(TEXTURE_2D);
    ff.enable(LIGHTING);
  }

  private drawBatch(
    gl: WebGL2RenderingContext,
    list: readonly Particle[],
    rx: number,
    ry: number,
    rz: number,
    ux: number,
    uy: number,
    uz: number,
  ): void {
    const count = Math.min(list.length, MAX_BATCH);
    const v = this.vertices;

    for (let i = 0; i < count; i++) {
      const p = list[i];
      const c = p.config;
      const t = p.age / p.life;
      const sizeT = c.sizeEase ? c.sizeEase(t) : t;
      const alphaT = c.alphaEase ? c.alphaEase(t) : t;
      const halfH = p.startSize * (1 + (c.endSizeScale - 1) * sizeT) * 0.5;
      const halfW = halfH * (c.aspect ?? 1);
      const cos = Math.cos(p.rotation);
      const sin = Math.sin(p.rotation);

      const ax = (rx * cos + ux * sin) * halfW;
      const ay = (ry * cos + uy * sin) * halfW;
      const az = (rz * cos + uz * sin) * halfW;
      const bx = (-rx * sin + ux * cos) * halfH;
      const by = (-ry * sin + uy * cos) * halfH;
      const bz = (-rz * sin + uz * cos) * halfH;

      const fadeIn = c.fadeIn ?? 0;
      const fade = fadeIn > 0 && t < fadeIn ? t / fadeIn : 1;
      const r = lerp(c.startColor[0], c.endColor[0], t);
      const g = lerp(c.startColor[1], c.endColor[1], t);
      const b = lerp(c.startColor[2], c.endColor[2], t);
      const a = lerp(c.startColor[3], c.endColor[3], alphaT) * fade;
      const [u0, v0, u1, v1] = SPRITE_UVS[c.sprite];

      let o = i * 4 * FLOATS_PER_VERTEX;

      v[o] = p.x - ax - bx;
      v[o + 1] = p.y - ay - by;
      v[o + 2] = p.z - az - bz;
      v[o + 3] = r;
      v[o + 4] = g;
      v[o + 5] = b;
      v[o + 6] = a;
      v[o + 7] = u0;
      v[o + 8] = v0;
      o += FLOATS_PER_VERTEX;

      v[o] = p.x + ax - bx;
      v[o + 1] = p.y + ay - by;
      v[o + 2] = p.z + az - bz;
      v[o + 3] = r;
      v[o + 4] = g;
      v[o + 5] = b;
      v[o + 6] = a;
      v[o + 7] = u1;
      v[o + 8] = v0;
      o += FLOATS_PER_VERTEX;

      v[o] = p.x + ax + bx;
      v[o + 1] = p.y + ay + by;
      v[o + 2] = p.z + az + bz;
      v[o + 3] = r;
      v[o + 4] = g;
      v[o + 5] = b;
      v[o + 6] = a;
      v[o + 7] = u1;
      v[o + 8] = v1;
      o += FLOATS_PER_VERTEX;

      v[o] = p.x - ax + bx;
      v[o + 1] = p.y - ay + by;
      v[o + 2] = p.z - az + bz;
      v[o + 3] = r;
      v[o + 4] = g;
      v[o + 5] = b;
      v[o + 6] = a;
      v[o + 7] = u0;
      v[o + 8] = v1;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.subarray(0, count * 4 * FLOATS_PER_VERTEX));
    this.ff.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);
  }
}
