/**
 * Imperative hooks the React layer can call on the live battle scene.
 *
 * BattleScene assigns these in create() when it is ready and clears them on
 * teardown, so callers must treat both functions as optional.
 */
export const battleControl: {
  /** Freeze the simulation and release held inputs */
  pause?: () => void;
  /** Resume the simulation after a pause */
  resume?: () => void;
} = {};
