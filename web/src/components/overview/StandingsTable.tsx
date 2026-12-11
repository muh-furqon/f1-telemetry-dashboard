import { useState } from "react";
import type { DriverStanding, TeamStanding } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface StandingsTableProps {
  drivers: DriverStanding[];
  teams: TeamStanding[];
  teamColors: Record<string, string>;
}

export function StandingsTable({ drivers, teams, teamColors }: StandingsTableProps) {
  const [mode, setMode] = useState<"drivers" | "constructors">("drivers");

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-mono text-sm font-semibold text-zinc-100 lowercase">
          championship standings
        </h2>
        <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 font-mono text-xs">
          <button
            onClick={() => setMode("drivers")}
            className={`rounded-md px-2.5 py-1 ${
              mode === "drivers" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400"
            }`}
          >
            drivers
          </button>
          <button
            onClick={() => setMode("constructors")}
            className={`rounded-md px-2.5 py-1 ${
              mode === "constructors" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400"
            }`}
          >
            teams
          </button>
        </div>
      </div>

      {mode === "drivers" ? (
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-zinc-800 text-zinc-400">
            <tr>
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">driver</th>
              <th className="py-2 pr-2 text-right">wins</th>
              <th className="py-2 text-right">pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
            {drivers.map((d, idx) => (
              <tr key={d.driver}>
                <td className="py-2 pr-2 text-zinc-500">{idx + 1}</td>
                <td className="py-2 pr-2">
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: getTeamColor(d.team, teamColors) }}
                  />
                  <span className="font-semibold">{d.driver}</span>
                  <span className="ml-2 text-zinc-500">{d.team}</span>
                </td>
                <td className="py-2 pr-2 text-right text-zinc-400">{d.wins}</td>
                <td className="py-2 text-right font-bold">{d.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-zinc-800 text-zinc-400">
            <tr>
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">constructor</th>
              <th className="py-2 pr-2 text-right">wins</th>
              <th className="py-2 text-right">pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
            {teams.map((t, idx) => (
              <tr key={t.team}>
                <td className="py-2 pr-2 text-zinc-500">{idx + 1}</td>
                <td className="py-2 pr-2 font-semibold">
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: getTeamColor(t.team, teamColors) }}
                  />
                  {t.team}
                </td>
                <td className="py-2 pr-2 text-right text-zinc-400">{t.wins}</td>
                <td className="py-2 text-right font-bold">{t.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}