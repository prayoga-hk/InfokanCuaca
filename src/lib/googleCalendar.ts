import type { Plan, PlanRisk } from "../types/plan";

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const TOKEN_EXPIRED_MESSAGE =
  "Token Google kedaluwarsa. Silakan masuk lagi.";

export interface GoogleCalendarEvent {
  summary: string;
  location: string;
  description: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  reminders: {
    useDefault: boolean;
    overrides: { method: "popup"; minutes: number }[];
  };
}

export function buildCalendarEvent(
  plan: Plan,
  risk: PlanRisk | null = null,
): GoogleCalendarEvent {
  const description = [
    `Aktivitas: ${plan.title}`,
    `Kategori: ${plan.category === "outdoor" ? "Luar ruangan" : "Dalam ruangan"}`,
    `Lokasi: ${plan.location}`,
    "",
    `Penilaian cuaca: ${risk ? risk.label : "Belum tersedia"}`,
  ];
  if (risk && risk.reasons.length > 0) {
    description.push("Alasan:", ...risk.reasons.map((r) => `- ${r}`));
  }
  if (risk && risk.advice.length > 0) {
    description.push("Saran:", ...risk.advice.map((a) => `- ${a}`));
  }
  description.push("", "Dibuat dari InfokanCuaca");

  const endDate =
    plan.endTime < plan.startTime ? addDays(plan.date, 1) : plan.date;

  return {
    summary: plan.title,
    location: plan.location,
    description: description.join("\n"),
    start: {
      dateTime: `${plan.date}T${plan.startTime}:00`,
      timeZone: "Asia/Jakarta",
    },
    end: {
      dateTime: `${endDate}T${plan.endTime}:00`,
      timeZone: "Asia/Jakarta",
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: 60 },
        { method: "popup", minutes: 10 },
      ],
    },
  };
}

export async function createCalendarEvent(
  accessToken: string,
  plan: Plan,
  risk: PlanRisk | null = null,
): Promise<string> {
  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildCalendarEvent(plan, risk)),
    },
  );
  if (res.status === 401) throw new Error(TOKEN_EXPIRED_MESSAGE);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { htmlLink?: string };
  if (!json.htmlLink) {
    throw new Error("Google Calendar tidak mengembalikan tautan event");
  }
  return json.htmlLink;
}
