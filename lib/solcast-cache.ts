import * as SecureStore from "expo-secure-store";

import type { SolarConfig, SolarForecast } from "./solcast";

const CACHE_META_KEY = "solarcast.forecast.meta.v1";
export const SOLCAST_MIN_PULL_INTERVAL_MS = 6 * 60 * 60 * 1000;

type CacheMeta = {
  fetchedAt: number;
  configFingerprint: string;
  retryAfter?: number;
};

function fingerprint(config: SolarConfig): string {
  return [config.apiKey, config.latitude, config.longitude, config.capacityKw, config.tilt ?? "", config.azimuth ?? ""].join("|");
}

function localDateKey(now: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(now));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

async function loadMeta(): Promise<CacheMeta | null> {
  const raw = await SecureStore.getItemAsync(CACHE_META_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CacheMeta;
  } catch {
    return null;
  }
}

async function saveMeta(meta: CacheMeta): Promise<void> {
  await SecureStore.setItemAsync(CACHE_META_KEY, JSON.stringify(meta), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function getCachedForecast(config: SolarConfig, forecast: SolarForecast | null, now = Date.now()): Promise<SolarForecast | null> {
  const meta = await loadMeta();
  if (!forecast || !meta || meta.configFingerprint !== fingerprint(config)) return null;
  const dateChanged = forecast.today.dateKey !== localDateKey(now);
  const isFresh = now - meta.fetchedAt < SOLCAST_MIN_PULL_INTERVAL_MS;
  if (meta.retryAfter && now < meta.retryAfter) return forecast;
  return isFresh && !dateChanged ? forecast : null;
}

export async function markForecastFetched(config: SolarConfig): Promise<void> {
  await saveMeta({ fetchedAt: Date.now(), configFingerprint: fingerprint(config) });
}

export async function markRateLimited(retryAfterMs: number, config: SolarConfig): Promise<void> {
  const meta = (await loadMeta()) ?? { fetchedAt: 0, configFingerprint: fingerprint(config) };
  await saveMeta({ ...meta, configFingerprint: fingerprint(config), retryAfter: Date.now() + retryAfterMs });
}
