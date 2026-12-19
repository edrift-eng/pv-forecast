export const SOLCAST_BASE_URL = "https://api.solcast.com.au";
export const SOLCAST_TOOLKIT_URL = "https://toolkit.solcast.com.au/";

export type SolarConfig = {
  apiKey: string;
  rooftopResourceId: string;
};

type ForecastRecord = {
  period_end?: string;
  period?: string;
  pv_power_rooftop?: number;
  pv_estimate?: number;
  cloud_opacity?: number;
  weather_type?: number | string;
  precipitation_rate?: number;
};

type SolcastResponse = {
  forecasts?: ForecastRecord[];
  estimated_actuals?: ForecastRecord[];
};

export class SolcastError extends Error {
  status: number;
  retryAfterMs?: number;

  constructor(status: number, message: string, retryAfterMs?: number) {
    super(message);
    this.name = "SolcastError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export type ProductionMood = "clear" | "bright" | "mixed" | "cloudy" | "stormy";

export type DailyForecast = {
  dateKey: string;
  label: string;
  kWh: number;
  mood: ProductionMood;
  moodLabel: string;
  cloudOpacity: number | null;
  precipitation: number | null;
};

export type SolarForecast = {
  today: DailyForecast;
  tomorrow: DailyForecast;
  refreshedAt: string;
};

function dateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

function periodHours(period?: string, fallbackMinutes = 60): number {
  const minutes = Number(period?.match(/^PT(\d+)M$/)?.[1] ?? fallbackMinutes);
  return minutes / 60;
}

function readableDay(date: Date, offset: number): string {
  return new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(addDays(date, offset));
}

function recordDateKey(record: ForecastRecord): string | null {
  if (!record.period_end) return null;
  const parsed = new Date(record.period_end);
  return Number.isNaN(parsed.getTime()) ? null : dateKey(parsed);
}

export function classifyMood(
  cloudOpacity: number | null,
  precipitation: number | null,
  kWh: number,
  capacityKw: number,
): { mood: ProductionMood; moodLabel: string } {
  if ((precipitation ?? 0) > 0.6) return { mood: "stormy", moodLabel: "Rainy outlook" };
  if ((cloudOpacity ?? 0) >= 0.72) return { mood: "cloudy", moodLabel: "Cloudy skies" };
  if ((cloudOpacity ?? 0) >= 0.42) return { mood: "mixed", moodLabel: "Mixed sunshine" };
  if (cloudOpacity !== null && cloudOpacity <= 0.2) {
    return { mood: "clear", moodLabel: "Big sunshine" };
  }
  if (cloudOpacity === null && precipitation === null) {
    const equivalentSunHours = capacityKw > 0 ? kWh / capacityKw : 0;
    if (equivalentSunHours >= 4.5) return { mood: "clear", moodLabel: "Big sunshine" };
    if (equivalentSunHours >= 3) return { mood: "bright", moodLabel: "Bright production" };
    if (equivalentSunHours >= 1.5) return { mood: "mixed", moodLabel: "Mixed sunshine" };
    if (equivalentSunHours >= 0.6) return { mood: "cloudy", moodLabel: "Lower production" };
    return { mood: "stormy", moodLabel: "Very low production" };
  }
  return { mood: "bright", moodLabel: "Bright production" };
}

export function aggregateForecasts(
  powerRecords: ForecastRecord[],
  weatherRecords: ForecastRecord[],
  now = new Date(),
  capacityKw = 1,
): SolarForecast {
  const todayKey = dateKey(now);
  const tomorrowKey = dateKey(addDays(now, 1));
  const keys = [todayKey, tomorrowKey];
  const byDay = new Map<string, { kWh: number; clouds: number[]; rain: number[] }>();
  keys.forEach((key) => byDay.set(key, { kWh: 0, clouds: [], rain: [] }));

  for (const record of powerRecords) {
    const key = recordDateKey(record);
    const day = key ? byDay.get(key) : undefined;
    if (!day) continue;
    const isHobbyistEstimate = record.pv_estimate !== undefined;
    const powerKw = Number(record.pv_estimate ?? record.pv_power_rooftop ?? 0);
    if (Number.isFinite(powerKw)) day.kWh += Math.max(0, powerKw) * periodHours(record.period, isHobbyistEstimate ? 30 : 60);
  }

  for (const record of weatherRecords) {
    const key = recordDateKey(record);
    const day = key ? byDay.get(key) : undefined;
    if (!day) continue;
    if (typeof record.cloud_opacity === "number") day.clouds.push(record.cloud_opacity);
    if (typeof record.precipitation_rate === "number") day.rain.push(record.precipitation_rate);
  }

  const makeDay = (key: string, offset: number): DailyForecast => {
    const values = byDay.get(key) ?? { kWh: 0, clouds: [], rain: [] };
    const cloudOpacity = values.clouds.length
      ? values.clouds.reduce((sum, value) => sum + value, 0) / values.clouds.length
      : null;
    const precipitation = values.rain.length
      ? values.rain.reduce((sum, value) => sum + value, 0) / values.rain.length
      : null;
    const mood = classifyMood(cloudOpacity, precipitation, values.kWh, capacityKw);
    return {
      dateKey: key,
      label: readableDay(now, offset),
      kWh: Math.round(values.kWh * 10) / 10,
      mood: mood.mood,
      moodLabel: mood.moodLabel,
      cloudOpacity,
      precipitation,
    };
  };

  return { today: makeDay(todayKey, 0), tomorrow: makeDay(tomorrowKey, 1), refreshedAt: new Date().toISOString() };
}

/**
 * Merge estimated actuals (elapsed intervals) with forecasts (future
 * intervals) into one series per interval.
 *
 * The forecasts endpoint only returns intervals from the present onwards,
 * so summing it alone gives today's *remaining* production, which shrinks
 * all day towards zero at night. Adding the estimated actuals for the
 * elapsed part of today gives the total daily production estimate.
 * Intervals are keyed by period_end so an interval present in both
 * responses is counted once: actuals win for elapsed intervals, forecasts
 * win for future ones.
 */
export function combineActualsAndForecasts(
  actuals: ForecastRecord[],
  forecasts: ForecastRecord[],
  now = new Date(),
): ForecastRecord[] {
  const byPeriodEnd = new Map<string, ForecastRecord>();
  for (const record of actuals) {
    if (!record.period_end) continue;
    if (new Date(record.period_end).getTime() <= now.getTime()) {
      byPeriodEnd.set(record.period_end, record);
    }
  }
  for (const record of forecasts) {
    if (!record.period_end) continue;
    if (new Date(record.period_end).getTime() > now.getTime()) {
      byPeriodEnd.set(record.period_end, record);
    }
  }
  return [...byPeriodEnd.values()].sort((a, b) =>
    String(a.period_end).localeCompare(String(b.period_end)),
  );
}

async function fetchRecords(
  path: string,
  config: SolarConfig,
  params: Record<string, string | number | undefined>,
  responseKey: keyof SolcastResponse,
): Promise<ForecastRecord[]> {
  const query = new URLSearchParams({
    format: "json",
    ...Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)])),
  });
  const response = await fetch(`${SOLCAST_BASE_URL}${path}?${query.toString()}`, {
    headers: { Authorization: `Bearer ${config.apiKey}`, Accept: "application/json" },
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    const retryAfterSeconds = Number(response.headers.get("Retry-After") ?? "0");
    const suffix = response.status === 402
      ? " Your Solcast transaction allowance may be exhausted; check the Toolkit subscription page."
      : response.status === 429
        ? " Solcast asked the app to slow down; the cached forecast will be used until retry is allowed."
        : "";
    throw new SolcastError(
      response.status,
      `Solcast returned ${response.status}.${suffix}${detail ? ` ${detail.slice(0, 140)}` : ""}`,
      retryAfterSeconds > 0 ? retryAfterSeconds * 1000 : undefined,
    );
  }
  const body = (await response.json()) as SolcastResponse;
  return body[responseKey] ?? [];
}

export async function fetchSolarForecast(config: SolarConfig): Promise<SolarForecast> {
  const sitePath = `/rooftop_sites/${encodeURIComponent(config.rooftopResourceId)}`;
  // Hobbyist accounts use a registered rooftop resource. Weather/radiation
  // and location-based commercial endpoints are not part of this free plan.
  // Forecasts cover from now onwards; estimated actuals cover the elapsed
  // part of today, so together they give total daily production. That is
  // two API requests per pull -- the 6-hour cache in solcast-service keeps
  // that within the hobbyist allowance.
  const [forecasts, actuals] = await Promise.all([
    fetchRecords(`${sitePath}/forecasts`, config, {}, "forecasts"),
    // If actuals are unavailable, fall back to forecast-only rather than
    // failing the whole refresh; today will read as remaining production
    // until the next successful pull.
    fetchRecords(`${sitePath}/estimated_actuals`, config, { hours: 48 }, "estimated_actuals").catch(
      () => [] as ForecastRecord[],
    ),
  ]);
  const now = new Date();
  return aggregateForecasts(combineActualsAndForecasts(actuals, forecasts, now), [], now);
}
