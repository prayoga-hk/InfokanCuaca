import { useEffect, useState } from "react";
import type { NewsItem } from "../types/news";
import { fetchNews } from "../lib/news";

interface State {
  data: NewsItem[] | null;
  loading: boolean;
  error: string | null;
}

export function useNews(city: string, countryCode: string | null): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });

    fetchNews(city, countryCode)
      .then((items) => {
        if (!cancelled) setState({ data: items, loading: false, error: null });
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ data: null, loading: false, error: err.message });
      });

    return () => {
      cancelled = true;
    };
  }, [city, countryCode]);

  return state;
}
