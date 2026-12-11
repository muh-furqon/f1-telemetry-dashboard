import { useEffect, useState } from "react";
import type { RoundMeta, SeasonSummary } from "../types/f1";
import { StandingsTable } from "../components/overview/StandingsTable";
import { RaceModal } from "../components/overview/RaceModal";

interface OverviewPageProps {
  season: number;
  rounds: RoundMeta[];
  summary: SeasonSummary;
  teamColors: Record<string, string>;
}

export function OverviewPage({ season, rounds, summary, teamColors }: OverviewPageProps) {
  const [activeRound, setActiveRound] = useState<RoundMeta | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveRound(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const orderedRounds = [...rounds].reverse();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Left 2/3: Clean Grid of Grand Prix Cards */}
      <div className="lg:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-sm font-semibold text-zinc-200 lowercase">
            {season} grand prix calendar ({rounds.length} rounds)
          </h2>
          <span className="font-mono text-xs text-zinc-500">click any card for results</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {orderedRounds.map((r, idx) => {
            const isLatest = idx === 0;
            return (
              <button
                key={r.round}
                onClick={() => setActiveRound(r)}
                className="group rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition hover:border-zinc-600 hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-zinc-400">R{String(r.round).padStart(2, "0")}</span>
                  {isLatest ? (
                    <span className="rounded bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                      latest
                    </span>
                  ) : (
                    <span className="text-zinc-500">{r.date}</span>
                  )}
                </div>

                <div className="mt-2 line-clamp-1 text-sm font-bold text-zinc-100 group-hover:text-white">
                  {r.eventName}
                </div>
                <div className="mt-0.5 font-mono text-xs text-zinc-400">{r.country}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right 1/3: Championship Standings */}
      <div>
        <StandingsTable
          drivers={summary.driverStandings}
          teams={summary.teamStandings}
          teamColors={teamColors}
        />
      </div>

      {activeRound && (
        <RaceModal
          season={season}
          roundMeta={activeRound}
          teamColors={teamColors}
          onClose={() => setActiveRound(null)}
        />
      )}
    </div>
  );
}