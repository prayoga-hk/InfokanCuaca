export type AlertMetric = "rain" | "temp_high" | "temp_low" | "wind";

export interface AlertRule {
  id: string;
  label: string;
  metric: AlertMetric;
  threshold: number;
  location: string;
  lat: number;
  lon: number;
  enabled: boolean;
}
