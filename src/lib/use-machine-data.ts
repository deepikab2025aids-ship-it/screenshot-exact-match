import { useCallback, useEffect, useState } from "react";

import { loadDashboard, type DashboardSnapshot } from "./machine-api";

interface LiveMachineData {
  data: DashboardSnapshot | null;
  online: boolean;
  loading: boolean;
  lastUpdated: number | null;
  error: string;
  refresh: () => void;
}

export function useMachineData(
  origin: string,
  historyPage: number,
  historySearch: string,
  historyStatus: string,
): LiveMachineData {
  const [data, setData] = useState<DashboardSnapshot | null>(null);
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey((value) => value + 1), []);

  useEffect(() => {
    if (!origin) {
      setOnline(false);
      setLoading(false);
      setData(null);
      setLastUpdated(null);
      setError("");
      return;
    }

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setLoading(true);

    const poll = async () => {
      try {
        const next = await loadDashboard(
          origin,
          historyPage,
          historySearch,
          historyStatus,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setData(next);
        setOnline(true);
        setError("");
        setLastUpdated(Date.now());
      } catch {
        if (controller.signal.aborted) return;
        setOnline(false);
        setError(
          "The FastAPI service could not be reached. Check the address and its allowed origins.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          timer = setTimeout(() => void poll(), 3000);
        }
      }
    };

    void poll();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [origin, historyPage, historySearch, historyStatus, refreshKey]);

  return { data, online, loading, lastUpdated, error, refresh };
}
