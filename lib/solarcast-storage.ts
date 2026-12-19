import * as SecureStore from "expo-secure-store";

import type { SolarConfig, SolarForecast } from "./solcast";

const CONFIG_KEY = "solarcast.config.v1";
const FORECAST_KEY = "solarcast.forecast.v1";

export async function loadSolarConfig(): Promise<SolarConfig | null> {
  const raw = await SecureStore.getItemAsync(CONFIG_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SolarConfig;
    if (!parsed.apiKey || !parsed.rooftopResourceId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveSolarConfig(config: SolarConfig): Promise<void> {
  await SecureStore.setItemAsync(CONFIG_KEY, JSON.stringify(config), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function loadLastForecast(): Promise<SolarForecast | null> {
  const raw = await SecureStore.getItemAsync(FORECAST_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SolarForecast;
  } catch {
    return null;
  }
}

export async function saveLastForecast(forecast: SolarForecast): Promise<void> {
  await SecureStore.setItemAsync(FORECAST_KEY, JSON.stringify(forecast), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export function parseSolarConfig(input: {
  apiKey: string;
  rooftopResourceId: string;
}): SolarConfig {
  const apiKey = input.apiKey.trim();
  const rooftopResourceId = input.rooftopResourceId.trim();

  if (!apiKey) throw new Error("Enter your Solcast API key.");
  if (!rooftopResourceId) throw new Error("Enter the rooftop_resource_id from your Solcast Home PV site.");

  return { apiKey, rooftopResourceId };
}

// Which day a small widget is showing: 0 = today (primary), 1 = tomorrow.
// Stored per widget instance, and only for the current local date, so a
// widget flipped to tomorrow flips back to today overnight.
function widgetDayKey(widgetId: number): string {
  return `solarcast.widgetDay.${widgetId}`;
}

function localDateKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export async function loadWidgetDayOffset(widgetId: number): Promise<0 | 1> {
  try {
    const raw = await SecureStore.getItemAsync(widgetDayKey(widgetId));
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { offset?: number; dateKey?: string };
    return parsed.offset === 1 && parsed.dateKey === localDateKey() ? 1 : 0;
  } catch {
    return 0;
  }
}

export async function saveWidgetDayOffset(widgetId: number, offset: 0 | 1): Promise<void> {
  await SecureStore.setItemAsync(
    widgetDayKey(widgetId),
    JSON.stringify({ offset, dateKey: localDateKey() }),
    { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
  );
}

export async function clearWidgetDayOffset(widgetId: number): Promise<void> {
  await SecureStore.deleteItemAsync(widgetDayKey(widgetId)).catch(() => undefined);
}
