import { COUNTRIES, type Place } from "../lib/locations";

interface Props {
  place: Place;
  auto: boolean;
  detecting: boolean;
  error: string | null;
  onSelect: (place: Place) => void;
  onAuto: () => void;
}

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
    <section className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-ink">Lokasi</h2>
          <p className="mt-1 text-sm text-muted">
            {place.city}, {place.countryName}
          </p>
          {auto && !detecting && !error && (
            <p className="mt-1 text-xs text-accent">Terdeteksi otomatis</p>
          )}
        </div>
        <button
          type="button"
          onClick={onAuto}
          disabled={detecting}
          className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-accent px-3 text-xs font-medium text-accent-ink transition-colors duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60"
        >
          {detecting ? "Mendeteksi…" : "Deteksi Otomatis"}
        </button>
      </div>

      <div className="mt-5 space-y-4">
        <label className="block text-xs font-medium text-muted">
          Negara
          <select
            value={place.countryCode}
            onChange={(e) => handleCountry(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30 [&>option]:bg-raised"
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

        <label className="block text-xs font-medium text-muted">
          Kota
          <select
            value={place.city}
            onChange={(e) => handleCity(e.target.value)}
            disabled={cities.length === 0}
            className="mt-1.5 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:opacity-60 [&>option]:bg-raised"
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
      </div>

      {error && !detecting && (
        <p className="mt-4 text-xs text-danger">
          Gagal mendeteksi lokasi otomatis ({error}). Pilih manual di atas.
        </p>
      )}
    </section>
  );
}
