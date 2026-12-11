import { useEffect, useState } from "react";

const jsonCache = new Map<string, unknown>();

export function useJsonData<T>(url: string | null) {
  const [data, setData] = useState<T | null>(() =>
    url && jsonCache.has(url) ? (jsonCache.get(url) as T) : null
  );
  const [loading, setLoading] = useState<boolean>(Boolean(url && !jsonCache.has(url)));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setData(null);
      setLoading(false);
      return;
    }

    if (jsonCache.has(url)) {
      setData(jsonCache.get(url) as T);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
        return res.json();
      })
      .then((json: T) => {
        if (!cancelled) {
          jsonCache.set(url, json);
          setData(json);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  return { data, loading, error };
}

export function getTeamColor(team: string, colors: Record<string, string>): string {
  return colors[team] || "#94a3b8";
}