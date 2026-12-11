import Plot from "react-plotly.js";
import type { SessionTelemetry } from "../../types/f1";
import { getTeamColor } from "../../hooks/useF1Data";

interface TelemetryStackProps {
  telemetry: SessionTelemetry;
  driverA: string;
  driverB: string;
  teamColors: Record<string, string>;
}

export function TelemetryStack({
  telemetry,
  driverA,
  driverB,
  teamColors,
}: TelemetryStackProps) {
  const traceA = telemetry.drivers[driverA];
  const traceB = telemetry.drivers[driverB];

  if (!traceA || !traceB) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 font-mono text-xs text-zinc-400">
        Select two valid drivers with recorded lap telemetry for this session.
      </div>
    );
  }

  const colorA = getTeamColor(traceA.team, teamColors);
  const colorB = getTeamColor(traceB.team, teamColors);
  const dashB = traceA.team === traceB.team ? "dash" : "solid";

  const makePair = (
    key: "speed" | "throttle" | "brake" | "gear",
    yaxis: string,
    showLegend = false
  ) => [
    {
      type: "scatter" as const,
      mode: "lines" as const,
      name: `${driverA} (${traceA.lapTime})`,
      x: traceA.distance,
      y: traceA[key],
      yaxis,
      line: { color: colorA, width: 2 },
      showlegend: showLegend,
    },
    {
      type: "scatter" as const,
      mode: "lines" as const,
      name: `${driverB} (${traceB.lapTime})`,
      x: traceB.distance,
      y: traceB[key],
      yaxis,
      line: { color: colorB, width: 2, dash: dashB as "dash" | "solid" },
      showlegend: showLegend,
    },
  ];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <div className="flex items-center gap-4">
          <span style={{ color: colorA }}>
            ■ {driverA}: {traceA.lapTime} ({traceA.compound})
          </span>
          <span style={{ color: colorB }}>
            ■ {driverB}: {traceB.lapTime} ({traceB.compound})
          </span>
        </div>
        <span className="text-zinc-500">
          delta: {(traceA.lapTimeSec - traceB.lapTimeSec).toFixed(3)}s
        </span>
      </div>

      <Plot
        data={[
          ...makePair("speed", "y", true),
          ...makePair("throttle", "y2"),
          ...makePair("brake", "y3"),
          ...makePair("gear", "y4"),
        ]}
        layout={{
          autosize: true,
          height: 680,
          margin: { l: 55, r: 20, t: 20, b: 45 },
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: "rgba(0,0,0,0)",
          font: { family: "monospace", color: "#d4d4d8", size: 11 },
          hovermode: "x unified",
          legend: { orientation: "h", y: 1.04 },
          xaxis: { title: { text: "lap distance (m)" }, gridcolor: "#27272a" },
          yaxis: { domain: [0.58, 1.0], title: { text: "speed (km/h)" }, gridcolor: "#27272a" },
          yaxis2: { domain: [0.38, 0.54], title: { text: "throttle %" }, gridcolor: "#27272a" },
          yaxis3: { domain: [0.19, 0.34], title: { text: "brake" }, gridcolor: "#27272a" },
          yaxis4: { domain: [0.0, 0.15], title: { text: "gear" }, gridcolor: "#27272a" },
        }}
        config={{ responsive: true, displayModeBar: true }}
        style={{ width: "100%" }}
      />
    </div>
  );
}