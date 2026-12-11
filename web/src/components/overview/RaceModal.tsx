import { useState } from "react";
import type { RoundMeta, RoundResults } from "../../types/f1";
import { getTeamColor, useJsonData } from "../../hooks/useF1Data";

interface RaceModalProps {
  season: number;
  roundMeta: RoundMeta;
  teamColors: Record<string, string>;
  onClose: () => void;
}

export function RaceModal({ season, roundMeta, teamColors, onClose }: RaceModalProps) {
  const [sessionTab, setSessionTab] = useState<"race" | "qualifying">("race");
  const roundStr = String(roundMeta.round).padStart(2, "0");
  const { data: results, loading } = useJsonData<RoundResults>(
    `/data/${season}/rounds/${roundStr}/results.json`
  );

  const top3 = results?.race.slice(0, 3) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <p className="font-mono text-xs text-zinc-400">
              round {String(roundMeta.round).padStart(2, "0")} • {roundMeta.country} • {roundMeta.date}
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-zinc-100">{roundMeta.eventName}</h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-300 hover:bg-zinc-800"
          >
            esc / close
          </button>
        </div>

        {loading || !results ? (
          <div className="py-12 text-center font-mono text-xs text-zinc-400">
            loading weekend classification...
          </div>
        ) : (
          <>
            {/* Podium Cards */}
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {top3.map((row) => (
                <div
                  key={row.driver}
                  className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-3.5"
                  style={{ borderLeftWidth: 4, borderLeftColor: getTeamColor(row.team, teamColors) }}
                >
                  <div className="flex items-center justify-between font-mono text-xs text-zinc-400">
                    <span>P{row.position}</span>
                    <span>+{row.points} pts</span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-zinc-100">{row.fullName}</div>
                  <div className="text-xs text-zinc-400">{row.team}</div>
                </div>
              ))}
            </div>

            {/* Session Toggle */}
            <div className="mb-4 flex gap-2 font-mono text-xs">
              <button
                onClick={() => setSessionTab("race")}
                className={`rounded-lg px-3 py-1.5 ${
                  sessionTab === "race"
                    ? "bg-zinc-100 font-semibold text-zinc-950"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                race classification
              </button>
              <button
                onClick={() => setSessionTab("qualifying")}
                className={`rounded-lg px-3 py-1.5 ${
                  sessionTab === "qualifying"
                    ? "bg-zinc-100 font-semibold text-zinc-950"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                qualifying
              </button>
            </div>

            {/* Classification Table */}
            <div className="overflow-x-auto">
              {sessionTab === "race" ? (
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
                    {results.race.map((row) => (
                      <tr key={row.driver} className="hover:bg-zinc-900/60">
                        <td className="py-2 pr-3 font-semibold">{row.position ?? "NC"}</td>
                        <td className="py-2 pr-3 font-semibold">
                          <span
                            className="mr-2 inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: getTeamColor(row.team, teamColors) }}
                          />
                          {row.driver}
                          <span className="ml-2 font-normal text-zinc-400">{row.fullName}</span>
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
              ) : (
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-zinc-800 text-zinc-400">
                    <tr>
                      <th className="py-2 pr-3">pos</th>
                      <th className="py-2 pr-3">driver</th>
                      <th className="py-2 pr-3">team</th>
                      <th className="py-2 pr-3 text-right">q1</th>
                      <th className="py-2 pr-3 text-right">q2</th>
                      <th className="py-2 text-right">q3</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                    {results.qualifying.map((row) => (
                      <tr key={row.driver} className="hover:bg-zinc-900/60">
                        <td className="py-2 pr-3 font-semibold">{row.position ?? "NC"}</td>
                        <td className="py-2 pr-3 font-semibold">
                          <span
                            className="mr-2 inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: getTeamColor(row.team, teamColors) }}
                          />
                          {row.driver}
                        </td>
                        <td className="py-2 pr-3 text-zinc-400">{row.team}</td>
                        <td className="py-2 pr-3 text-right text-zinc-300">{row.q1 ?? "-"}</td>
                        <td className="py-2 pr-3 text-right text-zinc-300">{row.q2 ?? "-"}</td>
                        <td className="py-2 text-right font-semibold text-zinc-100">{row.q3 ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}