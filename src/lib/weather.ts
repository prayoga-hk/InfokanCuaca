import type {
  ForecastDay,
  OpenMeteoDailyResponse,
  OpenMeteoResponse,
  WeatherView,
} from "../types/weather";

export const WEATHER_CODES: Record<number, { label: string; icon: string }> = {
  0: { label: "Cerah", icon: "clear" },
  1: { label: "Sebagian besar cerah", icon: "mainly-clear" },
  2: { label: "Berawan sebagian", icon: "partly-cloudy" },
  3: { label: "Berawan", icon: "overcast" },
  45: { label: "Berkabut", icon: "fog" },
  48: { label: "Kabut beku", icon: "fog" },
  51: { label: "Gerimis ringan", icon: "drizzle" },
  53: { label: "Gerimis", icon: "drizzle" },
  55: { label: "Gerimis lebat", icon: "drizzle" },
  56: { label: "Gerimis beku ringan", icon: "drizzle" },
  57: { label: "Gerimis beku lebat", icon: "drizzle" },
  61: { label: "Hujan ringan", icon: "rain" },
  63: { label: "Hujan", icon: "rain" },
  65: { label: "Hujan lebat", icon: "rain" },
  66: { label: "Hujan beku ringan", icon: "rain" },
  67: { label: "Hujan beku lebat", icon: "rain" },
  71: { label: "Salju ringan", icon: "snow" },
  73: { label: "Salju", icon: "snow" },
  75: { label: "Salju lebat", icon: "snow" },
  77: { label: "Butiran salju", icon: "snow" },
  80: { label: "Hujan lokal ringan", icon: "rain" },
  81: { label: "Hujan lokal", icon: "rain" },
  82: { label: "Hujan lokal lebat", icon: "rain" },
  85: { label: "Salju lokal ringan", icon: "snow" },
  86: { label: "Salju lokal lebat", icon: "snow" },
  95: { label: "Badai petir", icon: "thunderstorm" },
  96: { label: "Badai petir dengan hujan es", icon: "thunderstorm" },
  99: { label: "Badai petir hebat", icon: "thunderstorm" },
};

const UNKNOWN = { label: "Tidak diketahui", icon: "unknown" };
const WIND_DIRS = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const TIMEZONE_LABELS: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export function formatTimezone(tz: string): string {
  return TIMEZONE_LABELS[tz] ?? tz;
}

export function windDirection(deg: number): string {
  return WIND_DIRS[Math.round(deg / 45) % 8];
}

// current_weather.time sudah dalam waktu lokal (tanpa Z), jadi potong langsung.
export function formatTime(iso: string): string {
  const time = iso.split("T")[1] ?? iso;
  const [h, m] = time.split(":");
  return `${h}.${m}`;
}

export function toWeatherView(json: OpenMeteoResponse): WeatherView {
  const cw = json.current_weather;
  const code = WEATHER_CODES[cw.weathercode] ?? UNKNOWN;
  return {
    temp: cw.temperature,
    tempUnit: json.current_weather_units.temperature || "°C",
    wind: cw.windspeed,
    windUnit: json.current_weather_units.windspeed || "km/h",
    windDir: windDirection(cw.winddirection),
    condition: code.label,
    icon: code.icon,
    isDay: cw.is_day === 1,
    time: formatTime(cw.time),
    timezone: formatTimezone(json.timezone),
  };
}

const BASE = "https://api.open-meteo.com/v1/forecast";

export function buildWeatherUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current_weather: "true",
    temperature_unit: "celsius",
    windspeed_unit: "kmh",
    timezone: "auto",
  });
  return `${BASE}?${params.toString()}`;
}

export function buildForecastUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily: "temperature_2m_max,temperature_2m_min,weathercode",
    temperature_unit: "celsius",
    timezone: "auto",
    forecast_days: "5",
  });
  return `${BASE}?${params.toString()}`;
}

export function formatDayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return DAY_NAMES[new Date(y, m - 1, d).getDay()];
}

export function toForecastDays(json: OpenMeteoDailyResponse): ForecastDay[] {
  const unit = json.daily_units.temperature_2m_max || "°C";
  return json.daily.time.map((date, i) => {
    const code = WEATHER_CODES[json.daily.weathercode[i]] ?? UNKNOWN;
    return {
      date,
      dayLabel: formatDayLabel(date),
      tempMax: json.daily.temperature_2m_max[i],
      tempMin: json.daily.temperature_2m_min[i],
      tempUnit: unit,
      condition: code.label,
      icon: code.icon,
    };
  });
}
