import type { RoundMeta, RoundResults } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface LatestRaceCardProps {
  rounds: RoundMeta[];
  selectedRound: number;
  onRoundChange: (round: number) => void;
  results: RoundResults | null;
  teamColors: Record<string, string>;
}

export function LatestRaceCard({
  rounds,
  selectedRound,
  onRoundChange,
  results,
  teamColors,
}: LatestRaceCardProps) {
  const top3 = results?.race.slice(0, 3) ?? [];
  const flRow = results?.race.find((r) => r.fastestLap);
  const biggestMover = [...(results?.race ?? [])].sort((a, b) => b.delta - a.delta)[0];

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-zinc-400 lowercase">grand prix classification</p>
          <h2 className="text-lg font-semibold text-zinc-100">
            {results ? `Round ${results.round}: ${results.eventName}` : "Loading weekend..."}
          </h2>
        </div>

        <select
          aria-label="Select round"
          value={selectedRound}
          onChange={(e) => onRoundChange(Number(e.target.value))}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none"
        >
          {rounds.map((r) => (
            <option key={r.round} value={r.round}>
              R{String(r.round).padStart(2, "0")} — {r.eventName}
            </option>
          ))}
        </select>
      </div>

      {/* Podium Highlights */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {top3.map((row) => (
          <div
            key={row.driver}
            className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3.5"
            style={{ borderLeftWidth: 4, borderLeftColor: getTeamColor(row.team, teamColors) }}
          >
            <div className="flex items-center justify-between font-mono text-xs text-zinc-400">
              <span>P{row.position}</span>
              <span>+{row.points} pts</span>
            </div>
            <div className="mt-1 text-base font-bold text-zinc-100">{row.fullName}</div>
            <div className="text-xs text-zinc-400">{row.team}</div>
          </div>
        ))}
      </div>

      {/* Weekend Badges */}
      {results && (
        <div className="mb-5 flex flex-wrap gap-3 font-mono text-xs">
          {flRow && (
            <span className="rounded-md border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-purple-300">
              fastest lap: {flRow.driver}
            </span>
          )}
          {biggestMover && biggestMover.delta > 0 && (
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
              top mover: {biggestMover.driver} (+{biggestMover.delta} pos)
            </span>
          )}
        </div>
      )}

      {/* Full Race Classification Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-zinc-800 text-zinc-400">
            <tr>
              <th className="py-2 pr-3">pos</th>
              <th className="py-2 pr-3">driver</th>
              <th className="py-2 pr-3">team</th>
              <th className="py-2 pr-3 text-right">grid</th>
              <th className="py-2 pr-3 text-right">+/-</th>
              <th className="py-2 pr-3">status</th>
              <th className="py-2 text-right">pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
            {results?.race.map((row) => (
              <tr key={row.driver} className="hover:bg-zinc-800/30">
                <td className="py-2 pr-3 font-semibold">{row.position ?? "NC"}</td>
                <td className="py-2 pr-3 font-semibold">
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: getTeamColor(row.team, teamColors) }}
                  />
                  {row.driver}
                </td>
                <td className="py-2 pr-3 text-zinc-400">{row.team}</td>
                <td className="py-2 pr-3 text-right text-zinc-400">{row.grid ?? "-"}</td>
                <td
                  className={`py-2 pr-3 text-right ${
                    row.delta > 0
                      ? "text-emerald-400"
                      : row.delta < 0
                      ? "text-rose-400"
                      : "text-zinc-500"
                  }`}
                >
                  {row.delta > 0 ? `+${row.delta}` : row.delta}
                </td>
                <td className="py-2 pr-3 text-zinc-400">{row.status}</td>
                <td className="py-2 text-right font-semibold">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}