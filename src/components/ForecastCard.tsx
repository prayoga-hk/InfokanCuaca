import { useForecast } from "../hooks/useForecast";
import { WeatherIcon } from "./WeatherIcon";

interface Props {
  lat: number;
  lon: number;
}

export function ForecastCard({ lat, lon }: Props) {
  const { data, loading, error } = useForecast(lat, lon);

  if (loading) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-base font-medium text-ink">Prakiraan 5 hari</h2>
        <div className="mt-4 grid grid-cols-5 gap-1 sm:gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-line/30 motion-safe:animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-line bg-danger-soft p-6 text-sm text-danger">
        Gagal memuat forecast: {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <h2 className="text-base font-medium text-ink">Prakiraan 5 hari</h2>
      <div className="mt-4 grid grid-cols-5 gap-1 sm:gap-3">
        {data.map((day) => (
          <div
            key={day.date}
            className="flex flex-col items-center rounded-xl px-1 py-3 text-center transition-colors duration-150 hover:bg-raised"
          >
            <p className="text-xs font-medium text-muted">{day.dayLabel}</p>
            <WeatherIcon
              icon={day.icon}
              className="my-3 h-7 w-7 text-accent"
            />
            <p className="text-sm font-semibold tabular-nums text-ink">
              {Math.round(day.tempMax)}
              <span className="text-xs font-normal text-muted">
                {day.tempUnit}
              </span>
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-muted">
              {Math.round(day.tempMin)}
              {day.tempUnit}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
