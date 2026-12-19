export type EasingFn = (t: number) => number;

export function easeInOutCubic(t: number): number {
  if (t < 0.5) return 4 * t * t * t;
  const k = -2 * t + 2;
  return 1 - (k * k * k) / 2;
}

export function easeOutExpo(t: number): number {
  if (t >= 1) return 1;
  return 1 - Math.pow(2, -10 * t);
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const k = t - 1;
  return 1 + c3 * k * k * k + c1 * k * k;
}
