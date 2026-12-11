import type { DriverH2H } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface DriverH2HCardProps {
  item: DriverH2H;
  teamColors: Record<string, string>;
}

export function DriverH2HCard({ item, teamColors }: DriverH2HCardProps) {
  const [d1, d2] = item.drivers;
  const color = getTeamColor(item.team, teamColors);

  const qTotal = item.qualiScore[0] + item.qualiScore[1] || 1;
  const qPct = (item.qualiScore[0] / qTotal) * 100;

  const rTotal = item.raceScore[0] + item.raceScore[1] || 1;
  const rPct = (item.raceScore[0] / rTotal) * 100;

  const fasterQualiDriver = item.medianQualiGapMs <= 0 ? d1 : d2;
  const absQualiMs = Math.abs(item.medianQualiGapMs).toFixed(0);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-xs font-semibold text-zinc-300">{item.team}</span>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      </div>

      <div className="mb-3 flex items-center justify-between font-mono text-base font-bold text-zinc-100">
        <span>{d1}</span>
        <span className="text-xs font-normal text-zinc-500">vs</span>
        <span>{d2}</span>
      </div>

      {/* Qualifying H2H Bar */}
      <div className="mb-2.5">
        <div className="mb-1 flex justify-between font-mono text-xs text-zinc-400">
          <span>quali: {item.qualiScore[0]}</span>
          <span>{item.qualiScore[1]}</span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-zinc-800">
          <div style={{ width: `${qPct}%`, backgroundColor: color }} />
        </div>
      </div>

      {/* Race H2H Bar */}
      <div className="mb-3">
        <div className="mb-1 flex justify-between font-mono text-xs text-zinc-400">
          <span>race: {item.raceScore[0]}</span>
          <span>{item.raceScore[1]}</span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-zinc-800">
          <div style={{ width: `${rPct}%`, backgroundColor: color }} />
        </div>
      </div>

      <div className="border-t border-zinc-800/80 pt-2.5 font-mono text-[11px] text-zinc-400">
        median quali gap:{" "}
        <span className="text-zinc-200">
          {fasterQualiDriver} -{absQualiMs}ms
        </span>
      </div>
    </div>
  );
}