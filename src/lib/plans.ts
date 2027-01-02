import { dbRequest } from "./db";
import type { Plan } from "../types/plan";

const STORAGE_KEY = "peramalcuaca.plans";

function loadLocalPlans(): Plan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Plan[]) : [];
  } catch {
    return [];
  }
}

function saveLocalPlans(plans: Plan[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

export async function addPlan(
  input: Omit<Plan, "id">,
  token: string | null,
): Promise<Plan> {
  if (!token) {
    const plan: Plan = { ...input, id: crypto.randomUUID() };
    saveLocalPlans([...loadLocalPlans(), plan]);
    return plan;
  }
  const { plan } = await dbRequest<{ plan: Plan }>(
    { action: "plans:add", plan: input },
    token,
  );
  return plan;
}

export async function loadPlans(token: string | null): Promise<Plan[]> {
  if (!token) return loadLocalPlans();
  const { plans } = await dbRequest<{ plans: Plan[] }>(
    { action: "plans:list" },
    token,
  );
  if (plans.length === 0) {
    const local = loadLocalPlans();
    if (local.length > 0) {
      const migrated: Plan[] = [];
      for (const plan of local) {
        const { plan: saved } = await dbRequest<{ plan: Plan }>(
          {
            action: "plans:add",
            plan: {
              title: plan.title,
              date: plan.date,
              startTime: plan.startTime,
              endTime: plan.endTime,
              location: plan.location,
              lat: plan.lat,
              lon: plan.lon,
              category: plan.category,
            },
          },
          token,
        );
        migrated.push(saved);
      }
      saveLocalPlans([]);
      return migrated;
    }
  }
  return plans;
}

export async function removePlan(
  id: string,
  token: string | null,
): Promise<Plan[]> {
  if (!token) {
    const next = loadLocalPlans().filter((plan) => plan.id !== id);
    saveLocalPlans(next);
    return next;
  }
  await dbRequest({ action: "plans:remove", id }, token);
  const { plans } = await dbRequest<{ plans: Plan[] }>(
    { action: "plans:list" },
    token,
  );
  return plans;
}
