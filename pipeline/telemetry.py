from datetime import timedelta
import numpy as np
import pandas as pd
from openf1_client import OpenF1Client, parse_iso


def format_laptime(seconds: float | None) -> str | None:
    if seconds is None or pd.isna(seconds):
        return None
    mins = int(seconds // 60)
    secs = seconds % 60
    return f"{mins}:{secs:06.3f}"


def extract_session_telemetry(
    client: OpenF1Client,
    year: int,
    round_num: int,
    event_name: str,
    session_name: str,
    session_key: int,
    drivers_map: dict[int, dict],
    laps: list[dict],
    stints: list[dict],
    step_meters: int = 10,
) -> dict:
    # Map (driver_number, lap_number) -> tire compound
    compound_lookup = {}
    for s in stints:
        d_num = s.get("driver_number")
        start_lap = s.get("lap_start") or 1
        end_lap = s.get("lap_end") or 999
        comp = s.get("compound") or "UNKNOWN"
        for lap_no in range(start_lap, end_lap + 1):
            compound_lookup[(d_num, lap_no)] = comp

    df_laps = pd.DataFrame(laps)
    drivers_data = {}

    if not df_laps.empty:
        valid = df_laps[
            df_laps["lap_duration"].notna()
            & df_laps["date_start"].notna()
            & (df_laps["is_pit_out_lap"] != True)
        ]

        for d_num, group in valid.groupby("driver_number"):
            d_num = int(d_num)
            drv_info = drivers_map.get(d_num)
            if not drv_info:
                continue

            fastest = group.loc[group["lap_duration"].idxmin()]
            lap_dur = float(fastest["lap_duration"])
            lap_no = int(fastest["lap_number"])
            t_start = parse_iso(fastest["date_start"])
            t_end = t_start + timedelta(seconds=lap_dur)

            try:
                car_rows = client.get(
                    "car_data",
                    {
                        "session_key": session_key,
                        "driver_number": d_num,
                        "date>": t_start.isoformat(),
                        "date<": t_end.isoformat(),
                    },
                )
                if len(car_rows) < 10:
                    continue

                df_tel = pd.DataFrame(car_rows)
                df_tel["ts"] = pd.to_datetime(df_tel["date"], format="ISO8601", utc=True)
                df_tel = df_tel.sort_values("ts").reset_index(drop=True)

                # Integrate speed (km/h -> m/s) * dt to get cumulative track distance
                dt = df_tel["ts"].diff().dt.total_seconds().fillna(0.0).to_numpy()
                speed_ms = (df_tel["speed"].astype(float).to_numpy()) / 3.6
                dist = np.cumsum(speed_ms * dt)

                max_dist = float(dist[-1])
                if max_dist < 1000:
                    continue

                dist_grid = np.arange(0, max_dist, step_meters)
                brake_arr = (df_tel["brake"].astype(float).to_numpy() > 0).astype(int)

                drivers_data[drv_info["abbr"]] = {
                    "team": drv_info["team"],
                    "lapTime": format_laptime(lap_dur),
                    "lapTimeSec": round(lap_dur, 3),
                    "compound": compound_lookup.get((d_num, lap_no), "UNKNOWN"),
                    "distance": np.round(dist_grid, 1).tolist(),
                    "speed": np.round(np.interp(dist_grid, dist, df_tel["speed"].astype(float)), 1).tolist(),
                    "throttle": np.round(np.interp(dist_grid, dist, df_tel["throttle"].astype(float))).astype(int).tolist(),
                    "brake": np.round(np.interp(dist_grid, dist, brake_arr)).astype(int).tolist(),
                    "gear": np.round(np.interp(dist_grid, dist, df_tel["n_gear"].astype(float))).astype(int).tolist(),
                }
            except Exception:
                continue

    return {
        "season": year,
        "round": round_num,
        "eventName": event_name,
        "session": session_name,
        "drivers": drivers_data,
    }