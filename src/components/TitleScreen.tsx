import { useMemo } from "react";
import { BookOpen, Check, Play, Settings as SettingsIcon, Swords, Target, Trophy } from "lucide-react";
import type { DailyStats, RecordData } from "../services/storage";
import { dailyProgress, getDailyMissions, missionStates } from "../services/missions";

interface Props {
  onPlay: () => void;
  onHowTo: () => void;
  onSettings: () => void;
  record: RecordData;
  daily: DailyStats;
}

export function TitleScreen({ onPlay, onHowTo, onSettings, record, daily }: Props) {
  const missions = useMemo(() => getDailyMissions(daily.date), [daily.date]);
  const states = useMemo(() => missionStates(missions, daily), [missions, daily]);
  const progress = useMemo(() => dailyProgress(states), [states]);

  return (
    <div className="screen title-screen">
      <div className="bg-speedlines" aria-hidden />
      <div className="bg-orb bg-orb-a" aria-hidden />
      <div className="bg-orb bg-orb-b" aria-hidden />

      <div className="title-wrap">
        <div className="title-kicker">
          <span className="kicker-line" />
          A CROSSOVER ARENA ORIGINAL
          <span className="kicker-line" />
        </div>

        <h1 className="logo">
          <span className="logo-top">ANIME</span>
          <span className="logo-main" data-text="CLASH">
            CLASH
          </span>
        </h1>

        <div className="logo-sub">
          <Swords size={16} strokeWidth={2.4} />
          CROSSOVER ARENA
          <Swords size={16} strokeWidth={2.4} />
        </div>

        <p className="title-tagline">Choose your fighter. Unleash your power. Own the arena.</p>

        <div className="title-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={onPlay}>
            <Play size={20} strokeWidth={2.6} />
            ENTER THE ARENA
          </button>
          <div className="title-actions-row">
            <button type="button" className="btn btn-ghost" onClick={onHowTo}>
              <BookOpen size={17} />
              How to Play
            </button>
            <button type="button" className="btn btn-ghost" onClick={onSettings}>
              <SettingsIcon size={17} />
              Settings
            </button>
          </div>
        </div>

        <div className="record-strip">
          <div className="record-item">
            <Trophy size={15} />
            <span className="record-value">{record.wins}</span>
            <span className="record-label">WINS</span>
          </div>
          <div className="record-sep" />
          <div className="record-item">
            <span className="record-value">{record.losses}</span>
            <span className="record-label">LOSSES</span>
          </div>
          <div className="record-sep" />
          <div className="record-item">
            <span className="record-value">{record.bestCombo}</span>
            <span className="record-label">BEST COMBO</span>
          </div>
        </div>

        <section
          className={`daily-missions${progress.done === progress.total ? " is-complete" : ""}`}
          aria-labelledby="daily-missions-title"
        >
          <div className="daily-head">
            <h2 className="daily-title" id="daily-missions-title">
              <Target size={14} strokeWidth={2.6} />
              Daily missions
            </h2>
            <span className="daily-count">
              {progress.done}/{progress.total} complete
            </span>
          </div>

          <div
            className="daily-track"
            role="progressbar"
            aria-label="Daily mission progress"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            aria-valuetext={`${progress.done} of ${progress.total} missions complete`}
          >
            <span className="daily-track-fill" style={{ width: `${progress.percent}%` }} />
          </div>

          <ul className="daily-list">
            {states.map((mission) => (
              <li key={mission.id} className={`daily-item${mission.done ? " is-done" : ""}`}>
                <span className="daily-mark" aria-hidden>
                  {mission.done && <Check size={12} strokeWidth={3.2} />}
                </span>
                <span className="daily-copy">
                  <span className="daily-label">
                    {mission.title}
                    {mission.done && <span className="sr-only"> — complete</span>}
                  </span>
                  <span className="daily-meter" aria-hidden>
                    <span
                      className="daily-meter-fill"
                      style={{ width: `${Math.round((mission.value / mission.target) * 100)}%` }}
                    />
                  </span>
                </span>
                <span className="daily-value">
                  {mission.value}/{mission.target}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="title-footer">
        <span>Original characters, art and audio. Not affiliated with any anime studio or existing fighting game.</span>
        <span className="footer-dot" />
        <span>Built for the Embarko Student Challenge</span>
      </footer>
    </div>
  );
}
