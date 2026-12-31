import { useState } from "react";
import { Droplets, Wind } from "lucide-react";
import { useHourly } from "../hooks/useHourly";
import { WEATHER_CODES, formatTime, formatTimezone } from "../lib/weather";
import type { HourlyResponse } from "../types/weather";
import { WeatherIcon } from "./WeatherIcon";

const UNKNOWN = { label: "Tidak diketahui", icon: "unknown" };

function localNow(json: HourlyResponse) {
  const local = new Date(Date.now() + json.utc_offset_seconds * 1000);
  const iso = local.toISOString();
  return { date: iso.slice(0, 10), hourStart: `${iso.slice(0, 13)}:00` };
}

function nextDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function dayTabLabel(date: string, today: string): string {
  if (date === today) return "Hari ini";
  if (date === nextDate(today)) return "Besok";
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function HourlyForecast({ lat, lon }: { lat: number; lon: number }) {
  const { data, loading, error } = useHourly(lat, lon);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (loading) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-base font-medium text-ink">Prakiraan per jam</h2>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-xl bg-line/30 motion-safe:animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-line bg-danger-soft p-6 text-sm text-danger">
        Gagal memuat prakiraan per jam: {error}
      </div>
    );
  }

  if (!data) return null;

  const now = localNow(data);
  const dates = [...new Set(data.hourly.time.map((t) => t.slice(0, 10)))];
  if (dates.length === 0) return null;
  const activeDate =
    selectedDate && dates.includes(selectedDate)
      ? selectedDate
      : dates.includes(now.date)
        ? now.date
        : dates[0];

  const hours = data.hourly.time
    .map((time, i) => ({ time, i }))
    .filter(({ time }) => {
      if (time.slice(0, 10) !== activeDate) return false;
      return activeDate !== now.date || time >= now.hourStart;
    });

  const tempUnit = data.hourly_units.temperature_2m || "°C";
  const windUnit = data.hourly_units.windspeed_10m || "km/h";
  const timezone = formatTimezone(data.timezone);

  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-medium text-ink">Prakiraan per jam</h2>
        <p className="text-xs text-muted">Waktu lokal {timezone}</p>
      </div>

      <div
        role="group"
        aria-label="Pilih hari prakiraan per jam"
        className="mt-4 flex flex-wrap gap-2"
      >
        {dates.map((date) => {
          const active = date === activeDate;
          return (
            <button
              key={date}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedDate(date)}
              className={`h-9 rounded-lg border px-3 text-xs font-medium transition duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                active
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-surface text-muted hover:bg-raised hover:text-ink"
              }`}
            >
              {dayTabLabel(date, now.date)}
            </button>
          );
        })}
      </div>

      <ul
        key={activeDate}
        aria-label={`Prakiraan cuaca per jam ${dayTabLabel(activeDate, now.date)}`}
        className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8"
      >
        {hours.map(({ time, i }, position) => {
          const code = WEATHER_CODES[data.hourly.weathercode[i]] ?? UNKNOWN;
          const temp = data.hourly.temperature_2m[i];
          const rain = data.hourly.precipitation_probability[i];
          const wind = data.hourly.windspeed_10m[i];
          const isNow = time.slice(0, 13) === now.hourStart.slice(0, 13);
          const hourLabel = isNow ? "Sekarang" : formatTime(time);
          const tempText = Number.isFinite(temp) ? `${Math.round(temp)}${tempUnit}` : "–";
          const rainText = Number.isFinite(rain) ? `${Math.round(rain)}%` : "–";
          const windText = Number.isFinite(wind)
            ? `${Math.round(wind)} ${windUnit}`
            : "–";
          return (
            <li
              key={time}
              style={{
                animationDelay: `calc(var(--motion-stagger) * ${Math.min(position, 8)})`,
              }}
              className={`rise-in group flex min-w-0 flex-col items-center rounded-xl border px-2 py-3 text-center transition-colors duration-150 hover:border-accent/40 ${
                isNow
                  ? "border-accent/40 bg-accent-soft"
                  : "border-line bg-raised"
              }`}
              title={`${hourLabel} · ${code.label}`}
            >
              <p className="flex items-center justify-center gap-1.5 text-xs font-medium tabular-nums text-ink">
                {isNow && (
                  <span
                    className="relative flex h-1.5 w-1.5"
                    aria-hidden="true"
                  >
                    <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-accent" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                  </span>
                )}
                {hourLabel}
              </p>
              <WeatherIcon
                icon={code.icon}
                className="icon-pop my-2 h-6 w-6 text-accent"
              />
              <p className="text-sm font-semibold tabular-nums text-ink">
                {tempText}
              </p>
              <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-tight text-muted">
                {code.label}
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs tabular-nums text-muted">
                <Droplets className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                <span className="sr-only">Peluang hujan </span>
                {rainText}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-muted">
                <Wind className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                <span className="sr-only">Angin </span>
                {windText}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
