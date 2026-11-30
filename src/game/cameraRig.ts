/**
 * Pure auto-framing math for the battle camera.
 *
 * The arena is a fixed 1280x720 world; when fighters crowd together the
 * camera zooms in so the action stays readable, then pulls back as they
 * separate. All values are clamped so the view never leaves the arena.
 * No Phaser dependency — verified headlessly in tests/combat-sim.mjs.
 */

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const MAX_ZOOM = 1.35;

/** Horizontal breathing room around the two fighters, in world pixels. */
const PADDING = 520;

export function frameTargets(x1: number, x2: number) {
  const distance = Math.abs(x1 - x2);
  const zoom = Math.min(MAX_ZOOM, Math.max(1, VIEW_W / (distance + PADDING)));
  return { zoom, centerX: (x1 + x2) / 2, centerY: VIEW_H / 2 };
}

/** Top-left scroll that keeps the camera view inside the arena. */
export function clampScroll(centerX: number, zoom: number): number {
  const half = VIEW_W / zoom / 2;
  const max = VIEW_W - 2 * half;
  return Math.min(max, Math.max(0, centerX - half));
}

/** Frame-rate-independent exponential smoothing factor. */
export function smoothFactor(rate: number, deltaMs: number): number {
  return 1 - Math.exp(-rate * deltaMs / 1000);
}
