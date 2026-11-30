/**
 * Pure feedback math for impact juice.
 *
 * Kept separate from Phaser so the rules are testable without a browser.
 * Nothing here touches the simulation: tiers only choose how a confirmed
 * event is presented.
 */

/** Impact strength: small = ticks, medium = normal hits, large = heavies and supers. */
export type JuiceTier = "small" | "medium" | "large";

const HIT_STOP_MS: Record<JuiceTier, number> = {
  small: 0,
  medium: 52,
  large: 90,
};

const TRAUMA: Record<JuiceTier, number> = {
  small: 0.12,
  medium: 0.4,
  large: 0.85,
};

/**
 * Choose the feedback tier for a confirmed hit. Blocked hits tick; heavies and supers punch.
 *
 * @param damage - Damage already applied, after scaling
 * @param heavy - True for high-damage moves and supers
 * @param blocked - True when the defender was guarding
 * @returns The tier whose bundle should play
 */
export function tierForHit(damage: number, heavy: boolean, blocked: boolean): JuiceTier {
  if (blocked) return "small";
  if (heavy || damage >= 10) return "large";
  return "medium";
}

/**
 * Freeze duration for a tier, in milliseconds. Short stops keep input feeling responsive.
 *
 * @param tier - Impact tier
 * @returns Hit-stop duration in ms (0 for small hits)
 */
export function hitStopFor(tier: JuiceTier): number {
  return HIT_STOP_MS[tier];
}

/**
 * Camera trauma added by a tier. Squared by shakeOffset so light hits barely move.
 *
 * @param tier - Impact tier
 * @returns Trauma amount in the range 0..1
 */
export function traumaFor(tier: JuiceTier): number {
  return TRAUMA[tier];
}

/**
 * Merge overlapping freezes by taking the longer one, so a second hit cannot shorten a stop.
 *
 * @param current - Remaining hit-stop in ms
 * @param incoming - New hit-stop in ms
 * @returns The longer of the two durations
 */
export function combineHitStop(current: number, incoming: number): number {
  return Math.max(current, incoming);
}

/**
 * Decay trauma using real time so shake continues while gameplay is frozen.
 *
 * @param trauma - Current trauma in the range 0..1
 * @param realDeltaMs - Unscaled frame time in ms
 * @param [decayPerSecond=1.2] - Trauma lost per real second
 * @returns Decayed trauma, clamped to zero
 */
export function decayTrauma(trauma: number, realDeltaMs: number, decayPerSecond = 1.2): number {
  if (trauma <= 0) return 0;
  return Math.max(0, trauma - (decayPerSecond * realDeltaMs) / 1000);
}

/**
 * Summed sines at unrelated rates — smooth, never a per-frame random buzz.
 * Squaring trauma makes light hits barely move the camera.
 *
 * @param trauma - Current trauma in the range 0..1
 * @param timeMs - Real elapsed time used as the noise phase
 * @param [strength=1] - Player shake-strength multiplier (0 disables shake)
 * @returns Additive camera offset: x/y in pixels and roll in radians
 */
export function shakeOffset(trauma: number, timeMs: number, strength = 1) {
  if (trauma <= 0) return { x: 0, y: 0, roll: 0 };
  const shake = trauma * trauma * strength;
  const t = timeMs / 1000;
  return {
    x: 12 * shake * Math.sin(t * 51),
    y: 8 * shake * Math.sin(t * 69),
    roll: 0.1 * shake * Math.sin(t * 33),
  };
}
