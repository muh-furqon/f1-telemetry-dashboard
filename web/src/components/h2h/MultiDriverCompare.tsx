import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import type { DriverSeasonProfile } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface MultiDriverCompareProps {
  profiles: DriverSeasonProfile[];
  teamColors: Record<string, string>;
}

export function MultiDriverCompare({ profiles, teamColors }: MultiDriverCompareProps) {
  // Default selection: top 2 full-time drivers by points
  const defaultDrivers = useMemo(
    () =>
      profiles
        .filter((p) => !p.isStandIn)
        .slice(0, 2)
        .map((p) => p.driver),
    [profiles]
  );

  const [selected, setSelected] = useState<string[]>(defaultDrivers);
  const [pickerDriver, setPickerDriver] = useState<string>("");

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.driver, p])),
    [profiles]
  );

  // Group unselected drivers by team for clean dropdown browsing
  const groupedAvailable = useMemo(() => {
    const groups = new Map<string, DriverSeasonProfile[]>();
    for (const p of profiles) {
      if (selected.includes(p.driver)) continue;
      const list = groups.get(p.team) ?? [];
      list.push(p);
      groups.set(p.team, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [profiles, selected]);

  const activeProfiles = selected
    .map((abbr) => profileMap.get(abbr))
    .filter((p): p is DriverSeasonProfile => Boolean(p));

  const addDriver = (abbr: string) => {
    if (!abbr || selected.includes(abbr) || selected.length >= 6) return;
    setSelected([...selected, abbr]);
    setPickerDriver("");
  };

  const removeDriver = (abbr: string) => {
    if (selected.length <= 1) return;
    setSelected(selected.filter((d) => d !== abbr));
  };

  return (
    <div className="space-y-5">
      {/* Control Bar: Active Driver Pills + Add Driver Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {activeProfiles.map((p) => {
            const color = getTeamColor(p.team, teamColors);
            return (
              <span
                key={p.driver}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="font-bold">{p.driver}</span>
                <span className="text-zinc-400">{p.fullName}</span>
                {p.isStandIn && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                    stand-in ({p.starts}/{p.totalRounds} GP)
                  </span>
                )}
                {selected.length > 1 && (
                  <button
                    onClick={() => removeDriver(p.driver)}
                    className="ml-1 text-zinc-500 hover:text-rose-400"
                    title="Remove driver"
                  >
                    ×
                  </button>
                )}
              </span>
            );
          })}
        </div>

        {selected.length < 6 && (
          <div className="flex items-center gap-2 font-mono text-xs">
            <select
              aria-label="Add driver to comparison"
              value={pickerDriver}
              onChange={(e) => addDriver(e.target.value)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-zinc-100 focus:border-zinc-500 focus:outline-none"
            >
              <option value="">+ add driver ({selected.length}/6)...</option>
              {groupedAvailable.map(([team, members]) => (
                <optgroup key={team} label={team}>
                  {members.map((m) => (
                    <option key={m.driver} value={m.driver}>
                      {m.driver} — {m.fullName} {m.isStandIn ? `[Stand-In: ${m.starts} GP]` : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Side-by-Side Driver Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeProfiles.map((p) => {
          const color = getTeamColor(p.team, teamColors);
          return (
            <div
              key={p.driver}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              style={{ borderTopWidth: 3, borderTopColor: color }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-lg font-bold text-zinc-100">{p.driver}</div>
                  <div className="text-xs text-zinc-300">{p.fullName}</div>
                  <div className="font-mono text-[11px] text-zinc-500">{p.team}</div>
                </div>

                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-zinc-300">
                  {p.starts}/{p.totalRounds} starts
                </span>
              </div>

              {p.isStandIn && (
                <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[11px] text-amber-300">
                  note: partial-season / stand-in entry ({p.starts} of {p.totalRounds} rounds)
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-zinc-800/80 pt-3 font-mono text-xs">
                <div>
                  <div className="text-[10px] text-zinc-500">points / wins</div>
                  <div className="font-semibold text-zinc-100">
                    {p.points} pts • {p.wins}W
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">podiums</div>
                  <div className="font-semibold text-zinc-100">{p.podiums}</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">avg quali / race</div>
                  <div className="font-semibold text-zinc-100">
                    P{p.avgQualiPos ?? "-"} / P{p.avgRacePos ?? "-"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">median quali deficit</div>
                  <div className="font-semibold text-zinc-100">
                    {p.medianQualiDeficitPct !== null ? `+${p.medianQualiDeficitPct.toFixed(2)}%` : "-"}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparative Pace Deficit Bar Chart */}
      {activeProfiles.length >= 2 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <h3 className="mb-2 font-mono text-xs font-semibold text-zinc-300 lowercase">
            selected drivers — median quali vs. race pace deficit (% off session fastest)
          </h3>
          <Plot
            data={[
              {
                type: "bar",
                name: "Quali Deficit (%)",
                x: activeProfiles.map((p) => `${p.driver}${p.isStandIn ? "*" : ""}`),
                y: activeProfiles.map((p) => p.medianQualiDeficitPct ?? 0),
                marker: { color: "#e4e4e7" },
              },
              {
                type: "bar",
                name: "Race Pace Deficit (%)",
                x: activeProfiles.map((p) => `${p.driver}${p.isStandIn ? "*" : ""}`),
                y: activeProfiles.map((p) => p.medianRaceDeficitPct ?? 0),
                marker: { color: "#71717a" },
              },
            ]}
            layout={{
              barmode: "group",
              autosize: true,
              height: 280,
              margin: { l: 45, r: 20, t: 15, b: 35 },
              paper_bgcolor: "rgba(0,0,0,0)",
              plot_bgcolor: "rgba(0,0,0,0)",
              font: { family: "monospace", color: "#d4d4d8", size: 11 },
              xaxis: { gridcolor: "#27272a" },
              yaxis: { title: { text: "deficit (%)" }, gridcolor: "#27272a" },
              legend: { orientation: "h", y: 1.12 },
            }}
            config={{ displayModeBar: false, responsive: true }}
            style={{ width: "100%" }}
          />
        </div>
      )}
    </div>
  );
}