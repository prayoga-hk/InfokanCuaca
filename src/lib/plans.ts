import type { Plan } from "../types/plan";

const STORAGE_KEY = "peramalcuaca.plans";

export function loadPlans(): Plan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Plan[]) : [];
  } catch {
    return [];
  }
}

export function savePlans(plans: Plan[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

export function addPlan(input: Omit<Plan, "id">): Plan {
  const plan: Plan = { ...input, id: crypto.randomUUID() };
  savePlans([...loadPlans(), plan]);
  return plan;
}

export function removePlan(id: string): Plan[] {
  const next = loadPlans().filter((plan) => plan.id !== id);
  savePlans(next);
  return next;
}
