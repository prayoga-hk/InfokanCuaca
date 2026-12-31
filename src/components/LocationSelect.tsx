import { COUNTRIES, type LocationValue } from "../lib/locations";

function keyOf(lat: number, lon: number): string {
  return `${lat},${lon}`;
}

interface Props {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
}

export function LocationSelect({ value, onChange }: Props) {
  const currentKey = keyOf(value.lat, value.lon);
  const known = COUNTRIES.some((country) =>
    country.cities.some((city) => keyOf(city.lat, city.lon) === currentKey),
  );

  const handleChange = (key: string) => {
    for (const country of COUNTRIES) {
      const city = country.cities.find((c) => keyOf(c.lat, c.lon) === key);
      if (city) {
        onChange({
          location: `${city.name}, ${country.name}`,
          lat: city.lat,
          lon: city.lon,
        });
        return;
      }
    }
  };

  return (
    <select
      value={currentKey}
      onChange={(e) => handleChange(e.target.value)}
      className="mt-1.5 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30 focus-visible:ring-2 focus-visible:ring-accent/30 [&_option]:bg-raised"
    >
      {!known && <option value={currentKey}>{value.location}</option>}
      {COUNTRIES.map((country) => (
        <optgroup key={country.code} label={country.name}>
          {country.cities.map((city) => {
            const key = keyOf(city.lat, city.lon);
            return (
              <option key={key} value={key}>
                {city.name}
              </option>
            );
          })}
        </optgroup>
      ))}
    </select>
  );
}
