import type { AttackId } from "../types/game";

/** Finite states of the combat FSM. Only one is active per fighter at a time. */
export type FighterState =
  | "idle"
  | "walk"
  | "jump"
  | "crouch"
  | "block"
  | "attack"
  | "hit"
  | "knockdown"
  | "victory"
  | "defeat";

/** Current point in an attack's startup/active/recovery timeline, fed to the rig each frame. */
export interface AttackProgress {
  /** Move being executed */
  id: AttackId;
  /** Fraction (0..1) through startup + active + recovery */
  progress: number;
  /** Current frame-data window */
  phase: "startup" | "active" | "recovery";
}

/** Normalised rig pose. Values are offsets/angles interpolated by FighterRig. */
export interface Pose {
  /** Torso lean, positive toward the facing direction */
  lean: number;
  /** Front arm angle */
  armF: number;
  /** Back arm angle */
  armB: number;
  /** Front leg angle */
  legF: number;
  /** Back leg angle */
  legB: number;
  /** Head tilt */
  headTilt: number;
  /** Vertical body offset */
  bodyY: number;
  /** Stretch factor applied to the lead arm */
  frontStretch: number;
}

/** Rest pose used when no action overrides the fighter's silhouette. */
export const NEUTRAL_POSE: Pose = {
  lean: 0,
  armF: 10,
  armB: -12,
  legF: 7,
  legB: -7,
  headTilt: 0,
  bodyY: 0,
  frontStretch: 1,
};
