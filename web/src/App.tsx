import { useEffect, useState } from "react";
import type { ManifestData, SeasonSummary } from "./types/f1";
import { useJsonData } from "./hooks/useF1Data";
import type { ActiveTab } from "./components/layout/Navbar";
import { Navbar } from "./components/layout/Navbar";
import { OverviewPage } from "./pages/OverviewPage";
import { HeadToHeadPage } from "./pages/HeadToHeadPage";
import { TelemetryPage } from "./pages/TelemetryPage";

export default function App() {
  const { data: manifest, error: manifestError } = useJsonData<ManifestData>("/data/manifest.json");
  const [selectedSeason, setSelectedSeason] = useState<number>(2026);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");

  useEffect(() => {
    if (manifest?.latest?.season) {
      setSelectedSeason(manifest.latest.season);
    }
  }, [manifest]);

  const { data: summary, loading: summaryLoading } = useJsonData<SeasonSummary>(
    manifest ? `/data/${selectedSeason}/season_summary.json` : null
  );

  if (manifestError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 font-mono text-xs text-rose-400">
        {manifestError} — run `python pipeline/ingest.py` first.
      </div>
    );
  }

  if (!manifest || summaryLoading || !summary) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 font-mono text-xs text-zinc-400">
        initializing pitwall telemetry...
      </div>
    );
  }

  const seasons = Object.keys(manifest.seasons).map(Number).sort((a, b) => b - a);
  const rounds = manifest.seasons[String(selectedSeason)] ?? [];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar
        seasons={seasons}
        selectedSeason={selectedSeason}
        onSeasonChange={setSelectedSeason}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        latestEventName={manifest.latest?.eventName}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === "overview" && (
          <OverviewPage
            season={selectedSeason}
            rounds={rounds}
            summary={summary}
            teamColors={manifest.teamColors}
          />
        )}
        {activeTab === "h2h" && (
          <HeadToHeadPage summary={summary} teamColors={manifest.teamColors} />
        )}
        {activeTab === "telemetry" && (
          <TelemetryPage
            season={selectedSeason}
            rounds={rounds}
            teamColors={manifest.teamColors}
            summary={summary}
          />
        )}
      </main>
    </div>
  );
}