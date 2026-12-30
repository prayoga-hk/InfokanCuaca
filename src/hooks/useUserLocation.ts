import { useCallback, useEffect, useState } from "react";

interface LocationState {
  city: string | null;
  countryCode: string | null;
  lat: number | null;
  lon: number | null;
  loading: boolean;
  error: string | null;
  detect: () => void;
}

interface RawLocation {
  city?: string;
  country?: string;
  country_code?: string;
  latitude?: number | string;
  longitude?: number | string;
}

function parse(raw: RawLocation): Omit<LocationState, "loading" | "error" | "detect"> {
  const lat = Number(raw.latitude);
  const lon = Number(raw.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("Koordinat lokasi tidak valid");
  }
  return {
    city: raw.city?.trim() || null,
    countryCode: raw.country_code?.toUpperCase() || null,
    lat,
    lon,
  };
}

async function detectLocation(signal: AbortSignal) {
  try {
    const res = await fetch("https://ipwho.is/", { signal });
    if (res.ok) {
      const json = (await res.json()) as RawLocation & { success?: boolean };
      if (json.success !== false) return parse(json);
    }
  } catch (err) {
    if (signal.aborted) throw err;
  }

  // Fallback kalau ipwho.is gagal
  const res = await fetch("https://get.geojs.io/v1/ip/geo.json", { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parse((await res.json()) as RawLocation);
}

export function useUserLocation(): LocationState {
  const [state, setState] = useState<Omit<LocationState, "detect">>({
    city: null,
    countryCode: null,
    lat: null,
    lon: null,
    loading: true,
    error: null,
  });
  const [nonce, setNonce] = useState(0);

  const detect = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));

    detectLocation(controller.signal)
      .then((loc) => {
        if (!controller.signal.aborted) {
          setState({ ...loc, loading: false, error: null });
        }
      })
      .catch((err: Error) => {
        if (!controller.signal.aborted) {
          setState((s) => ({ ...s, loading: false, error: err.message }));
        }
      });

    return () => controller.abort();
  }, [nonce]);

  return { ...state, detect };
}
