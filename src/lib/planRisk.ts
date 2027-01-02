import type { Plan, PlanRisk, RiskLevel } from "../types/plan";
import type { HourlyResponse } from "../types/weather";

const SEVERITY: Record<Exclude<RiskLevel, "out_of_range">, number> = {
  safe: 0,
  caution: 1,
  danger: 2,
};

const LABELS: Record<RiskLevel, string> = {
  safe: "Aman",
  caution: "Perlu persiapan",
  danger: "Sebaiknya hindari",
  out_of_range: "Di luar jangkauan forecast",
};

function fmt(value: number): string {
  return String(Number(value.toFixed(1)));
}

function isMidnightCrossing(plan: Plan): boolean {
  return plan.endTime < plan.startTime;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function assessPlan(plan: Plan, hourly: HourlyResponse): PlanRisk {
  // shortcut: waktu jadwal dibandingkan langsung dengan waktu lokal lokasi tanpa konversi zona waktu; upgrade jika jadwal lintas zona waktu jadi kebutuhan.
  const crossing = isMidnightCrossing(plan);
  const endDate = crossing ? addDays(plan.date, 1) : plan.date;
  const startHour = `${plan.date}T${plan.startTime.slice(0, 2)}:00`;
  const endHour = `${endDate}T${plan.endTime.slice(0, 2)}:00`;
  const endOnHour = plan.endTime.slice(3, 5) === "00";

  const slots: number[] = [];
  hourly.hourly.time.forEach((time, i) => {
    if (time < startHour) return;
    if (endOnHour ? time >= endHour : time > endHour) return;
    slots.push(i);
  });

  if (slots.length === 0) {
    return {
      level: "out_of_range",
      label: LABELS.out_of_range,
      reasons: [],
      advice: [
        "Jadwal di luar jangkauan prakiraan 7 hari; cek ulang risiko saat tanggalnya sudah mendekat.",
      ],
    };
  }

  let maxRain = -Infinity;
  let maxWind = -Infinity;
  let maxTemp = -Infinity;
  let minTemp = Infinity;

  for (const i of slots) {
    const rain = hourly.hourly.precipitation_probability[i];
    const wind = hourly.hourly.windspeed_10m[i];
    const temp = hourly.hourly.temperature_2m[i];
    if (Number.isFinite(rain)) maxRain = Math.max(maxRain, rain);
    if (Number.isFinite(wind)) maxWind = Math.max(maxWind, wind);
    if (Number.isFinite(temp)) {
      maxTemp = Math.max(maxTemp, temp);
      minTemp = Math.min(minTemp, temp);
    }
  }

  const reasons: string[] = [];
  let level: Exclude<RiskLevel, "out_of_range"> = "safe";
  let danger = false;
  const flag = (next: "caution" | "danger", reason: string) => {
    reasons.push(reason);
    if (next === "danger") danger = true;
    if (SEVERITY[next] > SEVERITY[level]) level = next;
  };

  if (maxRain >= 70) flag("danger", `Peluang hujan ${fmt(maxRain)}% (≥ 70%)`);
  else if (maxRain >= 40) flag("caution", `Peluang hujan ${fmt(maxRain)}% (40–69%)`);

  if (maxWind >= 40) flag("danger", `Angin ${fmt(maxWind)} km/jam (≥ 40 km/jam)`);
  else if (maxWind >= 25) flag("caution", `Angin ${fmt(maxWind)} km/jam (25–39 km/jam)`);

  if (maxTemp >= 35) flag("caution", `Suhu tinggi ${fmt(maxTemp)}°C (≥ 35°C)`);
  if (minTemp <= 18) flag("caution", `Suhu rendah ${fmt(minTemp)}°C (≤ 18°C)`);

  const advice: string[] = [];
  if (danger) {
    advice.push(
      plan.category === "outdoor"
        ? "Sebaiknya hindari atau jadwalkan ulang kegiatan luar ruangan ini."
        : "Sebaiknya hindari perjalanan saat kondisi terburuk atau berangkat lebih awal.",
    );
  }
  if (maxRain >= 70) {
    advice.push(
      plan.category === "outdoor"
        ? "Bawa mantel atau payung dan siapkan rencana cadangan di dalam ruangan."
        : "Bawa mantel atau payung untuk perjalanan menuju lokasi.",
    );
  } else if (maxRain >= 40) {
    advice.push("Bawa payung atau mantel untuk berjaga-jaga.");
  }
  if (maxWind >= 40) {
    advice.push(
      "Waspadai angin kencang; amankan barang ringan dan hindari area terbuka.",
    );
  } else if (maxWind >= 25) {
    advice.push("Waspadai angin kencang.");
  }
  if (maxTemp >= 35) {
    advice.push("Bawa air minum dan hindari paparan panas terlalu lama.");
  }
  if (minTemp <= 18) {
    advice.push("Bawa jaket atau pakaian hangat.");
  }
  if (advice.length === 0) {
    advice.push(
      plan.category === "outdoor"
        ? "Cuaca diprediksi aman; tetap pantau perubahan cuaca."
        : "Cuaca diprediksi aman.",
    );
  }

  return { level, label: LABELS[level], reasons, advice };
}
