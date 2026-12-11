import json
from pathlib import Path
from ingest import OUTPUT_DIR, ingest_season

CURSOR_FILE = Path(__file__).resolve().parent / "backfill_cursor.json"
DEFAULT_START_YEAR = 2025  # 2026 is already fetched
MIN_YEAR = 2013            # OpenF1 has telemetry from 2023+; 2022..2014 will safely no-op and stop


def get_next_year() -> int | None:
    if CURSOR_FILE.exists():
        raw = CURSOR_FILE.read_text(encoding="utf-8").strip()
        if raw:
            data = json.loads(raw)
            nxt = data.get("next_year")
            return int(nxt) if nxt is not None else None

    manifest_path = OUTPUT_DIR / "manifest.json"
    if manifest_path.exists():
        raw = manifest_path.read_text(encoding="utf-8").strip()
        if raw:
            manifest = json.loads(raw)
            existing = [int(y) for y in manifest.get("seasons", {}).keys()]
            if existing:
                return min(existing) - 1

    return DEFAULT_START_YEAR


def save_next_year(year: int | None) -> None:
    CURSOR_FILE.write_text(json.dumps({"next_year": year}, indent=2), encoding="utf-8")


def main() -> None:
    target_year = get_next_year()
    if target_year is None or target_year < MIN_YEAR:
        print(f"Backfill complete (reached floor year {MIN_YEAR}). Nothing to fetch.")
        save_next_year(None)
        return

    print(f"Starting scheduled backfill for season {target_year}...")
    ingest_season(year=target_year)

    next_year = target_year - 1 if (target_year - 1) >= MIN_YEAR else None
    save_next_year(next_year)
    print(f"Finished {target_year}. Next scheduled year: {next_year}")


if __name__ == "__main__":
    main()