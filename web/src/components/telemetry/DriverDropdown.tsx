import { useEffect, useMemo, useRef, useState } from "react";
import type { DriverTelemetryTrace } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface DriverDropdownProps {
  label: string;
  value: string;
  onChange: (abbr: string) => void;
  drivers: Record<string, DriverTelemetryTrace>;
  fullNames: Record<string, string>;
  teamColors: Record<string, string>;
}

export function DriverDropdown({
  label,
  value,
  onChange,
  drivers,
  fullNames,
  teamColors,
}: DriverDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const groupedByTeam = useMemo(() => {
    const groups = new Map<string, { abbr: string; trace: DriverTelemetryTrace }[]>();
    for (const [abbr, trace] of Object.entries(drivers)) {
      const list = groups.get(trace.team) ?? [];
      list.push({ abbr, trace });
      groups.set(trace.team, list);
    }
    return Array.from(groups.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([team, list]) => ({
        team,
        drivers: list.sort((a, b) => a.trace.lapTimeSec - b.trace.lapTimeSec),
      }));
  }, [drivers]);

  const activeTrace = drivers[value];
  const activeColor = activeTrace ? getTeamColor(activeTrace.team, teamColors) : "#71717a";

  return (
    <div ref={containerRef} className="relative min-w-[230px]">
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-left font-mono text-xs text-zinc-100 hover:border-zinc-600"
      >
        <span className="flex items-center gap-2 truncate">
          <span
            className="h-3 w-1.5 shrink-0 rounded-sm"
            style={{ backgroundColor: activeColor }}
          />
          <span className="font-bold">{value || "select"}</span>
          {value && (
            <span className="truncate text-zinc-400">
              — {fullNames[value] ?? activeTrace?.team}
            </span>
          )}
        </span>
        <span className="text-zinc-500">▾</span>
      </button>

      {open && (
        <div className="absolute left-0 z-30 mt-1.5 max-h-80 w-72 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-1.5 shadow-2xl">
          {groupedByTeam.map(({ team, drivers: teamDrivers }) => {
            const teamHex = getTeamColor(team, teamColors);
            return (
              <div key={team} className="mb-1.5 last:mb-0">
                <div
                  className="flex items-center gap-2 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400"
                  style={{ borderLeft: `3px solid ${teamHex}` }}
                >
                  {team}
                </div>

                {teamDrivers.map(({ abbr, trace }) => {
                  const isSelected = abbr === value;
                  return (
                    <button
                      key={abbr}
                      type="button"
                      onClick={() => {
                        onChange(abbr);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs transition ${
                        isSelected
                          ? "bg-zinc-800 font-semibold text-white"
                          : "text-zinc-300 hover:bg-zinc-900"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: teamHex }}
                        />
                        <span className="font-bold">{abbr}</span>
                        <span className="truncate text-zinc-400">
                          {fullNames[abbr] ?? ""}
                        </span>
                      </span>
                      <span className="ml-2 shrink-0 text-[11px] text-zinc-500">
                        {trace.lapTime}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}