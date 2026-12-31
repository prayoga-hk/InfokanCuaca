import { ExternalLink } from "lucide-react";
import { useNews } from "../hooks/useNews";
import type { Place } from "../lib/locations";

function formatRelative(iso: string): string {
  if (!iso) return "";
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const diff = Math.max(0, Date.now() - time);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins}m lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}j lalu`;
  return `${Math.floor(hours / 24)}h lalu`;
}

export function NewsList({ place }: { place: Place }) {
  const { data, loading, error } = useNews(place.city, place.countryCode);

  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-medium text-ink">Berita</h2>
        <p className="text-xs text-muted">
          Mengikuti lokasi: {place.city}, {place.countryName}
        </p>
      </div>

      {loading && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-line/30 motion-safe:animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-line bg-danger-soft p-4 text-sm text-danger">
          Gagal memuat berita: {error}
        </div>
      )}

      {data && data.length === 0 && (
        <div className="mt-4 rounded-xl border border-line bg-raised p-4 text-sm text-muted">
          Tidak ada berita untuk wilayah ini.
        </div>
      )}

      {data && data.length > 0 && (
        <ul className="mt-2 grid grid-cols-1 gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((item, index) => (
            <li
              key={item.id}
              style={{
                animationDelay: `calc(var(--motion-stagger) * ${Math.min(index, 8)})`,
              }}
              className="rise-in border-t border-line"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col gap-3 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
              >
                <h3 className="line-clamp-3 text-base font-medium leading-snug text-ink transition-colors duration-150 group-hover:text-accent">
                  {item.title}
                </h3>
                <div className="flex items-center justify-between gap-3 text-xs text-muted">
                  <span className="min-w-0 truncate">
                    {item.source}
                    {item.publishedAt
                      ? ` · ${formatRelative(item.publishedAt)}`
                      : ""}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium text-accent">
                    Baca
                    <ExternalLink className="arrow-nudge h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
