import { Wind } from "lucide-react";
import { useWeather } from "../hooks/useWeather";
import { WeatherIcon } from "./WeatherIcon";

interface Props {
  lat: number;
  lon: number;
  city: string;
}

export function CurrentWeather({ lat, lon, city }: Props) {
  const { data, loading, error } = useWeather(lat, lon);

  if (loading) {
    return (
      <div className="h-52 rounded-2xl border border-line bg-surface p-6">
        <div className="h-full w-full rounded-xl bg-line/30 motion-safe:animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-line bg-danger-soft p-6 text-sm text-danger">
        Gagal memuat cuaca: {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="rounded-2xl bg-hero p-6 text-hero-ink sm:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-hero-muted">Cuaca saat ini</p>
          <p className="mt-1 text-base font-medium text-hero-ink">{city}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs tabular-nums text-hero-muted">
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
              <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-hero-muted" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-hero-muted" />
            </span>
            {data.time} · {data.timezone}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <WeatherIcon
              icon={data.icon}
              className="weather-drift h-10 w-10 shrink-0 text-hero-muted"
            />
            <p className="text-lg text-hero-ink">{data.condition}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
          <div className="flex items-end gap-2">
            <span className="font-serif text-7xl leading-none tracking-tight tabular-nums sm:text-8xl">
              {Math.round(data.temp)}
            </span>
            <span className="mb-2 font-serif text-2xl text-hero-muted">
              {data.tempUnit}
            </span>
          </div>
          <div className="flex items-center gap-2 border-t border-hero-line pt-3 text-sm text-hero-muted sm:mb-2 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <Wind className="h-4 w-4" strokeWidth={1.75} />
            <span>
              Angin {data.wind} {data.windUnit} · {data.windDir}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
