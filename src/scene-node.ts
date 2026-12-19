import { mat3, mat4, vec3, type ReadonlyVec3 } from 'gl-matrix';
import { TEXTURE_2D, TEXTURE_UNIT, type FixedFunction, type RGBA } from './vendor/ff/ff';
import { BLACK_EMISSIVE, WHITE } from './constants';
import type { Mesh } from './mesh';

export interface SceneNodeOptions {
  mesh?: Mesh;
  texture?: WebGLTexture;
  color?: RGBA;
  emissive?: RGBA;
  position?: ReadonlyVec3;
  rotation?: ReadonlyVec3;
  size?: ReadonlyVec3;
  uvScale?: readonly [number, number];
  uvOffset?: readonly [number, number];
}

export class SceneNode {
  readonly position = vec3.create();
  readonly rotation = vec3.create();
  readonly size = vec3.fromValues(1, 1, 1);
  readonly local = mat4.create();
  readonly world = mat4.create();
  readonly children: SceneNode[] = [];
  readonly uvScale: [number, number] = [1, 1];
  readonly uvOffset: [number, number] = [0, 0];
  mesh: Mesh | null;
  texture: WebGLTexture | null;
  color: RGBA;
  emissive: RGBA | null;
  visible = true;

  private readonly shapeMatrix = mat4.create();
  private readonly normalMatrix = mat3.create();
  private readonly texMatrix = mat3.create();

  constructor(options: SceneNodeOptions = {}) {
    this.mesh = options.mesh ?? null;
    this.texture = options.texture ?? null;
    this.color = options.color ?? WHITE;
    this.emissive = options.emissive ?? null;
    if (options.position) vec3.copy(this.position, options.position);
    if (options.rotation) vec3.copy(this.rotation, options.rotation);
    if (options.size) vec3.copy(this.size, options.size);
    if (options.uvScale) {
      this.uvScale[0] = options.uvScale[0];
      this.uvScale[1] = options.uvScale[1];
    }
    if (options.uvOffset) {
      this.uvOffset[0] = options.uvOffset[0];
      this.uvOffset[1] = options.uvOffset[1];
    }
  }

  add(child: SceneNode): SceneNode {
    this.children.push(child);
    return child;
  }

  updateWorld(parentWorld: mat4 | null): void {
    mat4.fromTranslation(this.local, this.position);
    mat4.rotateY(this.local, this.local, this.rotation[1]);
    mat4.rotateX(this.local, this.local, this.rotation[0]);
    mat4.rotateZ(this.local, this.local, this.rotation[2]);

    if (parentWorld) mat4.multiply(this.world, parentWorld, this.local);
    else mat4.copy(this.world, this.local);

    for (const child of this.children) child.updateWorld(this.world);
  }

  draw(gl: WebGL2RenderingContext, ff: FixedFunction, lit = true): void {
    if (!this.visible) return;

    if (this.mesh) {
      mat4.scale(this.shapeMatrix, this.world, this.size);
      ff.setModelMatrix(this.shapeMatrix);

      if (lit) {
        ff.setMaterial({
          ambient: this.color,
          diffuse: this.color,
          emissive: this.emissive ?? BLACK_EMISSIVE,
        });
        ff.setNormalMatrix(mat3.normalFromMat4(this.normalMatrix, this.shapeMatrix)!);
      } else {
        ff.setColor(this.color);
      }

      if (this.texture) {
        gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        ff.enable(TEXTURE_2D);
        mat3.fromTranslation(this.texMatrix, this.uvOffset);
        mat3.scale(this.texMatrix, this.texMatrix, this.uvScale);
        ff.setTextureMatrix(this.texMatrix);
      } else {
        ff.disable(TEXTURE_2D);
      }

      this.mesh.draw();
    }

    for (const child of this.children) child.draw(gl, ff, lit);
  }
}
