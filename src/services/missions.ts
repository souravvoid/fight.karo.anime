import { ARENAS } from "../data/arenas";
import { FIGHTER_IDS, FIGHTERS } from "../data/fighters";
import type { MatchResult } from "../types/game";
import { freshDailyStats, todayKey } from "./storage";
import type { DailyStats } from "./storage";

/** One objective shown on the title screen. */
export interface DailyMission {
  /** Stable id for the day, used as a React key and for debugging. */
  id: string;
  /** Player-facing objective text. */
  title: string;
  /** Progress needed to complete it. */
  target: number;
}

/** A mission joined with the player's progress toward it. */
export interface MissionState extends DailyMission {
  /** Clamped progress, 0..target. */
  value: number;
  /** True once value reaches target. */
  done: boolean;
}

interface ChallengeDef {
  id: string;
  title: string;
  target: number;
  value: (stats: DailyStats) => number;
}

/**
 * Rotating third objective. One is picked per day so the board never shows
 * three win-the-match variants at once.
 */
const CHALLENGES: readonly ChallengeDef[] = [
  {
    id: "perfect",
    title: "Win a match without dropping a round",
    target: 1,
    value: (stats) => stats.perfectWins,
  },
  {
    id: "combo",
    title: "Land a 5-hit combo",
    target: 5,
    value: (stats) => stats.bestCombo,
  },
  {
    id: "hard",
    title: "Beat the CPU on Hard",
    target: 1,
    value: (stats) => stats.winsByDifficulty.hard ?? 0,
  },
  {
    id: "rounds",
    title: "Take 3 rounds today",
    target: 3,
    value: (stats) => stats.roundsWon,
  },
  {
    id: "arena-dojo",
    title: `Win in ${ARENAS.dojo.name}`,
    target: 1,
    value: (stats) => stats.winsByArena.dojo ?? 0,
  },
  {
    id: "arena-capital",
    title: `Win in ${ARENAS.capital.name}`,
    target: 1,
    value: (stats) => stats.winsByArena.capital ?? 0,
  },
];

/**
 * Whole-day index for a `YYYY-MM-DD` key.
 *
 * Deterministic for a given calendar date regardless of time zone, so the
 * mission board is stable for everyone and only changes at local midnight.
 *
 * @param dateKey - Day key from {@link todayKey}
 * @returns Day index since the Unix epoch
 */
export function dayNumber(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

/**
 * Build the three objectives for a given day.
 *
 * Slot 1 is a win count, slot 2 names a fighter, slot 3 rotates a challenge,
 * so every board is achievable and no slot is a duplicate.
 *
 * @param dateKey - Day key, usually {@link todayKey}
 * @returns Missions in display order
 */
export function getDailyMissions(dateKey: string): DailyMission[] {
  const day = dayNumber(dateKey);
  const winTarget = 1 + (day % 2);
  const fighter = FIGHTERS[FIGHTER_IDS[day % FIGHTER_IDS.length]];
  const challenge = CHALLENGES[day % CHALLENGES.length];

  return [
    {
      id: `wins-${winTarget}`,
      title: winTarget === 1 ? "Win a match today" : "Win 2 matches today",
      target: winTarget,
    },
    {
      id: `fighter-${fighter.id}`,
      title: `Win a match with ${fighter.name}`,
      target: 1,
    },
    {
      id: `challenge-${challenge.id}`,
      title: challenge.title,
      target: challenge.target,
    },
  ];
}

function missionValue(id: string, stats: DailyStats): number {
  if (id.startsWith("wins-")) return stats.wins;
  if (id.startsWith("fighter-")) return stats.winsByFighter[id.slice("fighter-".length)] ?? 0;
  const challenge = CHALLENGES.find((entry) => id === `challenge-${entry.id}`);
  return challenge ? challenge.value(stats) : 0;
}

/**
 * Join missions with progress, clamping values so a 12-hit combo still shows
 * as a finished 5/5 objective.
 *
 * @param missions - Missions to evaluate
 * @param stats - Today's counters
 * @returns Mission states in the same order
 */
export function missionStates(
  missions: readonly DailyMission[],
  stats: DailyStats,
): MissionState[] {
  return missions.map((mission) => {
    const value = Math.min(missionValue(mission.id, stats), mission.target);
    return { ...mission, value, done: value >= mission.target };
  });
}

/** Board-level totals for the header and the aggregate progress bar. */
export interface DailyProgress {
  done: number;
  total: number;
  /** Integer percentage, 0..100. */
  percent: number;
}

/**
 * Summarise mission completion.
 *
 * @param missions - Evaluated mission states
 * @returns Completed count, total count and rounded percentage
 */
export function dailyProgress(missions: readonly MissionState[]): DailyProgress {
  const total = missions.length;
  const done = missions.filter((mission) => mission.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}

/**
 * Fold a finished match into today's counters.
 *
 * Rolls over automatically if the stored day is stale, so a match started
 * before midnight is still counted against the correct board.
 *
 * @param stats - Existing counters
 * @param result - Result emitted by the battle scene
 * @returns New counters; the input object is not mutated
 */
export function applyMatchToDaily(stats: DailyStats, result: MatchResult): DailyStats {
  const today = todayKey();
  const base = stats.date === today ? stats : freshDailyStats(today);
  const won = result.winner === "player";

  const bump = (map: Record<string, number>, key: string): Record<string, number> =>
    won ? { ...map, [key]: (map[key] ?? 0) + 1 } : map;

  return {
    ...base,
    matches: base.matches + 1,
    wins: base.wins + (won ? 1 : 0),
    losses: base.losses + (won ? 0 : 1),
    perfectWins: base.perfectWins + (won && result.perfect ? 1 : 0),
    roundsWon: base.roundsWon + result.rounds.player,
    bestCombo: Math.max(base.bestCombo, result.maxCombo),
    winsByFighter: bump(base.winsByFighter, result.playerId),
    winsByDifficulty: bump(base.winsByDifficulty, result.difficulty),
    winsByArena: bump(base.winsByArena, result.arenaId),
  };
}
