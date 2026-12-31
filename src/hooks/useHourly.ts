import { useEffect, useState } from "react";
import type { HourlyResponse } from "../types/weather";
import { fetchHourly } from "../lib/weather";

interface State {
  data: HourlyResponse | null;
  loading: boolean;
  error: string | null;
}

export function useHourly(lat: number, lon: number): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    fetchHourly(lat, lon)
      .then((json) => {
        if (!cancelled) {
          setState({ data: json, loading: false, error: null });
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
