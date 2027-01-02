import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { checkAlerts, type AlertMatch } from "../lib/alertCheck";
import {
  ALERT_METRICS,
  ALERT_METRIC_ORDER,
  addAlert,
  loadAlerts,
  removeAlert,
  toggleAlert,
} from "../lib/alerts";
import { toLocationValue, type LocationValue, type Place } from "../lib/locations";
import type { AlertMetric, AlertRule } from "../types/alert";
import { LocationSelect } from "./LocationSelect";

const INPUT_CLASS =
  "mt-1.5 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-ink outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30";

const PRIMARY_BUTTON =
  "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink transition duration-150 hover:opacity-90 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60";

const DEFAULT_THRESHOLD: Record<AlertMetric, string> = {
  rain: "70",
  temp_high: "35",
  temp_low: "18",
  wind: "40",
};

function validateAlert(
  label: string,
  threshold: number,
  metric: AlertMetric,
): string | null {
  if (!label.trim()) return "Label wajib diisi.";
  if (!Number.isFinite(threshold)) return "Ambang batas harus berupa angka.";
  if (metric === "rain" && (threshold < 0 || threshold > 100)) {
    return "Ambang peluang hujan harus 0–100%.";
  }
  if ((metric === "rain" || metric === "wind") && threshold < 0) {
    return "Ambang batas tidak boleh negatif.";
  }
  return null;
}

export function AlertManager({
  place,
  token,
}: {
  place: Place;
  token: string | null;
}) {
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [label, setLabel] = useState("");
  const [metric, setMetric] = useState<AlertMetric>("rain");
  const [thresholdInput, setThresholdInput] = useState(DEFAULT_THRESHOLD.rain);
  const [locationOverride, setLocationOverride] = useState<LocationValue | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    key: string;
    matches: AlertMatch[];
    errors: string[];
  } | null>(null);
  const notified = useRef(new Set<string>());

  useEffect(() => {
    let cancelled = false;
    loadAlerts(token)
      .then((data) => {
        if (cancelled) return;
        setRules(data);
        setRulesError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRulesError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const requestKey = JSON.stringify(
    rules
      .filter((rule) => rule.enabled)
      .map((rule) => [rule.id, rule.metric, rule.threshold, rule.lat, rule.lon]),
  );
  const checking = result?.key !== requestKey;
  const matches = checking ? [] : (result?.matches ?? []);
  const checkErrors = checking ? [] : (result?.errors ?? []);

  useEffect(() => {
    let cancelled = false;
    checkAlerts(rules)
      .then((res) => {
        if (cancelled) return;
        setResult({ key: requestKey, matches: res.matches, errors: res.errors });
        if (
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          for (const match of res.matches) {
            const notifyKey = `${match.ruleId}|${match.message}`;
            if (notified.current.has(notifyKey)) continue;
            notified.current.add(notifyKey);
            try {
              new Notification(`Peringatan cuaca: ${match.label}`, {
                body: match.message,
              });
            } catch {
              // notifikasi browser opsional
            }
          }
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setResult({
          key: requestKey,
          matches: [],
          errors: [err instanceof Error ? err.message : String(err)],
        });
      });
    return () => {
      cancelled = true;
    };
  }, [rules, requestKey]);

  const handleMetricChange = (next: AlertMetric) => {
    setMetric(next);
    setThresholdInput(DEFAULT_THRESHOLD[next]);
  };

  const location = locationOverride ?? toLocationValue(place);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const threshold = Number(thresholdInput);
    const invalid =
      thresholdInput.trim() === ""
        ? "Ambang batas wajib diisi."
        : validateAlert(label, threshold, metric);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    try {
      const rule = await addAlert(
        {
          label: label.trim(),
          metric,
          threshold,
          location: location.location,
          lat: location.lat,
          lon: location.lon,
        },
        token,
      );
      setRules((prev) => [...prev, rule]);
      setLabel("");
      setThresholdInput(DEFAULT_THRESHOLD[metric]);
      setFormError(null);
      // Izin notifikasi hanya diminta saat pengguna menambah aturan.
      if ("Notification" in window && Notification.permission === "default") {
        try {
          void Notification.requestPermission();
        } catch {
          // browser tanpa Promise-based Notification tetap jalan
        }
      }
    } catch (err) {
      setFormError(
        `Gagal menyimpan aturan: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    try {
      setRules(await toggleAlert(id, enabled, token));
      setFormError(null);
    } catch (err) {
      setFormError(
        `Gagal memperbarui aturan: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleRemove = async (id: string) => {
    try {
      setRules(await removeAlert(id, token));
      setFormError(null);
    } catch (err) {
      setFormError(
        `Gagal menghapus aturan: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const unit = ALERT_METRICS[metric].unit;

  return (
    <section className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
      <div>
        <h2 className="text-base font-medium text-ink">Peringatan cuaca</h2>
        <p className="mt-1 text-sm text-muted">
          Dapatkan peringatan saat prakiraan 6 jam ke depan melewati ambang
          batas yang Anda tentukan.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-muted sm:col-span-2">
          Label
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Mis. Hujan saat berangkat"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-muted">
          Metrik
          <select
            value={metric}
            onChange={(e) => handleMetricChange(e.target.value as AlertMetric)}
            className={INPUT_CLASS}
          >
            {ALERT_METRIC_ORDER.map((value) => (
              <option key={value} value={value}>
                {ALERT_METRICS[value].label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-muted">
          Ambang batas ({unit})
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-muted sm:col-span-2">
          Lokasi
          <LocationSelect value={location} onChange={setLocationOverride} />
        </label>

        <div className="sm:col-span-2">
          <button type="submit" className={PRIMARY_BUTTON}>
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Tambah aturan
          </button>
        </div>
      </form>

      {formError && (
        <p role="alert" className="mt-3 text-xs text-danger">
          {formError}
        </p>
      )}

      <div className="mt-6">
        <h3 className="text-sm font-medium text-ink">Peringatan aktif</h3>
        {checking ? (
          <p className="mt-2 text-sm text-muted">
            Memeriksa prakiraan 6 jam ke depan…
          </p>
        ) : (
          <>
            {matches.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                Tidak ada peringatan yang cocok dalam 6 jam ke depan.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {matches.map((match, index) => (
                  <li
                    key={match.ruleId}
                    style={{
                      animationDelay: `calc(var(--motion-stagger) * ${Math.min(index, 8)})`,
                    }}
                    className="rise-in rounded-xl border border-warning/40 bg-warning-soft p-3 text-sm text-warning"
                  >
                    <p className="font-medium">{match.label}</p>
                    <p className="mt-0.5 text-xs">{match.message}</p>
                  </li>
                ))}
              </ul>
            )}
            {checkErrors.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-danger">
                {checkErrors.map((err) => (
                  <li key={err}>Gagal memeriksa peringatan: {err}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="mt-6">
        <h3 className="text-sm font-medium text-ink">Aturan tersimpan</h3>
        {rulesError ? (
          <p role="alert" className="mt-2 text-sm text-danger">
            Gagal memuat aturan: {rulesError}
          </p>
        ) : rules.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Belum ada aturan peringatan.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {rules.map((rule, index) => {
              const meta = ALERT_METRICS[rule.metric];
              const op = rule.metric === "temp_low" ? "≤" : "≥";
              return (
                <li
                  key={rule.id}
                  style={{
                    animationDelay: `calc(var(--motion-stagger) * ${Math.min(index, 8)})`,
                  }}
                  className="rise-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-raised p-3"
                >
                  <label className="flex items-start gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => handleToggle(rule.id, !rule.enabled)}
                      aria-label={`Aktifkan aturan ${rule.label}`}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                    />
                    <span>
                      <span className="block font-medium">{rule.label}</span>
                      <span className="block text-xs text-muted">
                        {meta.label} {op} {rule.threshold}
                        {meta.unit} · {rule.location}
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemove(rule.id)}
                    aria-label={`Hapus aturan ${rule.label}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted transition duration-150 hover:text-danger active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Hapus
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
