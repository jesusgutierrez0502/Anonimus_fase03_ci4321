import { mat4, vec3 } from 'gl-matrix';
import {
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_LABELS,
  CAMERA_NEAR,
  CAMERA_TRANSITION_DURATION,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FIRST_PERSON_OFFSET,
  THIRD_PERSON_DISTANCE,
  THIRD_PERSON_HEIGHT,
  THIRD_PERSON_LOOK_AHEAD,
  THIRD_PERSON_LOOK_Y,
  TOP_DOWN_HEIGHT,
} from './constants';
import { easeInOutCubic } from './easing';
import type { Tank } from './tank';
import type { FixedFunction } from './vendor/ff/ff';

export type CameraMode = 0 | 1 | 2;

const UP_Y = vec3.fromValues(0, 1, 0);
const UP_NORTH = vec3.fromValues(0, 0, -1);

export class Camera {
  mode: CameraMode = 0;
  readonly view = mat4.create();
  readonly projection = mat4.perspective(
    mat4.create(),
    CAMERA_FOV,
    CANVAS_WIDTH / CANVAS_HEIGHT,
    CAMERA_NEAR,
    CAMERA_FAR,
  );
  readonly eye = vec3.create();

  private readonly target = vec3.create();
  private readonly up = vec3.clone(UP_Y);
  private readonly fromEye = vec3.create();
  private readonly fromTarget = vec3.create();
  private readonly fromUp = vec3.clone(UP_Y);
  private readonly desiredEye = vec3.create();
  private readonly desiredTarget = vec3.create();
  private readonly desiredUp = vec3.clone(UP_Y);
  private readonly forward = vec3.create();
  private readonly muzzle = vec3.create();
  private transition = 1;

  get label(): string {
    return CAMERA_LABELS[this.mode];
  }

  get isFirstPerson(): boolean {
    return this.mode === 2;
  }

  get isTransitioning(): boolean {
    return this.transition < 1;
  }

  cycle(): void {
    vec3.copy(this.fromEye, this.eye);
    vec3.copy(this.fromTarget, this.target);
    vec3.copy(this.fromUp, this.up);
    this.transition = 0;
    this.mode = ((this.mode + 1) % CAMERA_LABELS.length) as CameraMode;
  }

  reset(): void {
    this.mode = 0;
    this.transition = 1;
  }

  update(tank: Tank, dt = 0): void {
    if (this.mode === 0) {
      tank.forwardDirection(this.forward);
      vec3.set(
        this.desiredEye,
        tank.x - this.forward[0] * THIRD_PERSON_DISTANCE,
        THIRD_PERSON_HEIGHT,
        tank.z - this.forward[2] * THIRD_PERSON_DISTANCE,
      );
      vec3.set(
        this.desiredTarget,
        tank.x + this.forward[0] * THIRD_PERSON_LOOK_AHEAD,
        THIRD_PERSON_LOOK_Y,
        tank.z + this.forward[2] * THIRD_PERSON_LOOK_AHEAD,
      );
      vec3.copy(this.desiredUp, UP_Y);
    } else if (this.mode === 1) {
      vec3.set(this.desiredEye, tank.x, TOP_DOWN_HEIGHT, tank.z);
      vec3.set(this.desiredTarget, tank.x, 0, tank.z);
      vec3.copy(this.desiredUp, UP_NORTH);
    } else {
      tank.muzzlePosition(this.muzzle);
      tank.aimDirection(this.forward);
      vec3.scaleAndAdd(this.desiredEye, this.muzzle, this.forward, FIRST_PERSON_OFFSET);
      vec3.scaleAndAdd(this.desiredTarget, this.desiredEye, this.forward, 10);
      vec3.copy(this.desiredUp, UP_Y);
    }

    if (this.transition < 1) {
      this.transition = Math.min(1, this.transition + dt / CAMERA_TRANSITION_DURATION);
      const k = easeInOutCubic(this.transition);
      vec3.lerp(this.eye, this.fromEye, this.desiredEye, k);
      vec3.lerp(this.target, this.fromTarget, this.desiredTarget, k);
      vec3.lerp(this.up, this.fromUp, this.desiredUp, k);
      vec3.normalize(this.up, this.up);
    } else {
      vec3.copy(this.eye, this.desiredEye);
      vec3.copy(this.target, this.desiredTarget);
      vec3.copy(this.up, this.desiredUp);
    }

    mat4.lookAt(this.view, this.eye, this.target, this.up);
  }

  apply(ff: FixedFunction): void {
    ff.setViewMatrix(this.view);
    ff.setProjectionMatrix(this.projection);
  }
}
