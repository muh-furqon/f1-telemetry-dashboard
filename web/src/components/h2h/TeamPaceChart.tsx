import Plot from "react-plotly.js";
import type { TeamPaceGap } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface TeamPaceChartProps {
  teamPaceGaps: TeamPaceGap[];
  teamColors: Record<string, string>;
}

export function TeamPaceChart({ teamPaceGaps, teamColors }: TeamPaceChartProps) {
  const sortedAsc = [...teamPaceGaps].sort((a, b) => a.avgGapToFastestPct - b.avgGapToFastestPct);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Overall Season Average Pace Gap Bar Chart */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="mb-2 font-mono text-xs font-semibold text-zinc-300 lowercase">
          season average pace deficit (% off fastest car)
        </h3>
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              y: [...sortedAsc].reverse().map((t) => t.team),
              x: [...sortedAsc].reverse().map((t) => t.avgGapToFastestPct),
              marker: {
                color: [...sortedAsc].reverse().map((t) => getTeamColor(t.team, teamColors)),
              },
              text: [...sortedAsc].reverse().map((t) => `+${t.avgGapToFastestPct.toFixed(2)}%`),
              textposition: "outside",
              textfont: { color: "#a1a1aa", size: 11 },
            },
          ]}
          layout={{
            autosize: true,
            height: 360,
            margin: { l: 130, r: 45, t: 10, b: 35 },
            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)",
            font: { family: "monospace", color: "#d4d4d8", size: 11 },
            xaxis: {
              title: { text: "gap (%)" },
              gridcolor: "#27272a",
              zeroline: false,
            },
            yaxis: { gridcolor: "rgba(0,0,0,0)" },
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%" }}
        />
      </div>

      {/* Round-by-Round Progression Line Chart */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="mb-2 font-mono text-xs font-semibold text-zinc-300 lowercase">
          round-by-round pace gap progression (%)
        </h3>
        <Plot
          data={sortedAsc.map((teamItem) => ({
            type: "scatter",
            mode: "lines+markers",
            name: teamItem.team,
            x: teamItem.byRound.map((r) => `R${r.round}`),
            y: teamItem.byRound.map((r) => r.gapPct),
            line: { color: getTeamColor(teamItem.team, teamColors), width: 2 },
            marker: { size: 5 },
          }))}
          layout={{
            autosize: true,
            height: 360,
            margin: { l: 45, r: 15, t: 10, b: 35 },
            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)",
            font: { family: "monospace", color: "#d4d4d8", size: 11 },
            xaxis: { gridcolor: "#27272a" },
            yaxis: {
              title: { text: "gap (%)" },
              autorange: "reversed",
              gridcolor: "#27272a",
            },
            legend: { orientation: "h", y: -0.22, font: { size: 10 } },
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%" }}
        />
      </div>
    </div>
  );
}