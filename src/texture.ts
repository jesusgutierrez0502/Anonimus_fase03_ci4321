import { TEXTURE_UNIT } from './vendor/ff/ff';
import bushUrl from './textures/bush.png';
import camoUrl from './textures/camo.png';
import crateUrl from './textures/crate.png';
import crosshairUrl from './textures/crosshair.png';
import floorUrl from './textures/floor.png';
import fontUrl from './textures/font.png';
import particlesUrl from './textures/particles.png';
import skyboxUrl from './textures/skybox.png';
import targetUrl from './textures/target.png';
import wallUrl from './textures/wall.png';

export interface TextureOptions {
  filter?: number;
  wrap?: number;
  mipmap?: boolean;
}

export interface TextureSet {
  floor: WebGLTexture;
  crate: WebGLTexture;
  wall: WebGLTexture;
  camo: WebGLTexture;
  target: WebGLTexture;
  bush: WebGLTexture;
  skybox: WebGLTexture;
  font: WebGLTexture;
  crosshair: WebGLTexture;
  particles: WebGLTexture;
}

export async function loadTexture(
  gl: WebGL2RenderingContext,
  url: string,
  options: TextureOptions = {},
): Promise<WebGLTexture> {
  const image = new Image();
  image.src = url;
  await image.decode();

  const filter = options.filter ?? gl.LINEAR;
  const wrap = options.wrap ?? gl.CLAMP_TO_EDGE;

  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);

  if (options.mipmap) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  }

  return texture;
}

export async function loadTextures(gl: WebGL2RenderingContext): Promise<TextureSet> {
  const [floor, crate, wall, camo, target, bush, skybox, font, crosshair, particles] = await Promise.all([
    loadTexture(gl, floorUrl, { wrap: gl.REPEAT, mipmap: true }),
    loadTexture(gl, crateUrl, { wrap: gl.REPEAT, mipmap: true }),
    loadTexture(gl, wallUrl, { wrap: gl.REPEAT, mipmap: true }),
    loadTexture(gl, camoUrl, { wrap: gl.REPEAT, mipmap: true }),
    loadTexture(gl, targetUrl, { wrap: gl.REPEAT, mipmap: true }),
    loadTexture(gl, bushUrl, { filter: gl.NEAREST }),
    loadTexture(gl, skyboxUrl, { filter: gl.LINEAR }),
    loadTexture(gl, fontUrl, { filter: gl.NEAREST }),
    loadTexture(gl, crosshairUrl, { filter: gl.LINEAR }),
    loadTexture(gl, particlesUrl, { filter: gl.LINEAR }),
  ]);

  return { floor, crate, wall, camo, target, bush, skybox, font, crosshair, particles };
}
