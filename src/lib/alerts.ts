import type { AlertMetric, AlertRule } from "../types/alert";

const STORAGE_KEY = "peramalcuaca.alerts";

export const ALERT_METRICS: Record<AlertMetric, { label: string; unit: string }> = {
  rain: { label: "Peluang hujan", unit: "%" },
  temp_high: { label: "Suhu tinggi", unit: "°C" },
  temp_low: { label: "Suhu rendah", unit: "°C" },
  wind: { label: "Angin", unit: "km/jam" },
};

export const ALERT_METRIC_ORDER: AlertMetric[] = [
  "rain",
  "temp_high",
  "temp_low",
  "wind",
];

export function loadAlerts(): AlertRule[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AlertRule[]) : [];
  } catch {
    return [];
  }
}

export function saveAlerts(alerts: AlertRule[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
}

export function addAlert(input: Omit<AlertRule, "id" | "enabled">): AlertRule {
  const alert: AlertRule = {
    ...input,
    id: crypto.randomUUID(),
    enabled: true,
  };
  saveAlerts([...loadAlerts(), alert]);
  return alert;
}

export function removeAlert(id: string): AlertRule[] {
  const next = loadAlerts().filter((alert) => alert.id !== id);
  saveAlerts(next);
  return next;
}

export function toggleAlert(id: string): AlertRule[] {
  const next = loadAlerts().map((alert) =>
    alert.id === id ? { ...alert, enabled: !alert.enabled } : alert,
  );
  saveAlerts(next);
  return next;
}
