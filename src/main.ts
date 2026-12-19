import './style.css';
import { createFixedFunction, LIGHTING, type FixedFunction } from './vendor/ff/ff';
import { CANVAS_HEIGHT, CANVAS_WIDTH, SKY_COLOR } from './constants';
import { Input } from './input';
import { Scene } from './scene';
import { loadTextures } from './texture';

const MAX_DT = 0.1;

function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL2 is not available.');
  return gl;
}

function setupState(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...SKY_COLOR);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
}

function setupLight(ff: FixedFunction): void {
  ff.enable(LIGHTING);
  ff.setGlobalAmbient([0.38, 0.38, 0.38, 1]);
  ff.setLight(0, { position: [0.5, 1, 0.6, 0], diffuse: [0.95, 0.94, 0.9, 1] });
  ff.enableLight(0);
}

async function run(canvas: HTMLCanvasElement): Promise<void> {
  const gl = getContext(canvas);
  const ff = createFixedFunction(gl);
  const input = new Input(window);

  setupState(gl, canvas);
  setupLight(ff);

  const textures = await loadTextures(gl);
  const scene = new Scene(gl, ff, textures);
  const forceKeys = ['Digit1', 'Digit2', 'Digit3'];

  function processInput(): void {
    const drive = Number(input.isDown('KeyW')) - Number(input.isDown('KeyS'));
    const turn = Number(input.isDown('KeyA')) - Number(input.isDown('KeyD'));
    const turret = Number(input.isDown('ArrowLeft')) - Number(input.isDown('ArrowRight'));
    const aim = Number(input.isDown('ArrowUp')) - Number(input.isDown('ArrowDown'));
    scene.tank.setIntent(drive, turn, turret, aim);

    forceKeys.forEach((key, i) => {
      if (input.wasPressed(key)) scene.tank.setForceLevel(i + 1);
    });
    if (input.wasPressed('Space')) scene.fire();
    if (input.wasPressed('KeyF')) scene.tank.cycleForceLevel();
    if (input.wasPressed('KeyC')) scene.camera.cycle();
    if (input.wasPressed('KeyV')) scene.tank.cycleColor();
    if (input.wasPressed('KeyE')) scene.triggerExplosion();
    if (input.wasPressed('KeyG')) scene.toggleSmoke();
    if (input.wasPressed('KeyO')) scene.toggleVortex();
    if (input.wasPressed('KeyT')) scene.toggleTrails();
    if (input.wasPressed('KeyR')) scene.reset();

    input.endFrame();
  }

  function update(dt: number): void {
    scene.update(dt);
  }

  function render(): void {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    scene.draw(gl, ff);
  }

  let last: number | null = null;
  function frame(now: number): void {
    if (last === null) last = now;
    const dt = Math.min((now - last) / 1000, MAX_DT);
    last = now;
    processInput();
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const canvas = document.createElement('canvas');
document.getElementById('stage')!.append(canvas);
run(canvas).catch(console.error);
