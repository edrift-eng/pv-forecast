import * as SecureStore from "expo-secure-store";

import type { SolarConfig, SolarForecast } from "./solcast";

const CONFIG_KEY = "solarcast.config.v1";
const FORECAST_KEY = "solarcast.forecast.v1";

export async function loadSolarConfig(): Promise<SolarConfig | null> {
  const raw = await SecureStore.getItemAsync(CONFIG_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SolarConfig;
    if (!parsed.apiKey || !Number.isFinite(parsed.latitude) || !Number.isFinite(parsed.longitude)) return null;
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
  latitude: string;
  longitude: string;
  capacityKw: string;
  tilt: string;
  azimuth: string;
}): SolarConfig {
  const apiKey = input.apiKey.trim();
  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  const capacityKw = Number(input.capacityKw);
  const tilt = input.tilt.trim() ? Number(input.tilt) : undefined;
  const azimuth = input.azimuth.trim() ? Number(input.azimuth) : undefined;

  if (!apiKey) throw new Error("Enter your Solcast API key.");
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new Error("Latitude must be between -90 and 90.");
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error("Longitude must be between -180 and 180.");
  if (!Number.isFinite(capacityKw) || capacityKw <= 0) throw new Error("PV capacity must be greater than 0 kW.");
  if (tilt !== undefined && (!Number.isFinite(tilt) || tilt < 0 || tilt > 90)) throw new Error("Tilt must be between 0 and 90 degrees.");
  if (azimuth !== undefined && (!Number.isFinite(azimuth) || azimuth < -180 || azimuth > 180)) throw new Error("Azimuth must be between -180 and 180 degrees.");

  return { apiKey, latitude, longitude, capacityKw, tilt, azimuth };
}
