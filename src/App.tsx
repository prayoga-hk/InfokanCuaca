import { useState } from "react";
import { CloudSun, Moon, Sun } from "lucide-react";
import { CurrentWeather } from "./components/CurrentWeather";
import { ForecastCard } from "./components/ForecastCard";
import { LocationPicker } from "./components/LocationPicker";
import { NewsList } from "./components/NewsList";
import { useTheme } from "./hooks/useTheme";
import { useUserLocation } from "./hooks/useUserLocation";
import { COUNTRIES, DEFAULT_PLACE, type Place } from "./lib/locations";

export default function App() {
  const loc = useUserLocation();
  const { theme, toggle } = useTheme();
  const [manual, setManual] = useState<Place | null>(null);

  const detected: Place | null =
    loc.lat !== null && loc.lon !== null && loc.countryCode
      ? {
          city: loc.city ?? loc.countryCode,
          countryCode: loc.countryCode,
          countryName:
            COUNTRIES.find((c) => c.code === loc.countryCode)?.name ??
            loc.countryCode,
          lat: loc.lat,
          lon: loc.lon,
        }
      : null;

  const place = manual ?? detected ?? DEFAULT_PLACE;
  const auto = manual === null;

  return (
    <main className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6 sm:py-8 lg:px-8 lg:py-10 2xl:px-12">
      <div className="w-full">
        <header className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <CloudSun className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="font-serif text-xl font-medium tracking-tight text-ink">
                PeramalCuaca
              </h1>
              <p className="text-sm text-muted">Cuaca dan berita lokal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={
              theme === "dark"
                ? "Aktifkan tema terang"
                : "Aktifkan tema gelap"
            }
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span className="hidden sm:inline">
              {theme === "dark" ? "Terang" : "Gelap"}
            </span>
          </button>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 xl:grid-cols-4">
          <div className="lg:col-span-2 xl:col-span-3">
            <CurrentWeather
              key={`${place.lat},${place.lon}`}
              lat={place.lat}
              lon={place.lon}
              city={`${place.city}, ${place.countryName}`}
            />
          </div>
          <div className="lg:col-span-1">
            <LocationPicker
              place={place}
              auto={auto}
              detecting={loc.loading}
              error={loc.error}
              onSelect={setManual}
              onAuto={() => {
                setManual(null);
                loc.detect();
              }}
            />
          </div>
          <div className="lg:col-span-3 xl:col-span-4">
            <ForecastCard
              key={`${place.lat},${place.lon}`}
              lat={place.lat}
              lon={place.lon}
            />
          </div>
          <div className="lg:col-span-3 xl:col-span-4">
            <NewsList place={place} />
          </div>
        </div>
      </div>
    </main>
  );
}
