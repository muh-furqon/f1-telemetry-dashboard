import numpy as np
import pandas as pd
from telemetry import format_laptime

F1_POINTS = {1: 25.0, 2: 18.0, 3: 15.0, 4: 12.0, 5: 10.0, 6: 8.0, 7: 6.0, 8: 4.0, 9: 2.0, 10: 1.0}

def safe_int(val, default=None):
    if val is None:
        return default
    try:
        return int(val)
    except (ValueError, TypeError):
        return default

def extract_round_results(
    year: int,
    round_num: int,
    event_name: str,
    country: str,
    date_str: str,
    drivers_map: dict[int, dict],
    quali_results: list[dict],
    race_results: list[dict],
    starting_grid: list[dict],
    race_laps: list[dict],
) -> dict:
    grid_lookup = {
        int(g["driver_number"]): safe_int(g.get("position"))
        for g in starting_grid
        if safe_int(g.get("position")) is not None
    }

    # Identify fastest race lap driver
    fl_driver = None
    df_rlaps = pd.DataFrame(race_laps)
    if not df_rlaps.empty and "lap_duration" in df_rlaps:
        valid_rlaps = df_rlaps[df_rlaps["lap_duration"].notna()]
        if not valid_rlaps.empty:
            fastest_row = valid_rlaps.loc[valid_rlaps["lap_duration"].idxmin()]
            fl_info = drivers_map.get(int(fastest_row["driver_number"]))
            fl_driver = fl_info["abbr"] if fl_info else None

    race_rows = []
    for row in sorted(race_results, key=lambda x: safe_int(x.get("position"), 999)):
        d_num = int(row["driver_number"])
        drv = drivers_map.get(d_num)
        if not drv:
            continue
        pos = safe_int(row.get("position"))
        grid = grid_lookup.get(d_num)
        status = "DNF" if row.get("dnf") else ("DNS" if row.get("dns") else ("DSQ" if row.get("dsq") else "Finished"))
        pts = float(row["points"]) if row.get("points") is not None else F1_POINTS.get(pos, 0.0)

        race_rows.append({
            "position": pos,
            "driver": drv["abbr"],
            "fullName": drv["fullName"],
            "team": drv["team"],
            "grid": grid,
            "delta": (grid - pos) if (pos is not None and grid is not None and grid > 0) else 0,
            "status": status,
            "points": pts,
            "fastestLap": drv["abbr"] == fl_driver,
        })

    quali_rows = []
    for row in sorted(quali_results, key=lambda x: safe_int(x.get("position"), 999)):
        d_num = int(row["driver_number"])
        drv = drivers_map.get(d_num)
        if not drv:
            continue
        durations = row.get("duration") or []
        q1 = durations[0] if len(durations) > 0 else None
        q2 = durations[1] if len(durations) > 1 else None
        q3 = durations[2] if len(durations) > 2 else None

        quali_rows.append({
            "position": safe_int(row.get("position")),
            "driver": drv["abbr"],
            "team": drv["team"],
            "q1": format_laptime(q1),
            "q2": format_laptime(q2),
            "q3": format_laptime(q3),
        })

    return {
        "season": year,
        "round": round_num,
        "eventName": event_name,
        "country": country,
        "date": date_str,
        "race": race_rows,
        "qualifying": quali_rows,
    }


def compute_round_pace_metrics(drivers_map: dict[int, dict], quali_laps: list[dict], race_laps: list[dict]) -> dict:
    ref_laps = quali_laps if quali_laps else race_laps
    df_q = pd.DataFrame(ref_laps)

    team_best = {}
    driver_quali_sec = {}
    if not df_q.empty and "lap_duration" in df_q:
        clean_q = df_q[df_q["lap_duration"].notna() & (df_q["is_pit_out_lap"] != True)]
        for d_num, grp in clean_q.groupby("driver_number"):
            drv = drivers_map.get(int(d_num))
            if not drv:
                continue
            best_sec = float(grp["lap_duration"].min())
            driver_quali_sec[drv["abbr"]] = best_sec
            team = drv["team"]
            if team not in team_best or best_sec < team_best[team]:
                team_best[team] = best_sec

    overall_best = min(team_best.values()) if team_best else None
    team_gaps_pct = {}
    if overall_best:
        for team, sec in team_best.items():
            team_gaps_pct[team] = round(((sec - overall_best) / overall_best) * 100, 3)

    # Filter clean green-flag race laps (exclude pit-out laps and laps > 107% of driver median)
    df_r = pd.DataFrame(race_laps)
    driver_race_sec = {}
    if not df_r.empty and "lap_duration" in df_r:
        clean_r = df_r[df_r["lap_duration"].notna() & (df_r["is_pit_out_lap"] != True) & (df_r["lap_number"] > 1)]
        for d_num, grp in clean_r.groupby("driver_number"):
            drv = drivers_map.get(int(d_num))
            if not drv or len(grp) < 5:
                continue
            med = grp["lap_duration"].median()
            quick = grp[grp["lap_duration"] <= med * 1.07]
            if len(quick) >= 5:
                driver_race_sec[drv["abbr"]] = float(quick["lap_duration"].median())

    return {
        "teamGapsPct": team_gaps_pct,
        "driverQualiSec": driver_quali_sec,
        "driverRaceMedianSec": driver_race_sec,
    }


def aggregate_season_summary(year: int, rounds_payloads: list[dict]) -> dict:
    driver_standings = {}
    team_standings = {}
    team_pace_history = {}
    teammate_pairs = {}
    driver_season_stats = {}
    total_rounds = len(rounds_payloads)

    for rnd in rounds_payloads:
        results = rnd["results"]
        pace = rnd["pace"]

        best_q = min(pace["driverQualiSec"].values()) if pace["driverQualiSec"] else None
        best_r = min(pace["driverRaceMedianSec"].values()) if pace["driverRaceMedianSec"] else None
        q_pos_lookup = {
            q["driver"]: q["position"]
            for q in results["qualifying"]
            if q["position"] is not None
        }

        # 1. Standings + Per-Driver Season Profile (runs ONCE per round)
        for r in results["race"]:
            drv, team, pts, pos = r["driver"], r["team"], r["points"], r["position"]

            d_entry = driver_standings.setdefault(drv, {
                "driver": drv, "fullName": r["fullName"], "team": team,
                "points": 0.0, "wins": 0, "podiums": 0
            })
            d_entry["team"] = team
            d_entry["points"] += pts
            if pos == 1:
                d_entry["wins"] += 1
            if pos is not None and pos <= 3:
                d_entry["podiums"] += 1

            t_entry = team_standings.setdefault(team, {"team": team, "points": 0.0, "wins": 0, "podiums": 0})
            t_entry["points"] += pts
            if pos == 1:
                t_entry["wins"] += 1
            if pos is not None and pos <= 3:
                t_entry["podiums"] += 1

            prof = driver_season_stats.setdefault(drv, {
                "driver": drv,
                "fullName": r["fullName"],
                "team": team,
                "starts": 0,
                "points": 0.0,
                "wins": 0,
                "podiums": 0,
                "racePositions": [],
                "qualiPositions": [],
                "qualiGapsPct": [],
                "raceGapsPct": [],
            })
            prof["team"] = team
            prof["starts"] += 1
            prof["points"] += pts
            if pos == 1:
                prof["wins"] += 1
            if pos is not None and pos <= 3:
                prof["podiums"] += 1
            if pos is not None:
                prof["racePositions"].append(pos)
            if drv in q_pos_lookup:
                prof["qualiPositions"].append(q_pos_lookup[drv])

            q_sec = pace["driverQualiSec"].get(drv)
            if q_sec and best_q:
                prof["qualiGapsPct"].append(((q_sec - best_q) / best_q) * 100)

            r_sec = pace["driverRaceMedianSec"].get(drv)
            if r_sec and best_r:
                prof["raceGapsPct"].append(((r_sec - best_r) / best_r) * 100)

        # 2. Team Pace Gaps by Round
        for team, gap_pct in pace["teamGapsPct"].items():
            team_pace_history.setdefault(team, []).append({
                "round": results["round"],
                "eventName": results["eventName"],
                "gapPct": gap_pct,
            })

        # 3. Teammate H2H
        by_team_race = {}
        for r in results["race"]:
            by_team_race.setdefault(r["team"], []).append(r)

        by_team_quali = {}
        for q in results["qualifying"]:
            by_team_quali.setdefault(q["team"], []).append(q)

        for team, members in by_team_race.items():
            if len(members) != 2:
                continue
            d1, d2 = sorted([members[0]["driver"], members[1]["driver"]])
            pair = teammate_pairs.setdefault(f"{team}:{d1}-{d2}", {
                "team": team,
                "drivers": [d1, d2],
                "qualiScore": [0, 0],
                "raceScore": [0, 0],
                "qualiGapsMs": [],
                "racePaceDeltasPct": [],
            })

            pos_map = {m["driver"]: m["position"] for m in members if m["position"] is not None}
            if d1 in pos_map and d2 in pos_map:
                if pos_map[d1] < pos_map[d2]:
                    pair["raceScore"][0] += 1
                elif pos_map[d2] < pos_map[d1]:
                    pair["raceScore"][1] += 1

            q_pos_map = {m["driver"]: m["position"] for m in by_team_quali.get(team, []) if m["position"] is not None}
            if d1 in q_pos_map and d2 in q_pos_map:
                if q_pos_map[d1] < q_pos_map[d2]:
                    pair["qualiScore"][0] += 1
                elif q_pos_map[d2] < q_pos_map[d1]:
                    pair["qualiScore"][1] += 1

            q1_sec, q2_sec = pace["driverQualiSec"].get(d1), pace["driverQualiSec"].get(d2)
            if q1_sec and q2_sec:
                pair["qualiGapsMs"].append((q1_sec - q2_sec) * 1000)

            r1_sec, r2_sec = pace["driverRaceMedianSec"].get(d1), pace["driverRaceMedianSec"].get(d2)
            if r1_sec and r2_sec:
                pair["racePaceDeltasPct"].append(((r1_sec - r2_sec) / r2_sec) * 100)

    driver_profiles = []
    for d in driver_season_stats.values():
        driver_profiles.append({
            "driver": d["driver"],
            "fullName": d["fullName"],
            "team": d["team"],
            "starts": d["starts"],
            "totalRounds": total_rounds,
            "isStandIn": d["starts"] < (total_rounds * 0.5),
            "points": d["points"],
            "wins": d["wins"],
            "podiums": d["podiums"],
            "avgQualiPos": round(float(np.mean(d["qualiPositions"])), 1) if d["qualiPositions"] else None,
            "avgRacePos": round(float(np.mean(d["racePositions"])), 1) if d["racePositions"] else None,
            "medianQualiDeficitPct": round(float(np.median(d["qualiGapsPct"])), 3) if d["qualiGapsPct"] else None,
            "medianRaceDeficitPct": round(float(np.median(d["raceGapsPct"])), 3) if d["raceGapsPct"] else None,
        })
    driver_profiles.sort(key=lambda x: (-x["points"], -x["starts"], x["driver"]))

    h2h_list = [{
        "team": p["team"],
        "drivers": p["drivers"],
        "qualiScore": p["qualiScore"],
        "raceScore": p["raceScore"],
        "medianQualiGapMs": round(float(np.median(p["qualiGapsMs"])), 1) if p["qualiGapsMs"] else 0.0,
        "medianRacePaceDeltaPct": round(float(np.median(p["racePaceDeltasPct"])), 3) if p["racePaceDeltasPct"] else 0.0,
    } for p in teammate_pairs.values()]

    team_pace_list = sorted([{
        "team": team,
        "avgGapToFastestPct": round(float(np.mean([e["gapPct"] for e in entries])), 3),
        "byRound": sorted(entries, key=lambda x: x["round"]),
    } for team, entries in team_pace_history.items()], key=lambda x: x["avgGapToFastestPct"])

    return {
        "season": year,
        "roundsCompleted": total_rounds,
        "driverStandings": sorted(driver_standings.values(), key=lambda x: (-x["points"], -x["wins"])),
        "teamStandings": sorted(team_standings.values(), key=lambda x: (-x["points"], -x["wins"])),
        "driverProfiles": driver_profiles,
        "driverH2H": h2h_list,
        "teamPaceGaps": team_pace_list,
    }