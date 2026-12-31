import { Loader2, MapPin } from "lucide-react";
import { COUNTRIES, type Place } from "../lib/locations";

interface Props {
  place: Place;
  auto: boolean;
  detecting: boolean;
  error: string | null;
  onSelect: (place: Place) => void;
  onAuto: () => void;
}

const SELECT_CLASS =
  "mt-1.5 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30 [&>option]:bg-raised";

export function LocationPicker({
  place,
  auto,
  detecting,
  error,
  onSelect,
  onAuto,
}: Props) {
  const country = COUNTRIES.find((c) => c.code === place.countryCode);
  const baseCities = country?.cities ?? [];
  const hasDetectedCity = !baseCities.some((c) => c.name === place.city);
  const cities = hasDetectedCity
    ? [{ name: place.city, lat: place.lat, lon: place.lon }, ...baseCities]
    : baseCities;
  const countryKnown = Boolean(country);

  const handleCountry = (code: string) => {
    const next = COUNTRIES.find((c) => c.code === code);
    if (!next) return;
    const city = next.cities[0];
    onSelect({
      city: city.name,
      countryCode: next.code,
      countryName: next.name,
      lat: city.lat,
      lon: city.lon,
    });
  };

  const handleCity = (name: string) => {
    const city = cities.find((c) => c.name === name);
    if (!city) return;
    onSelect({
      city: city.name,
      countryCode: place.countryCode,
      countryName: country?.name ?? place.countryName,
      lat: city.lat,
      lon: city.lon,
    });
  };

  return (
    <section className="rounded-2xl border border-line bg-surface px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <MapPin className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="text-base font-medium text-ink">Lokasi</h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted">
              <span>
                {place.city}, {place.countryName}
              </span>
              {auto && !detecting && !error && (
                <span className="text-xs text-accent">
                  · Terdeteksi otomatis
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
          <label className="block min-w-0 text-xs font-medium text-muted sm:w-44">
            Negara
            <select
              value={place.countryCode}
              onChange={(e) => handleCountry(e.target.value)}
              className={SELECT_CLASS}
            >
              {!countryKnown && (
                <option value={place.countryCode}>
                  {place.countryName || place.countryCode}
                </option>
              )}
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block min-w-0 text-xs font-medium text-muted sm:w-44">
            Kota
            <select
              value={place.city}
              onChange={(e) => handleCity(e.target.value)}
              disabled={cities.length === 0}
              className={`${SELECT_CLASS} disabled:opacity-60`}
            >
              {!cities.some((c) => c.name === place.city) && (
                <option value={place.city}>{place.city}</option>
              )}
              {cities.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onAuto}
            disabled={detecting}
            className="col-span-2 inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition duration-150 hover:bg-raised active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-1 sm:h-10"
          >
            {detecting && (
              <Loader2
                className="h-3.5 w-3.5 motion-safe:animate-spin"
                strokeWidth={1.75}
              />
            )}
            {detecting ? "Mendeteksi…" : "Deteksi Otomatis"}
          </button>
        </div>
      </div>

      {error && !detecting && (
        <p className="mt-3 text-xs text-danger">
          Gagal mendeteksi lokasi otomatis ({error}). Pilih manual di atas.
        </p>
      )}
    </section>
  );
}
