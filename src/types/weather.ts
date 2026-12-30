// Response mentah dari Open-Meteo
export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  elevation: number;
  current_weather_units: {
    time: string;
    interval: string;
    temperature: string;
    windspeed: string;
    winddirection: string;
    is_day: string;
    weathercode: string;
  };
  current_weather: {
    time: string;
    interval: number;
    temperature: number;
    windspeed: number;
    winddirection: number;
    is_day: number;
    weathercode: number;
  };
}

// Response forecast harian Open-Meteo
export interface OpenMeteoDailyResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  timezone_abbreviation: string;
  daily_units: {
    time: string;
    temperature_2m_max: string;
    temperature_2m_min: string;
    weathercode: string;
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weathercode: number[];
  };
}

export interface ForecastDay {
  date: string;
  dayLabel: string;
  tempMax: number;
  tempMin: number;
  tempUnit: string;
  condition: string;
  icon: string;
}

// Bentuk data yang siap dipakai UI
export interface WeatherView {
  temp: number;
  tempUnit: string;
  wind: number;
  windUnit: string;
  windDir: string;
  condition: string;
  icon: string;
  isDay: boolean;
  time: string; // sudah diformat, mis. "08.45"
  timezone: string;
}

// Union weathercode WMO (opsional, untuk type-safety mapping)
export type WeatherCode =
  | 0 | 1 | 2 | 3
  | 45 | 48
  | 51 | 53 | 55
  | 56 | 57
  | 61 | 63 | 65
  | 66 | 67
  | 71 | 73 | 75 | 77
  | 80 | 81 | 82
  | 85 | 86
  | 95 | 96 | 99;
