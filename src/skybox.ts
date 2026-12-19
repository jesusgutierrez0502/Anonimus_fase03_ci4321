import { mat3, mat4, type ReadonlyVec3 } from 'gl-matrix';
import { LIGHTING, TEXTURE_2D, TEXTURE_UNIT, type FixedFunction } from './vendor/ff/ff';
import { SKYBOX_SIZE, WHITE } from './constants';
import type { Mesh } from './mesh';

const IDENTITY3 = mat3.create();

export class Skybox {
  private readonly model = mat4.create();

  constructor(
    private readonly mesh: Mesh,
    private readonly texture: WebGLTexture,
  ) {}

  draw(gl: WebGL2RenderingContext, ff: FixedFunction, cameraEye: ReadonlyVec3): void {
    gl.depthMask(false);
    ff.disable(LIGHTING);
    ff.enable(TEXTURE_2D);
    ff.setTextureMatrix(IDENTITY3);
    ff.setColor(WHITE);

    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);

    mat4.fromTranslation(this.model, cameraEye);
    mat4.scale(this.model, this.model, [SKYBOX_SIZE, SKYBOX_SIZE, SKYBOX_SIZE]);
    ff.setModelMatrix(this.model);
    this.mesh.draw();

    ff.disable(TEXTURE_2D);
    ff.enable(LIGHTING);
    gl.depthMask(true);
  }
}
