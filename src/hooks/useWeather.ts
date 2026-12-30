import { useEffect, useState } from "react";
import type { OpenMeteoResponse, WeatherView } from "../types/weather";
import { buildWeatherUrl, toWeatherView } from "../lib/weather";

interface State {
  data: WeatherView | null;
  loading: boolean;
  error: string | null;
}

export function useWeather(lat: number, lon: number): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });

    fetch(buildWeatherUrl(lat, lon))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<OpenMeteoResponse>;
      })
      .then((json) => {
        if (!cancelled) {
          setState({ data: toWeatherView(json), loading: false, error: null });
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
