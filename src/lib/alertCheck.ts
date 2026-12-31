import type { AlertRule } from "../types/alert";
import type { HourlyResponse } from "../types/weather";
import { ALERT_METRICS } from "./alerts";
import { fetchHourly } from "./weather";

export interface AlertMatch {
  ruleId: string;
  label: string;
  message: string;
}

export interface AlertCheckResult {
  matches: AlertMatch[];
  errors: string[];
}

function hourStart(utcMs: number): string {
  return `${new Date(utcMs).toISOString().slice(0, 13)}:00`;
}

function metricValue(rule: AlertRule, hourly: HourlyResponse, i: number): number {
  switch (rule.metric) {
    case "rain":
      return hourly.hourly.precipitation_probability[i];
    case "wind":
      return hourly.hourly.windspeed_10m[i];
    case "temp_high":
    case "temp_low":
      return hourly.hourly.temperature_2m[i];
  }
}

function isHit(rule: AlertRule, value: number): boolean {
  return rule.metric === "temp_low" ? value <= rule.threshold : value >= rule.threshold;
}

function messageFor(rule: AlertRule, peak: number, time: string): string {
  const { label, unit } = ALERT_METRICS[rule.metric];
  const when = `${time.slice(8, 10)}/${time.slice(5, 7)} ${time.slice(11, 16).replace(":", ".")}`;
  const op = rule.metric === "temp_low" ? "≤" : "≥";
  const gap = unit.startsWith("%") || unit.startsWith("°") ? "" : " ";
  return `${label} ${Number(peak.toFixed(1))}${gap}${unit} pada ${when} (ambang ${op} ${rule.threshold}${gap}${unit})`;
}

// Memeriksa 6 jam ke depan dari prakiraan per jam untuk setiap aturan aktif.
export async function checkAlerts(
  rules: AlertRule[],
  nowMs = Date.now(),
): Promise<AlertCheckResult> {
  const matches: AlertMatch[] = [];
  const errors: string[] = [];
  const hourlyByPlace = new Map<string, Promise<HourlyResponse>>();

  for (const rule of rules) {
    if (!rule.enabled) continue;

    const placeKey = `${rule.lat},${rule.lon}`;
    let pending = hourlyByPlace.get(placeKey);
    if (!pending) {
      pending = fetchHourly(rule.lat, rule.lon);
      hourlyByPlace.set(placeKey, pending);
    }

    try {
      const hourly = await pending;
      const localNow = nowMs + hourly.utc_offset_seconds * 1000;
      const start = hourStart(localNow);
      const end = hourStart(localNow + 6 * 60 * 60 * 1000);

      let peak: number | null = null;
      let peakTime = "";
      for (let i = 0; i < hourly.hourly.time.length; i++) {
        const time = hourly.hourly.time[i];
        if (time < start || time >= end) continue;
        const value = metricValue(rule, hourly, i);
        if (!Number.isFinite(value)) continue;
        if (peak === null || (rule.metric === "temp_low" ? value < peak : value > peak)) {
          peak = value;
          peakTime = time;
        }
      }

      if (peak !== null && isHit(rule, peak)) {
        matches.push({
          ruleId: rule.id,
          label: rule.label,
          message: messageFor(rule, peak, peakTime),
        });
      }
    } catch (err) {
      errors.push(
        `${rule.label}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  return { matches, errors };
}
