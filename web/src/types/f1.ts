export interface RoundMeta {
  round: number;
  eventName: string;
  country: string;
  date: string;
}

export interface ManifestData {
  latest: {
    season: number;
    round: number;
    eventName: string;
  };
  seasons: Record<string, RoundMeta[]>;
  teamColors: Record<string, string>;
}

export interface DriverStanding {
  driver: string;
  fullName: string;
  team: string;
  points: number;
  wins: number;
  podiums: number;
}

export interface TeamStanding {
  team: string;
  points: number;
  wins: number;
  podiums: number;
}

export interface DriverH2H {
  team: string;
  drivers: [string, string];
  qualiScore: [number, number];
  raceScore: [number, number];
  medianQualiGapMs: number;
  medianRacePaceDeltaPct: number;
}

export interface TeamPaceRound {
  round: number;
  eventName: string;
  gapPct: number;
}

export interface TeamPaceGap {
  team: string;
  avgGapToFastestPct: number;
  byRound: TeamPaceRound[];
}

export interface SeasonSummary {
  season: number;
  roundsCompleted: number;
  driverStandings: DriverStanding[];
  teamStandings: TeamStanding[];
  driverH2H: DriverH2H[];
  teamPaceGaps: TeamPaceGap[];
  driverProfiles?: DriverSeasonProfile[];
}

export interface RaceResultRow {
  position: number | null;
  driver: string;
  fullName: string;
  team: string;
  grid: number | null;
  delta: number;
  status: string;
  points: number;
  fastestLap: boolean;
}

export interface QualiResultRow {
  position: number | null;
  driver: string;
  team: string;
  q1: string | null;
  q2: string | null;
  q3: string | null;
}

export interface RoundResults {
  season: number;
  round: number;
  eventName: string;
  country: string;
  date: string;
  race: RaceResultRow[];
  qualifying: QualiResultRow[];
}

export interface DriverTelemetryTrace {
  team: string;
  lapTime: string;
  lapTimeSec: number;
  compound: string;
  distance: number[];
  speed: number[];
  throttle: number[];
  brake: number[];
  gear: number[];
}

export interface SessionTelemetry {
  season: number;
  round: number;
  eventName: string;
  session: string;
  drivers: Record<string, DriverTelemetryTrace>;
}

export interface DriverSeasonProfile {
  driver: string;
  fullName: string;
  team: string;
  starts: number;
  totalRounds: number;
  isStandIn: boolean;
  points: number;
  wins: number;
  podiums: number;
  avgQualiPos: number | null;
  avgRacePos: number | null;
  medianQualiDeficitPct: number | null;
  medianRaceDeficitPct: number | null;
}