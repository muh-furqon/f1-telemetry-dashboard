import { useEffect, useMemo, useState } from "react";
import type { RoundMeta, SeasonSummary, SessionTelemetry } from "../types/f1";
import { useJsonData } from "../hooks/useF1Data";
import { TelemetryStack } from "../components/telemetry/TelemetryStack";
import { DriverDropdown } from "../components/telemetry/DriverDropdown";

interface TelemetryPageProps {
  season: number;
  rounds: RoundMeta[];
  summary: SeasonSummary;
  teamColors: Record<string, string>;
}

export function TelemetryPage({ season, rounds, summary, teamColors }: TelemetryPageProps) {
  const [selectedRound, setSelectedRound] = useState<number>(
    rounds[rounds.length - 1]?.round ?? 1
  );
  const [sessionType, setSessionType] = useState<"Q" | "R">("Q");
  const [driverA, setDriverA] = useState<string>("");
  const [driverB, setDriverB] = useState<string>("");

  useEffect(() => {
    setSelectedRound(rounds[rounds.length - 1]?.round ?? 1);
  }, [season, rounds]);

  const roundStr = String(selectedRound).padStart(2, "0");
  const { data: telemetry, loading } = useJsonData<SessionTelemetry>(
    `/data/${season}/rounds/${roundStr}/telemetry_${sessionType}.json`
  );

  const fullNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of summary.driverStandings) {
      map[d.driver] = d.fullName;
    }
    return map;
  }, [summary]);

  const availableDrivers = telemetry ? Object.keys(telemetry.drivers).sort() : [];

  useEffect(() => {
    if (availableDrivers.length >= 2) {
      if (!availableDrivers.includes(driverA)) setDriverA(availableDrivers[0]);
      if (!availableDrivers.includes(driverB)) setDriverB(availableDrivers[1]);
    }
  }, [telemetry]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 font-mono text-xs">
        <select
          aria-label="Select round"
          value={selectedRound}
          onChange={(e) => setSelectedRound(Number(e.target.value))}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-zinc-100"
        >
          {rounds.map((r) => (
            <option key={r.round} value={r.round}>
              R{String(r.round).padStart(2, "0")} — {r.eventName}
            </option>
          ))}
        </select>

        <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
          <button
            onClick={() => setSessionType("Q")}
            className={`rounded-md px-2.5 py-1 ${
              sessionType === "Q" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400"
            }`}
          >
            qualifying
          </button>
          <button
            onClick={() => setSessionType("R")}
            className={`rounded-md px-2.5 py-1 ${
              sessionType === "R" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400"
            }`}
          >
            race fastest
          </button>
        </div>

        {telemetry && (
          <>
            <DriverDropdown
              label="Driver A"
              value={driverA}
              onChange={setDriverA}
              drivers={telemetry.drivers}
              fullNames={fullNames}
              teamColors={teamColors}
            />
            <span className="text-zinc-500">vs</span>
            <DriverDropdown
              label="Driver B"
              value={driverB}
              onChange={setDriverB}
              drivers={telemetry.drivers}
              fullNames={fullNames}
              teamColors={teamColors}
            />
          </>
        )}
      </div>

      {loading || !telemetry ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 font-mono text-xs text-zinc-400">
          loading telemetry traces...
        </div>
      ) : (
        <TelemetryStack
          telemetry={telemetry}
          driverA={driverA}
          driverB={driverB}
          teamColors={teamColors}
        />
      )}
    </div>
  );
}