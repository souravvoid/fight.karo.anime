/**
 * Renderer-independent geometry helpers.
 *
 * The combat simulation must not depend on Phaser: that keeps the fighting
 * rules testable in plain JavaScript and makes the engine portable.
 */

/**
 * Constrain a value to the inclusive range [min, max].
 *
 * @param value - Value to constrain
 * @param min - Lower bound
 * @param max - Upper bound
 * @returns The original value, or the nearest bound when it is outside the range
 */
export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/** Axis-aligned rectangle in world pixels, used for hit/hurt boxes. */
export interface Box {
  /** Left edge in world pixels */
  x: number;
  /** Top edge in world pixels */
  y: number;
  /** Width in world pixels */
  w: number;
  /** Height in world pixels */
  h: number;
}

/**
 * Check whether two axis-aligned boxes share interior area. Touching edges do not overlap.
 *
 * @param a - First box
 * @param b - Second box
 * @returns True when the boxes intersect
 */
export function boxesOverlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
