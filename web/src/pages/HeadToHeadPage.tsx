import type { SeasonSummary } from "../types/f1";
import { TeamPaceChart } from "../components/h2h/TeamPaceChart";
import { MultiDriverCompare } from "../components/h2h/MultiDriverCompare";

interface HeadToHeadPageProps {
  summary: SeasonSummary;
  teamColors: Record<string, string>;
}

export function HeadToHeadPage({ summary, teamColors }: HeadToHeadPageProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-3 font-mono text-sm font-semibold text-zinc-200 lowercase">
          constructor pace benchmark ({summary.roundsCompleted} rounds)
        </h2>
        <TeamPaceChart teamPaceGaps={summary.teamPaceGaps} teamColors={teamColors} />
      </div>

      <div>
        <h2 className="mb-3 font-mono text-sm font-semibold text-zinc-200 lowercase">
          custom driver comparison (select up to 6 drivers)
        </h2>
        {summary.driverProfiles ? (
          <MultiDriverCompare profiles={summary.driverProfiles} teamColors={teamColors} />
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 font-mono text-xs text-zinc-400">
            Re-run `python pipeline/ingest.py` once to generate per-driver comparison profiles.
          </div>
        )}
      </div>
    </div>
  );
}