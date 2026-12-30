import { useEffect, useState } from "react";
import type { OpenMeteoDailyResponse, ForecastDay } from "../types/weather";
import { buildForecastUrl, toForecastDays } from "../lib/weather";

interface State {
  data: ForecastDay[] | null;
  loading: boolean;
  error: string | null;
}

export function useForecast(lat: number, lon: number): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });

    fetch(buildForecastUrl(lat, lon))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<OpenMeteoDailyResponse>;
      })
      .then((json) => {
        if (!cancelled) {
          setState({
            data: toForecastDays(json),
            loading: false,
            error: null,
          });
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setState({ data: null, loading: false, error: err.message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [lat, lon]);

  return state;
}
