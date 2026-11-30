import type { BattleSnapshot, MatchResult } from "../types/game";

type EventMap = {
  snapshot: BattleSnapshot;
  result: MatchResult;
  ready: void;
  pauseRequest: void;
};

type Handler<K extends keyof EventMap> = (payload: EventMap[K]) => void;

/** Tiny typed pub/sub bridge between React (UI) and Phaser (combat). */
class Bus {
  private handlers = new Map<string, Set<(payload: unknown) => void>>();

/**
 * Subscribe to an event.
 *
 * @param event - Event name from EventMap
 * @param handler - Callback receiving the event's typed payload
 * @returns Unsubscribe function; safe to call more than once
 */
  on<K extends keyof EventMap>(event: K, handler: Handler<K>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as (payload: unknown) => void);
    return () => set!.delete(handler as (payload: unknown) => void);
  }

/**
 * Broadcast an event to a snapshot of its current subscribers.
 *
 * @param event - Event name from EventMap
 * @param payload - Typed payload; pass undefined for void events
 */
  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      (handler as Handler<K>)(payload);
    }
  }

/** Drop every subscription; used when the battle unmounts. */
  clear(): void {
    this.handlers.clear();
  }
}

/** Shared event bus. React listens for snapshots/results and emits pause requests. */
export const bus = new Bus();

/** One tick of button state, identical for keyboard and on-screen pad input. */
export interface InputState {
  /** Move left */
  left: boolean;
  /** Move right */
  right: boolean;
  /** Jump */
  up: boolean;
  /** Crouch / block */
  down: boolean;
  /** Light attack */
  punch: boolean;
  /** Heavy attack */
  kick: boolean;
  /** Character's signature special */
  special: boolean;
  /** Close-range throw */
  grab: boolean;
  /** Super, requiring a full meter */
  super: boolean;
}

/**
 * Build an InputState with every button released.
 *
 * @returns A fresh all-false input object
 */
export function blankInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    punch: false,
    kick: false,
    special: false,
    grab: false,
    super: false,
  };
}

function blank(): InputState {
  return blankInput();
}

/** Touch / on-screen pad input, written by React, read by Phaser. */
/**
 * Mutable on-screen pad state, written by React and read by the battle scene.
 * Kept outside the bus to avoid per-frame message allocation.
 */
export const touchInput: InputState = blank();

/**
 * Set one on-screen button, merging keyboard and touch input in the scene.
 *
 * @param key - Button to update
 * @param pressed - True while the pad is held
 */
export function setTouchInput(key: keyof InputState, pressed: boolean): void {
  touchInput[key] = pressed;
}

/** Release every on-screen button, e.g. on pause, blur or unmount. */
export function resetTouchInput(): void {
  Object.assign(touchInput, blank());
}
