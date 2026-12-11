export type ActiveTab = "overview" | "h2h" | "telemetry";

interface NavbarProps {
  seasons: number[];
  selectedSeason: number;
  onSeasonChange: (season: number) => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  latestEventName?: string;
}

export function Navbar({
  seasons,
  selectedSeason,
  onSeasonChange,
  activeTab,
  onTabChange,
  latestEventName,
}: NavbarProps) {
  const tabs: { id: ActiveTab; label: string }[] = [
    { id: "overview", label: "overview" },
    { id: "h2h", label: "season h2h & pace" },
    { id: "telemetry", label: "telemetry" },
  ];

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500" />
          <h1 className="font-mono text-sm font-semibold tracking-wider text-zinc-100 lowercase">
            f1.telemetry // pitwall
          </h1>
          {latestEventName && (
            <span className="hidden rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-xs text-zinc-400 md:inline">
              latest: {latestEventName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <nav className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`rounded-md px-3 py-1 font-mono text-xs transition ${
                  activeTab === tab.id
                    ? "bg-zinc-100 font-semibold text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <select
            aria-label="Select F1 season"
            value={selectedSeason}
            onChange={(e) => onSeasonChange(Number(e.target.value))}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-xs font-medium text-zinc-100 focus:border-zinc-600 focus:outline-none"
          >
            {seasons.map((yr) => (
              <option key={yr} value={yr}>
                {yr} season
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}