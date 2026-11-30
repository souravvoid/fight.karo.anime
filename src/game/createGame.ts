import Phaser from "phaser";
import { BattleScene } from "./BattleScene";
import type { MatchConfig, Settings } from "../types/game";

/**
 * Boot a Phaser battle into the given DOM element.
 *
 * The match config and settings are stored in the game registry, where BattleScene
 * reads them on create. Audio is disabled here: all sound is synthesised by services/audio.
 *
 * @param container - Element that receives the Phaser canvas
 * @param match - Fighters, arena and difficulty for this match
 * @param settings - Audio and motion preferences
 * @returns The live Phaser game, which the caller must destroy on unmount
 *
 * @example
 * ```typescript
 * const game = createBattle(host, config, settings);
 * // later, on unmount:
 * game.destroy(true);
 * ```
 */
export function createBattle(container: HTMLElement, match: MatchConfig, settings: Settings): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: 1280,
    height: 720,
    backgroundColor: "#09090F",
    banner: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 720,
    },
    render: {
      antialias: true,
      powerPreference: "high-performance",
    },
    audio: { noAudio: true },
    scene: [BattleScene],
  });

  game.registry.set("match", match);
  game.registry.set("settings", settings);
  return game;
}
