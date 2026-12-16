import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// Readings are produced every 2 s; polling every 1 s keeps the screen at most 1 s behind.
const POLL_MS = 1000;
export const CHART_POINTS = 40;

export function useLiveData() {
  const [data, setData] = useState(null);
  const [online, setOnline] = useState(true);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function poll() {
      try {
        const { signal } = controller;
        const [sensors, history, prediction, stats, status] = await Promise.all([
          api.latestSensors(signal),
          api.history({ page_size: CHART_POINTS }, signal),
          api.latestPrediction(signal),
          api.stats(signal),
          api.status(signal),
        ]);
        if (signal.aborted) return;
        setData({ sensors, history: history.items, prediction: prediction.prediction,
                  model: prediction.model, stats, status });
        setOnline(true);
      } catch {
        if (controller.signal.aborted) return;
        setOnline(false);
      }
      timer = setTimeout(poll, POLL_MS); // next poll only after this one finished
    }
    poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [version]);

  return { data, online, refresh };
}
