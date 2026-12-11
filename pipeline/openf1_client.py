import time
from datetime import datetime, timezone
import requests

BASE_URL = "https://api.openf1.org/v1"


class OpenF1Client:
    def __init__(self, min_interval: float = 2.1):
        self.session = requests.Session()
        self.min_interval = min_interval
        self._last_call = 0.0

    def get(self, endpoint: str, params: dict | None = None) -> list[dict]:
        url = f"{BASE_URL}/{endpoint.lstrip('/')}"
        for attempt in range(5):
            elapsed = time.time() - self._last_call
            if elapsed < self.min_interval:
                time.sleep(self.min_interval - elapsed)

            self._last_call = time.time()
            try:
                resp = self.session.get(url, params=params, timeout=30)
            except requests.RequestException:
                time.sleep(3 * (attempt + 1))
                continue

            if resp.status_code == 404:
                return []
            if resp.status_code == 429 or resp.status_code >= 500:
                time.sleep(5 * (attempt + 1))
                continue
            resp.raise_for_status()
            return resp.json()

        raise RuntimeError(f"OpenF1 rate limit exceeded after retries: {url}")


def parse_iso(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(timezone.utc)