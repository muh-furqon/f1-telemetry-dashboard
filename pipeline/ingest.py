import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from tqdm import tqdm

from metrics import aggregate_season_summary, compute_round_pace_metrics, extract_round_results
from openf1_client import OpenF1Client, parse_iso
from telemetry import extract_session_telemetry

BASE_DIR = Path(__file__).resolve().parent
STATE_FILE = BASE_DIR / "fetch_state.json"
OUTPUT_DIR = BASE_DIR.parent / "web" / "public" / "data"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def load_state() -> dict:
    if STATE_FILE.exists():
        raw = STATE_FILE.read_text(encoding="utf-8").strip()
        if raw:
            return json.loads(raw)
    return {"completed_rounds": []}


def save_state(state: dict) -> None:
    STATE_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")


def write_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")


def ingest_season(year: int, max_rounds: int | None = None) -> None:
    client = OpenF1Client(min_interval=2.1)
    state = load_state()
    now_utc = datetime.now(timezone.utc)

    meetings = client.get("meetings", {"year": year})
    # 1. Discover only meetings that actually held a Race session (auto-skips cancelled Bahrain & Saudi)
    valid_meetings = []
    for meeting in sorted(meetings, key=lambda x: x["date_start"]):
        if meeting.get("is_cancelled") is True:
            continue
        if "testing" in meeting.get("meeting_name", "").lower():
            continue
        if parse_iso(meeting["date_end"]) >= now_utc:
            continue

        sessions = client.get("sessions", {"meeting_key": meeting["meeting_key"]})
        race_sess = next(
            (s for s in sessions if s["session_name"] == "Race" and not s.get("is_cancelled")),
            None,
        )
        quali_sess = next(
            (s for s in sessions if s["session_name"] == "Qualifying" and not s.get("is_cancelled")),
            None,
        )
        if not race_sess:
            continue

        valid_meetings.append((meeting, quali_sess, race_sess))

    if max_rounds:
        valid_meetings = valid_meetings[:max_rounds]

    season_dir = OUTPUT_DIR / str(year)
    rounds_meta = []
    discovered_colors = {}

    pbar = tqdm(enumerate(valid_meetings, start=1), total=len(valid_meetings), desc=f"Season {year}")
    for round_num, (meeting, quali_sess, race_sess) in pbar:
        meeting_key = meeting["meeting_key"]
        event_name = meeting["meeting_name"]
        # Optional clean display label for the Sepang replacement race
        if "bahrain" in event_name.lower() and meeting.get("country_name") == "Malaysia":
            event_name = "Bahrain GP (Sepang)"

        country = meeting.get("country_name", "")
        date_str = meeting["date_start"][:10]
        state_key = f"{year}-M{meeting_key}"
        round_dir = season_dir / "rounds" / f"{round_num:02d}"

        results_path = round_dir / "results.json"
        pace_path = round_dir / "pace_raw.json"
        tel_q_path = round_dir / "telemetry_Q.json"
        tel_r_path = round_dir / "telemetry_R.json"

        if round_num in state["completed_rounds"] and results_path.exists() and pace_path.exists():
            pbar.set_postfix_str(f"Skipping R{round_num:02d} (cached)")
        else:
            pbar.set_postfix_str(f"Fetching R{round_num:02d} {event_name}")
            try:
                sessions = client.get("sessions", {"meeting_key": meeting_key})
                quali_sess = next((s for s in sessions if s["session_name"] == "Qualifying"), None)
                race_sess = next((s for s in sessions if s["session_name"] == "Race"), None)

                if not race_sess:
                    tqdm.write(f"[SKIP] No Race session found for {event_name}")
                    continue

                r_key = race_sess["session_key"]
                q_key = quali_sess["session_key"] if quali_sess else None

                # Build driver & team color map from Race session
                raw_drivers = client.get("drivers", {"session_key": r_key})
                drivers_map = {}
                for d in raw_drivers:
                    d_num = int(d["driver_number"])
                    team = d.get("team_name") or "Unknown"
                    hex_col = d.get("team_colour")
                    if hex_col:
                        discovered_colors[team] = f"#{hex_col.lstrip('#')}"
                    drivers_map[d_num] = {
                        "abbr": d.get("name_acronym") or str(d_num),
                        "fullName": d.get("full_name") or d.get("broadcast_name") or str(d_num),
                        "team": team,
                    }

                race_results = client.get("session_result", {"session_key": r_key})
                starting_grid = (
                    client.get("starting_grid", {"session_key": q_key}) if q_key else []
                ) or client.get("starting_grid", {"session_key": r_key})
                race_laps = client.get("laps", {"session_key": r_key})
                race_stints = client.get("stints", {"session_key": r_key})

                quali_results = client.get("session_result", {"session_key": q_key}) if q_key else []
                quali_laps = client.get("laps", {"session_key": q_key}) if q_key else []
                quali_stints = client.get("stints", {"session_key": q_key}) if q_key else []

                results_data = extract_round_results(
                    year, round_num, event_name, country, date_str,
                    drivers_map, quali_results, race_results, starting_grid, race_laps
                )
                pace_data = compute_round_pace_metrics(drivers_map, quali_laps, race_laps)

                tel_r_data = extract_session_telemetry(
                    client, year, round_num, event_name, "Race", r_key, drivers_map, race_laps, race_stints
                )
                tel_q_data = (
                    extract_session_telemetry(
                        client, year, round_num, event_name, "Qualifying", q_key, drivers_map, quali_laps, quali_stints
                    )
                    if q_key
                    else {"season": year, "round": round_num, "eventName": event_name, "session": "Qualifying", "drivers": {}}
                )

                write_json(results_path, results_data)
                write_json(pace_path, pace_data)
                write_json(tel_q_path, tel_q_data)
                write_json(tel_r_path, tel_r_data)

                state["completed_rounds"].append(round_num)
                save_state(state)
            except Exception as e:
                tqdm.write(f"[ERROR] {round_num} ({event_name}): {e}")
                continue

        res_json = json.loads(results_path.read_text(encoding="utf-8"))
        rounds_meta.append({
            "round": round_num,
            "eventName": res_json["eventName"],
            "country": res_json["country"],
            "date": res_json["date"],
        })

    all_rounds_payloads = []
    for meta in sorted(rounds_meta, key=lambda x: x["round"]):
        r_dir = season_dir / "rounds" / f"{meta['round']:02d}"
        res_obj = json.loads((r_dir / "results.json").read_text(encoding="utf-8"))
        res_obj["round"] = meta["round"]
        all_rounds_payloads.append({
            "results": res_obj,
            "pace": json.loads((r_dir / "pace_raw.json").read_text(encoding="utf-8")),
        })

    if all_rounds_payloads:
        summary = aggregate_season_summary(year, all_rounds_payloads)
        write_json(season_dir / "season_summary.json", summary)

    manifest_path = OUTPUT_DIR / "manifest.json"
    raw_manifest = manifest_path.read_text(encoding="utf-8").strip() if manifest_path.exists() else ""
    manifest = json.loads(raw_manifest) if raw_manifest else {
        "seasons": {},
        "teamColors": {},
    }
    manifest["teamColors"].update(discovered_colors)
    manifest["seasons"][str(year)] = sorted(rounds_meta, key=lambda x: x["round"])

    if manifest["seasons"]:
        latest_year = max(manifest["seasons"].keys(), key=int)
        if manifest["seasons"][latest_year]:
            latest_round = manifest["seasons"][latest_year][-1]
            manifest["latest"] = {
                "season": int(latest_year),
                "round": latest_round["round"],
                "eventName": latest_round["eventName"],
            }

    write_json(manifest_path, manifest)
    tqdm.write(f"Done! Season {year} exported to {season_dir}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Ingest F1 season data via OpenF1 into static JSONs.")
    parser.add_argument("--year", type=int, default=2026, help="F1 season year (e.g. 2025, 2026)")
    parser.add_argument("--limit", type=int, default=None, help="Limit number of rounds for a quick test")
    args = parser.parse_args()

    ingest_season(year=args.year, max_rounds=args.limit)