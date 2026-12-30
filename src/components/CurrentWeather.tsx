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
      <div className="h-72 rounded-2xl border border-line bg-surface p-6">
        <div className="h-full w-full rounded-xl bg-line/30 motion-safe:animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full rounded-2xl border border-line bg-danger-soft p-6 text-sm text-danger">
        Gagal memuat cuaca: {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl bg-hero p-6 text-hero-ink sm:p-8">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-hero-muted">Cuaca saat ini</p>
            <p className="mt-1 text-base font-medium text-hero-ink">{city}</p>
            <p className="mt-1 text-xs tabular-nums text-hero-muted">
              {data.time} · {data.timezone}
            </p>
          </div>
          <WeatherIcon
            icon={data.icon}
            className="h-10 w-10 shrink-0 text-hero-muted"
          />
        </div>

        <div className="mt-10 flex items-end gap-2">
          <span className="font-serif text-7xl leading-none tracking-tight tabular-nums sm:text-8xl">
            {Math.round(data.temp)}
          </span>
          <span className="mb-2 font-serif text-2xl text-hero-muted">
            {data.tempUnit}
          </span>
        </div>
        <p className="mt-3 text-lg text-hero-ink">{data.condition}</p>
      </div>

      <div className="mt-8 flex items-center gap-2 border-t border-hero-line pt-4 text-sm text-hero-muted">
        <Wind className="h-4 w-4" strokeWidth={1.75} />
        <span>
          Angin {data.wind} {data.windUnit} · {data.windDir}
        </span>
      </div>
    </section>
  );
}
