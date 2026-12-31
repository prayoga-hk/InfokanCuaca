export type PlanCategory = "indoor" | "outdoor";

export interface Plan {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location: string;
  lat: number;
  lon: number;
  category: PlanCategory;
}

export type RiskLevel = "safe" | "caution" | "danger" | "out_of_range";

export interface PlanRisk {
  level: RiskLevel;
  label: string;
  reasons: string[];
  advice: string[];
}
