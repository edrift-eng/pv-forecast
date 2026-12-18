import { fetchSolarForecast, type SolarConfig, type SolarForecast, type SolcastError } from "./solcast";
import { getCachedForecast, markForecastFetched, markRateLimited, SOLCAST_MIN_PULL_INTERVAL_MS } from "./solcast-cache";
import { loadLastForecast, saveLastForecast } from "./solarcast-storage";

export async function getSolarForecast(config: SolarConfig, options: { force?: boolean } = {}): Promise<{ forecast: SolarForecast; fromCache: boolean }> {
  const cached = await loadLastForecast();
  if (!options.force) {
    const fresh = await getCachedForecast(config, cached);
    if (fresh) return { forecast: fresh, fromCache: true };
  }

  try {
    const forecast = await fetchSolarForecast(config);
    await saveLastForecast(forecast);
    await markForecastFetched(config);
    return { forecast, fromCache: false };
  } catch (error) {
    const solcastError = error as Partial<SolcastError>;
    if (solcastError.status === 429) {
      await markRateLimited(solcastError.retryAfterMs ?? SOLCAST_MIN_PULL_INTERVAL_MS, config);
    }
    if (cached) return { forecast: cached, fromCache: true };
    throw error;
  }
}
