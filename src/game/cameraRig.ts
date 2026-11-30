/**
 * Pure auto-framing math for the battle camera.
 *
 * The arena is a fixed 1280x720 world; when fighters crowd together the
 * camera zooms in so the action stays readable, then pulls back as they
 * separate. All values are clamped so the view never leaves the arena.
 * No Phaser dependency — verified headlessly in tests/combat-sim.mjs.
 */

/** Fixed world width of the battle arena, in pixels. */
export const VIEW_W = 1280;
/** Fixed world height of the battle arena, in pixels. */
export const VIEW_H = 720;
/** Cap on auto-framing zoom so close-range action never becomes unreadable. */
export const MAX_ZOOM = 1.35;

/** Horizontal breathing room around the two fighters, in world pixels. */
const PADDING = 520;

/**
 * Compute a zoom and centre that keep both fighters framed, zooming in as they close.
 *
 * @param x1 - World X of the first fighter
 * @param x2 - World X of the second fighter
 * @returns Target zoom (1..MAX_ZOOM), centre X and centre Y
 */
export function frameTargets(x1: number, x2: number) {
  const distance = Math.abs(x1 - x2);
  const zoom = Math.min(MAX_ZOOM, Math.max(1, VIEW_W / (distance + PADDING)));
  return { zoom, centerX: (x1 + x2) / 2, centerY: VIEW_H / 2 };
}

/**
 * Clamp the top-left scroll so the camera view never leaves the arena.
 *
 * @param centerX - Desired horizontal centre in world pixels
 * @param zoom - Current camera zoom
 * @returns Clamped scrollX in world pixels
 */
export function clampScroll(centerX: number, zoom: number): number {
  const half = VIEW_W / zoom / 2;
  const max = VIEW_W - 2 * half;
  return Math.min(max, Math.max(0, centerX - half));
}

/**
 * Exponential smoothing factor equivalent to `1 - exp(-rate * seconds)`.
 * Keeps camera feel identical at 30 and 144 FPS.
 *
 * @param rate - Convergence rate per second (higher is snappier)
 * @param deltaMs - Elapsed real time for this frame
 * @returns Blend factor in the range 0..1
 */
export function smoothFactor(rate: number, deltaMs: number): number {
  return 1 - Math.exp(-rate * deltaMs / 1000);
}
