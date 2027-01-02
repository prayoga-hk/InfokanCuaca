import { useState } from "react";
import { CloudSun, Moon, Sun } from "lucide-react";
import { AlertManager } from "./components/AlertManager";
import { CurrentWeather } from "./components/CurrentWeather";
import { HourlyForecast } from "./components/HourlyForecast";
import { LegalPage } from "./components/LegalPage";
import { LocationPicker } from "./components/LocationPicker";
import { NewsList } from "./components/NewsList";
import { PlanManager } from "./components/PlanManager";
import { GoogleSignInButton } from "./components/GoogleSignInButton";
import { useNeonAuth } from "./hooks/useNeonAuth";
import { useTheme } from "./hooks/useTheme";
import { useUserLocation } from "./hooks/useUserLocation";
import { COUNTRIES, DEFAULT_PLACE, type Place } from "./lib/locations";

function HomePage({ token }: { token: string | null }) {
  const loc = useUserLocation();
  const [manual, setManual] = useState<Place | null>(null);

  const detected: Place | null =
    loc.lat !== null && loc.lon !== null && loc.countryCode
      ? {
          city: loc.city ?? loc.countryCode,
          countryCode: loc.countryCode,
          countryName:
            COUNTRIES.find((c) => c.code === loc.countryCode)?.name ??
            loc.countryCode,
          lat: loc.lat,
          lon: loc.lon,
        }
      : null;

  const place = manual ?? detected ?? DEFAULT_PLACE;
  const auto = manual === null;

  return (
    <>
      <div className="mb-4">
        <LocationPicker
          place={place}
          auto={auto}
          detecting={loc.loading}
          error={loc.error}
          onSelect={setManual}
          onAuto={() => {
            setManual(null);
            loc.detect();
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <CurrentWeather
            key={`${place.lat},${place.lon}`}
            lat={place.lat}
            lon={place.lon}
            city={`${place.city}, ${place.countryName}`}
          />
        </div>
        <div className="lg:col-span-2">
          <HourlyForecast
            key={`${place.lat},${place.lon}`}
            lat={place.lat}
            lon={place.lon}
          />
        </div>
        <div>
          <PlanManager place={place} token={token} />
        </div>
        <div>
          <AlertManager place={place} token={token} />
        </div>
        <div className="lg:col-span-2">
          <NewsList place={place} />
        </div>
      </div>
    </>
  );
}

function Footer() {
  return (
    <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-muted">
      <span>InfokanCuaca · Cuaca dan berita lokal</span>
      <nav aria-label="Informasi legal" className="flex gap-4">
        <a
          href="/privacy"
          className="transition-colors duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Kebijakan Privasi
        </a>
        <a
          href="/terms"
          className="transition-colors duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Ketentuan Layanan
        </a>
      </nav>
    </footer>
  );
}

export default function App() {
  const { theme, toggle } = useTheme();
  const auth = useNeonAuth();
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const legal =
    pathname === "/privacy"
      ? "privacy"
      : pathname === "/terms"
        ? "terms"
        : null;

  return (
    <main className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6 sm:py-8 lg:px-8 lg:py-10 2xl:px-12">
      <div className="w-full">
        <header className="mb-6 flex items-center justify-between gap-4">
          <a
            href="/"
            className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <CloudSun className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="font-serif text-xl font-medium tracking-tight text-ink">
                InfokanCuaca
              </h1>
              <p className="text-sm text-muted">Cuaca dan berita lokal</p>
            </div>
          </a>
          <div className="flex items-center gap-2">
            {auth.configured && !auth.user && (
              <GoogleSignInButton
                onCredential={(credential) =>
                  void auth.signInWithGoogle(credential)
                }
              />
            )}
            {auth.user && (
              <button
                type="button"
                onClick={auth.signOut}
                title={auth.user.email ?? undefined}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink transition duration-150 hover:bg-raised active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                Keluar akun
              </button>
            )}
            <button
              type="button"
              onClick={toggle}
              aria-label={
                theme === "dark"
                  ? "Aktifkan tema terang"
                  : "Aktifkan tema gelap"
              }
              className="group inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink transition duration-150 hover:bg-raised active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              {theme === "dark" ? (
                <Sun className="theme-icon h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Moon className="theme-icon h-4 w-4" strokeWidth={1.75} />
              )}
              <span className="hidden sm:inline">
                {theme === "dark" ? "Terang" : "Gelap"}
              </span>
            </button>
          </div>
        </header>

        {auth.error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-line bg-danger-soft p-3 text-sm text-danger"
          >
            {auth.error}
          </p>
        )}

        {legal ? (
          <LegalPage kind={legal} />
        ) : (
          <HomePage token={auth.token} />
        )}

        <Footer />
      </div>
    </main>
  );
}
