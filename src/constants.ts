import type { RGBA } from './vendor/ff/ff';

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;

export const STRIDE_BYTES = 8 * 4;
export const NORMAL_OFFSET_BYTES = 3 * 4;
export const UV_OFFSET_BYTES = 6 * 4;

const DEG = Math.PI / 180;

export const WHITE: RGBA = [1, 1, 1, 1];
export const BLACK_EMISSIVE: RGBA = [0, 0, 0, 1];
export const SKY_COLOR: RGBA = [0.47, 0.74, 0.92, 1];

export const CAMERA_FOV = Math.PI / 4;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 260;

export const CAMERA_LABELS = ['3RD PERSON', 'TOP DOWN', '1ST PERSON'] as const;

export const THIRD_PERSON_DISTANCE = 13;
export const THIRD_PERSON_HEIGHT = 6.5;
export const THIRD_PERSON_LOOK_AHEAD = 10;
export const THIRD_PERSON_LOOK_Y = 1.8;
export const TOP_DOWN_HEIGHT = 42;
export const FIRST_PERSON_OFFSET = 0.28;

export const SKYBOX_SIZE = 180;
export const SKYBOX_ATLAS_WIDTH = 1024;
export const SKYBOX_ATLAS_HEIGHT = 768;

export const ARENA_HALF_X = 32;
export const ARENA_HALF_Z = 32;

export const GROUND = {
  size: [64, 0.2, 64] as const,
  position: [0, -0.1, 0] as const,
  uvScale: [12, 12] as const,
};

export const TANK_START = [0, 0, 18] as const;
export const TANK_MOVE_SPEED = 10;
export const TANK_MOVE_ACCEL = 38;
export const TANK_TURN_SPEED = 110 * DEG;
export const TANK_TURN_ACCEL = 520 * DEG;
export const TURRET_TURN_SPEED = 110 * DEG;
export const TURRET_TURN_ACCEL = 520 * DEG;

export const ELEVATION_MIN = 5 * DEG;
export const ELEVATION_MAX = 80 * DEG;
export const ELEVATION_START = 28 * DEG;
export const ELEVATION_SPEED = 50 * DEG;
export const ELEVATION_ACCEL = 400 * DEG;

export const FORCE_LEVELS = 3;
export const FORCE_SPEEDS = [16, 22, 29] as const;

export const GRAVITY = 9.8;
export const PHYSICS_STEP = 1 / 120;

export const PROJECTILE_RADIUS = 0.3;
export const PROJECTILE_COLOR: RGBA = [0.1, 0.1, 0.12, 1];

export const TANK_TINTS: readonly RGBA[] = [
  [0.34, 0.62, 0.96, 1],
  [0.48, 0.74, 0.38, 1],
  [0.92, 0.34, 0.32, 1],
  [0.95, 0.8, 0.28, 1],
  [0.28, 0.82, 0.78, 1],
  [0.86, 0.88, 0.92, 1],
];

export const TANK_COLORS = {
  barrel: [0.22, 0.23, 0.25, 1] as RGBA,
  muzzle: [0.1, 0.1, 0.12, 1] as RGBA,
  barOn: [0.35, 1, 0.2, 1] as RGBA,
  barOff: [0.05, 0.28, 0.08, 1] as RGBA,
};

export const TANK_DIMENSIONS = {
  bodySize: [1.8, 0.9, 2.4] as const,
  bodyY: 0.45,
  domeSize: [1.3, 0.9, 1.3] as const,
  barrelLength: 2.4,
  barrelDiameter: 0.36,
  muzzleSize: [0.5, 0.25, 0.5] as const,
  barSize: [1.2, 0.16, 0.04] as const,
  barStep: 0.23,
  collisionHalf: [1.25, 0.9, 1.25] as const,
};

export interface ObstacleSpec {
  readonly kind: 'wall' | 'crate';
  readonly position: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly uvScale: readonly [number, number];
}

export const OBSTACLES: readonly ObstacleSpec[] = [
  { kind: 'wall', position: [-11, 1.4, 4], size: [8, 2.8, 1.6], uvScale: [2.5, 1] },
  { kind: 'wall', position: [12, 1.4, -2], size: [1.6, 2.8, 9], uvScale: [3, 1] },
  { kind: 'wall', position: [-2, 1.4, -14], size: [9, 2.8, 1.6], uvScale: [3, 1] },
  { kind: 'crate', position: [-16, 1.1, -10], size: [2.2, 2.2, 2.2], uvScale: [1, 1] },
  { kind: 'crate', position: [6, 1.1, 8], size: [2.2, 2.2, 2.2], uvScale: [1, 1] },
  { kind: 'crate', position: [8.4, 1.1, 8], size: [2.2, 2.2, 2.2], uvScale: [1, 1] },
  { kind: 'crate', position: [16, 1.1, -15], size: [2.4, 2.4, 2.4], uvScale: [1, 1] },
  { kind: 'crate', position: [-19, 1.1, 14], size: [2.2, 2.2, 2.2], uvScale: [1, 1] },
];

export const TARGET_RADIUS = 1.25;
export const TARGET_POINTS = 100;
export const TARGET_SPIN_SPEED = 0.7;
export const TARGET_POSITIONS: readonly (readonly [number, number, number])[] = [
  [-9, 3.6, -4],
  [9, 4.4, -10],
  [0, 5.2, -22],
  [-19, 3.8, -19],
  [20, 4.2, 4],
];

export const BUSH_ASPECT = 53 / 42;
export const BUSH_HEIGHT = 2.1;
export const BUSH_GRID_STEP = 4;
export const BUSH_NOISE_SCALE = 0.09;
export const BUSH_NOISE_THRESHOLD = 0.24;
export const BUSH_MARGIN = 3;
export const BUSH_OBSTACLE_PAD = 1.4;
export const BUSH_SPAWN_CLEARANCE = 5;

export const FONT_ATLAS = {
  width: 145,
  height: 1412,
  cellW: 8,
  cellH: 16,
  pitchX: 9,
  pitchY: 17,
  border: 1,
  cols: 16,
  firstCode: 32,
  spacing: 1,
} as const;

export const HUD = {
  margin: 16,
  panelHeight: 46,
  panelPadX: 16,
  textScale: 2,
  panelColor: [0.08, 0.1, 0.15, 0.72] as RGBA,
  textColor: [0.97, 0.98, 1, 1] as RGBA,
  accentColor: [0.98, 0.84, 0.34, 1] as RGBA,
  barWidth: 22,
  barHeight: 20,
  barGap: 6,
  barOff: [0.22, 0.25, 0.32, 0.9] as RGBA,
  barColors: [
    [0.32, 0.88, 0.42, 1] as RGBA,
    [0.98, 0.76, 0.24, 1] as RGBA,
    [0.94, 0.32, 0.26, 1] as RGBA,
  ] as readonly RGBA[],
  crosshairSize: 56,
} as const;

export const CAMERA_TRANSITION_DURATION = 0.45;
export const SMOKE_VENTS: readonly (readonly [number, number, number])[] = [
  [-16, 2.2, -10],
  [16, 2.4, -15],
  [6, 2.2, 8],
];
