/**
 * Pure feedback math for impact juice.
 *
 * Kept separate from Phaser so the rules are testable without a browser.
 * Nothing here touches the simulation: tiers only choose how a confirmed
 * event is presented.
 */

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

/** Blocked hits tick; heavy hits and supers punch. */
export function tierForHit(damage: number, heavy: boolean, blocked: boolean): JuiceTier {
  if (blocked) return "small";
  if (heavy || damage >= 10) return "large";
  return "medium";
}

export function hitStopFor(tier: JuiceTier): number {
  return HIT_STOP_MS[tier];
}

export function traumaFor(tier: JuiceTier): number {
  return TRAUMA[tier];
}

/** Overlapping impacts extend, never add: only the longest stop owns the freeze. */
export function combineHitStop(current: number, incoming: number): number {
  return Math.max(current, incoming);
}

/** Trauma decays with *real* time so shake keeps decaying during hit-stop. */
export function decayTrauma(trauma: number, realDeltaMs: number, decayPerSecond = 1.2): number {
  if (trauma <= 0) return 0;
  return Math.max(0, trauma - (decayPerSecond * realDeltaMs) / 1000);
}

/**
 * Summed sines at unrelated rates — smooth, never a per-frame random buzz.
 * Squaring trauma makes light hits barely move the camera.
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
