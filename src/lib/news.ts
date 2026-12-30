import type { NewsItem } from "../types/news";

interface Edition {
  hl: string;
  gl: string;
  ceid: string;
}

// Edisi Google News per negara (ISO alpha-2): berita lokal negara tersebut
const COUNTRY_EDITIONS: Record<string, Edition> = {
  ID: { hl: "id", gl: "ID", ceid: "ID:id" },
  US: { hl: "en-US", gl: "US", ceid: "US:en" },
  GB: { hl: "en-GB", gl: "GB", ceid: "GB:en" },
  CN: { hl: "zh-CN", gl: "CN", ceid: "CN:zh-Hans" },
  JP: { hl: "ja", gl: "JP", ceid: "JP:ja" },
  KR: { hl: "ko", gl: "KR", ceid: "KR:ko" },
  IN: { hl: "en-IN", gl: "IN", ceid: "IN:en" },
  AU: { hl: "en-AU", gl: "AU", ceid: "AU:en" },
  NZ: { hl: "en-NZ", gl: "NZ", ceid: "NZ:en" },
  DE: { hl: "de", gl: "DE", ceid: "DE:de" },
  FR: { hl: "fr", gl: "FR", ceid: "FR:fr" },
  IT: { hl: "it", gl: "IT", ceid: "IT:it" },
  ES: { hl: "es", gl: "ES", ceid: "ES:es" },
  NL: { hl: "nl", gl: "NL", ceid: "NL:nl" },
  TR: { hl: "tr", gl: "TR", ceid: "TR:tr" },
  CA: { hl: "en-CA", gl: "CA", ceid: "CA:en" },
  MX: { hl: "es-419", gl: "MX", ceid: "MX:es-419" },
  BR: { hl: "pt-BR", gl: "BR", ceid: "BR:pt-419" },
  ZA: { hl: "en-ZA", gl: "ZA", ceid: "ZA:en" },
  EG: { hl: "ar", gl: "EG", ceid: "EG:ar" },
  NG: { hl: "en-NG", gl: "NG", ceid: "NG:en" },
  KE: { hl: "en-KE", gl: "KE", ceid: "KE:en" },
  SG: { hl: "en-SG", gl: "SG", ceid: "SG:en" },
  MY: { hl: "en-MY", gl: "MY", ceid: "MY:en" },
  TH: { hl: "th", gl: "TH", ceid: "TH:th" },
  PH: { hl: "en-PH", gl: "PH", ceid: "PH:en" },
  VN: { hl: "vi", gl: "VN", ceid: "VN:vi" },
};

// Google News RSS tidak mengirim header CORS, jadi diambil lewat proxy Vite.
// Pencarian berita per kota memakai edisi negara + kata kunci kota 7 hari terakhir.
export function buildCityNewsUrl(
  city: string,
  countryCode: string | null,
): string | null {
  const e = countryCode ? COUNTRY_EDITIONS[countryCode.toUpperCase()] : undefined;
  const name = city.trim();
  if (!e || !name) return null;
  const q = encodeURIComponent(`"${name}" when:7d`);
  return `/gnews/rss/search?q=${q}&hl=${e.hl}&gl=${e.gl}&ceid=${e.ceid}`;
}

export function buildHeadlineNewsUrl(countryCode: string | null): string {
  const e = countryCode ? COUNTRY_EDITIONS[countryCode.toUpperCase()] : undefined;
  if (e) return `/gnews/rss?hl=${e.hl}&gl=${e.gl}&ceid=${e.ceid}`;

  // Negara di luar daftar edisi -> berita dunia (edisi internasional)
  return "/gnews/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en";
}

function splitTitle(raw: string): { title: string; source: string } {
  const i = raw.lastIndexOf(" - ");
  if (i === -1) return { title: raw, source: "Google News" };
  return { title: raw.slice(0, i), source: raw.slice(i + 3) };
}

function text(el: Element, tag: string): string {
  return (el.querySelector(tag)?.textContent?.trim() ?? "").replace(/&amp;/g, "&");
}

export function toNewsItems(xml: string): NewsItem[] {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("Format berita tidak valid");

  return Array.from(doc.querySelectorAll("item")).map((el, i) => {
    const { title, source } = splitTitle(text(el, "title"));
    const link = text(el, "link");
    const pubDate = new Date(text(el, "pubDate"));
    return {
      id: text(el, "guid") || link || String(i),
      title,
      // Redirect lewat proxy agar langsung ke artikel asli publisher
      url: link.startsWith("https://news.google.com/")
        ? `/resolve-news?url=${encodeURIComponent(link)}`
        : link,
      source,
      // pubDate Google News berformat GMT "Wed, 30 Dec 2026 02:23:47 GMT"
      publishedAt: Number.isNaN(pubDate.getTime()) ? "" : pubDate.toISOString(),
    };
  });
}

export const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function isFresh(item: NewsItem, now = Date.now()): boolean {
  const t = Date.parse(item.publishedAt);
  return !Number.isNaN(t) && now - t <= MAX_AGE_MS;
}

const CACHE_TTL = 10 * 60 * 1000;
const cache = new Map<string, { at: number; items: NewsItem[] }>();

async function fetchItems(url: string): Promise<NewsItem[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const now = Date.now();
  // when:7d di Google News hanya perkiraan, jadi saring ulang berdasarkan pubDate.
  return toNewsItems(await res.text())
    .filter((item) => isFresh(item, now))
    .slice(0, 12);
}

export async function fetchNews(
  city: string,
  countryCode: string | null,
): Promise<NewsItem[]> {
  const key = `${countryCode ?? "??"}:${city.trim().toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.items;

  const cityUrl = buildCityNewsUrl(city, countryCode);
  let items: NewsItem[] = cityUrl ? await fetchItems(cityUrl) : [];
  // Kota kecil kadang tidak punya hasil pencarian; pakai headline negara
  if (items.length === 0) {
    items = await fetchItems(buildHeadlineNewsUrl(countryCode));
  }
  cache.set(key, { at: Date.now(), items });
  return items;
}
