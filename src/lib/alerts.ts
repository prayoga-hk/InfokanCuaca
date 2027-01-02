import { dbRequest } from "./db";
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

function loadLocalAlerts(): AlertRule[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AlertRule[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAlerts(alerts: AlertRule[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
}

export async function addAlert(
  input: Omit<AlertRule, "id" | "enabled">,
  token: string | null,
): Promise<AlertRule> {
  if (!token) {
    const alert: AlertRule = {
      ...input,
      id: crypto.randomUUID(),
      enabled: true,
    };
    saveLocalAlerts([...loadLocalAlerts(), alert]);
    return alert;
  }
  const { alert } = await dbRequest<{ alert: AlertRule }>(
    { action: "alerts:add", alert: input },
    token,
  );
  return alert;
}

export async function loadAlerts(token: string | null): Promise<AlertRule[]> {
  if (!token) return loadLocalAlerts();
  const { alerts } = await dbRequest<{ alerts: AlertRule[] }>(
    { action: "alerts:list" },
    token,
  );
  if (alerts.length === 0) {
    const local = loadLocalAlerts();
    if (local.length > 0) {
      const migrated: AlertRule[] = [];
      for (const alert of local) {
        const { alert: saved } = await dbRequest<{ alert: AlertRule }>(
          {
            action: "alerts:add",
            alert: {
              label: alert.label,
              metric: alert.metric,
              threshold: alert.threshold,
              location: alert.location,
              lat: alert.lat,
              lon: alert.lon,
            },
          },
          token,
        );
        migrated.push({ ...saved, enabled: alert.enabled });
        if (!alert.enabled) {
          await dbRequest(
            { action: "alerts:toggle", id: saved.id, enabled: false },
            token,
          );
        }
      }
      saveLocalAlerts([]);
      return migrated;
    }
  }
  return alerts;
}

export async function removeAlert(
  id: string,
  token: string | null,
): Promise<AlertRule[]> {
  if (!token) {
    const next = loadLocalAlerts().filter((alert) => alert.id !== id);
    saveLocalAlerts(next);
    return next;
  }
  await dbRequest({ action: "alerts:remove", id }, token);
  const { alerts } = await dbRequest<{ alerts: AlertRule[] }>(
    { action: "alerts:list" },
    token,
  );
  return alerts;
}

export async function toggleAlert(
  id: string,
  enabled: boolean,
  token: string | null,
): Promise<AlertRule[]> {
  if (!token) {
    const next = loadLocalAlerts().map((alert) =>
      alert.id === id ? { ...alert, enabled } : alert,
    );
    saveLocalAlerts(next);
    return next;
  }
  await dbRequest({ action: "alerts:toggle", id, enabled }, token);
  const { alerts } = await dbRequest<{ alerts: AlertRule[] }>(
    { action: "alerts:list" },
    token,
  );
  return alerts;
}
