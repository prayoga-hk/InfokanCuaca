import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { useGoogleAuth } from "../hooks/useGoogleAuth";
import {
  TOKEN_EXPIRED_MESSAGE,
  createCalendarEvent,
} from "../lib/googleCalendar";
import { addPlan, loadPlans, removePlan } from "../lib/plans";
import { assessPlan } from "../lib/planRisk";
import { fetchHourly } from "../lib/weather";
import { toLocationValue, type LocationValue, type Place } from "../lib/locations";
import type { Plan, PlanCategory, RiskLevel } from "../types/plan";
import type { HourlyResponse } from "../types/weather";
import { LocationSelect } from "./LocationSelect";

const INPUT_CLASS =
  "mt-1.5 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30";

const PRIMARY_BUTTON =
  "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink transition duration-150 hover:opacity-90 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60";

const SMALL_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition duration-150 hover:bg-raised active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60";

const RISK_TONE: Record<RiskLevel, string> = {
  safe: "border-accent/40 bg-accent-soft text-accent",
  caution: "border-warning/40 bg-warning-soft text-warning",
  danger: "border-danger/40 bg-danger-soft text-danger",
  out_of_range: "border-line bg-raised text-muted",
};

interface PlanForm {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  category: PlanCategory;
  location: LocationValue | null;
}

interface HourlyEntry {
  data: HourlyResponse | null;
  error: string | null;
}

function todayInput(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function initialForm(): PlanForm {
  return {
    title: "",
    date: todayInput(),
    startTime: "09:00",
    endTime: "10:00",
    category: "outdoor",
    location: null,
  };
}

const TIME_24H_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function validatePlan(form: PlanForm): string | null {
  if (!form.title.trim()) return "Judul wajib diisi.";
  if (!form.date) return "Tanggal wajib diisi.";
  if (!form.startTime || !form.endTime) {
    return "Jam mulai dan jam selesai wajib diisi.";
  }
  if (
    !TIME_24H_PATTERN.test(form.startTime) ||
    !TIME_24H_PATTERN.test(form.endTime)
  ) {
    return "Format jam harus HH:MM (24 jam), contoh 23:00.";
  }
  if (form.startTime === form.endTime) {
    return "Jam selesai harus setelah jam mulai.";
  }
  return null;
}

function isMidnightCrossing(plan: Pick<Plan, "startTime" | "endTime">): boolean {
  return plan.endTime < plan.startTime;
}

function formatTimeRange(plan: Pick<Plan, "startTime" | "endTime">): string {
  return isMidnightCrossing(plan)
    ? `${plan.startTime}–${plan.endTime} (+1 hari)`
    : `${plan.startTime}–${plan.endTime}`;
}

function formatPlanDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function PlanManager({
  place,
  token,
}: {
  place: Place;
  token: string | null;
}) {
  const auth = useGoogleAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [form, setForm] = useState<PlanForm>(initialForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [hourly, setHourly] = useState<Record<string, HourlyEntry>>({});
  const [plansError, setPlansError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPlans(token)
      .then((data) => {
        if (cancelled) return;
        setPlans(data);
        setPlansError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPlansError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    const seen = new Set<string>();
    for (const plan of plans) {
      const key = `${plan.lat},${plan.lon}`;
      if (seen.has(key)) continue;
      seen.add(key);
      fetchHourly(plan.lat, plan.lon)
        .then((data) => {
          if (!cancelled) {
            setHourly((prev) => ({ ...prev, [key]: { data, error: null } }));
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setHourly((prev) => ({
              ...prev,
              [key]: {
                data: null,
                error: err instanceof Error ? err.message : String(err),
              },
            }));
          }
        });
    }
    return () => {
      cancelled = true;
    };
  }, [plans]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const invalid = validatePlan(form);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    const location = form.location ?? toLocationValue(place);
    try {
      const plan = await addPlan(
        {
          title: form.title.trim(),
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
          location: location.location,
          lat: location.lat,
          lon: location.lon,
          category: form.category,
        },
        token,
      );
      setPlans((prev) => [...prev, plan]);
      setForm((prev) => ({ ...prev, title: "" }));
      setFormError(null);
    } catch (err) {
      setFormError(
        `Gagal menyimpan jadwal: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleRemove = async (id: string) => {
    try {
      setPlans(await removePlan(id, token));
      setFormError(null);
    } catch (err) {
      setFormError(
        `Gagal menghapus jadwal: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleSaveToGoogle = async (plan: Plan) => {
    setSavingId(plan.id);
    setCalendarError(null);
    setCreatedLink(null);
    const entry = hourly[`${plan.lat},${plan.lon}`];
    const risk = entry?.data ? assessPlan(plan, entry.data) : null;
    try {
      let token = await auth.getAccessToken();
      if (!token) {
        setCalendarError("Login Google dibatalkan. Jadwal tetap tersimpan.");
        return;
      }

      let link: string;
      try {
        link = await createCalendarEvent(token, plan, risk);
      } catch (err) {
        if (!(err instanceof Error) || err.message !== TOKEN_EXPIRED_MESSAGE) {
          throw err;
        }
        token = await auth.getAccessToken(true);
        if (!token) {
          setCalendarError("Login Google dibatalkan. Jadwal tetap tersimpan.");
          return;
        }
        link = await createCalendarEvent(token, plan, risk);
      }

      const opened = window.open(link, "_blank");
      if (opened) {
        opened.opener = null;
      } else {
        setCreatedLink(link);
      }
    } catch (err) {
      setCalendarError(
        `Gagal menyimpan ke Google Calendar: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setSavingId(null);
    }
  };

  const ordered = [...plans].sort((a, b) =>
    `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
  );

  return (
    <section className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-ink">Jadwal kegiatan</h2>
          <p className="mt-1 text-sm text-muted">
            Cek risiko cuaca dari prakiraan per jam. Simpan ke Google Calendar
            hanya jika Anda mau.
          </p>
        </div>
        {auth.token && (
          <button type="button" onClick={auth.signOut} className={SMALL_BUTTON}>
            Keluar dari Google Calendar
          </button>
        )}
      </div>

      {calendarError && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-line bg-danger-soft p-3 text-sm text-danger"
        >
          {calendarError}
        </p>
      )}

      {createdLink && (
        <p className="mt-4 rounded-xl border border-accent/40 bg-accent-soft p-3 text-sm text-accent">
          Event dibuat.{" "}
          <a
            href={createdLink}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline underline-offset-2"
          >
            Buka event di Google Calendar
          </a>
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-muted sm:col-span-2">
          Judul
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Mis. Futsal sore"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-muted">
          Tanggal
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-muted">
          Kategori
          <select
            value={form.category}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                category: e.target.value as PlanCategory,
              }))
            }
            className={INPUT_CLASS}
          >
            <option value="outdoor">Luar ruangan</option>
            <option value="indoor">Dalam ruangan</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-muted">
          Jam mulai
          <input
            type="text"
            value={form.startTime}
            onChange={(e) =>
              setForm((f) => ({ ...f, startTime: e.target.value }))
            }
            placeholder="HH:MM"
            inputMode="numeric"
            maxLength={5}
            pattern="([01]\d|2[0-3]):[0-5]\d"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-muted">
          Jam selesai
          <input
            type="text"
            value={form.endTime}
            onChange={(e) =>
              setForm((f) => ({ ...f, endTime: e.target.value }))
            }
            placeholder="HH:MM"
            inputMode="numeric"
            maxLength={5}
            pattern="([01]\d|2[0-3]):[0-5]\d"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-muted sm:col-span-2">
          Lokasi
          <LocationSelect
            value={form.location ?? toLocationValue(place)}
            onChange={(location) => setForm((f) => ({ ...f, location }))}
          />
        </label>

        <div className="sm:col-span-2">
          <button type="submit" className={PRIMARY_BUTTON}>
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Tambah jadwal
          </button>
        </div>
      </form>

      {formError && (
        <p role="alert" className="mt-3 text-xs text-danger">
          {formError}
        </p>
      )}

      <div className="mt-6">
        <h3 className="text-sm font-medium text-ink">Daftar jadwal</h3>
        {plansError ? (
          <p role="alert" className="mt-2 text-sm text-danger">
            Gagal memuat jadwal: {plansError}
          </p>
        ) : ordered.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Belum ada jadwal. Tambahkan kegiatan untuk melihat penilaian risiko
            cuaca.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {ordered.map((plan, index) => {
              const entry = hourly[`${plan.lat},${plan.lon}`];
              const risk = entry?.data ? assessPlan(plan, entry.data) : null;
              const saving = savingId === plan.id;
              return (
                <li
                  key={plan.id}
                  style={{
                    animationDelay: `calc(var(--motion-stagger) * ${Math.min(index, 8)})`,
                  }}
                  className="rise-in rounded-xl border border-line bg-raised p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-ink">
                        {plan.title}
                      </h4>
                      <p className="mt-1 text-xs text-muted">
                        {formatPlanDate(plan.date)} ·{" "}
                        {formatTimeRange(plan)} · {plan.location} ·{" "}
                        {plan.category === "outdoor"
                          ? "Luar ruangan"
                          : "Dalam ruangan"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveToGoogle(plan)}
                        disabled={saving}
                        aria-label={`Simpan ${plan.title} ke Google Calendar`}
                        className={SMALL_BUTTON}
                      >
                        <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {saving ? "Menyimpan…" : "Simpan ke Google Calendar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(plan.id)}
                        aria-label={`Hapus jadwal ${plan.title}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted transition duration-150 hover:text-danger active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Hapus
                      </button>
                    </div>
                  </div>

                  <div className="mt-3">
                    {entry?.error ? (
                      <p className="text-xs text-danger">
                        Gagal memuat prakiraan per jam: {entry.error}
                      </p>
                    ) : risk ? (
                      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                        <span
                          className={`inline-flex items-center rounded-lg border px-2 py-1 text-xs font-medium ${RISK_TONE[risk.level]}`}
                        >
                          {risk.label}
                        </span>
                        {risk.reasons.length > 0 ? (
                          <ul className="space-y-0.5 text-xs text-muted">
                            {risk.reasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                        ) : risk.level === "safe" ? (
                          <span className="text-xs text-muted">
                            Tidak ada kondisi cuaca yang melewati ambang batas.
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-xs text-muted">Menilai risiko cuaca…</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
