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
