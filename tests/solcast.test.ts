import { describe, expect, it } from "vitest";

import { aggregateForecasts, classifyMood } from "@/lib/solcast";

describe("Solcast forecast aggregation", () => {
  it("sums hourly rooftop power into today and tomorrow kWh", () => {
    const result = aggregateForecasts(
      [
        { period_end: "2026-12-18T01:00:00.000Z", period: "PT60M", pv_power_rooftop: 3.2 },
        { period_end: "2026-12-18T02:00:00.000Z", period: "PT60M", pv_power_rooftop: 4.8 },
        { period_end: "2026-12-19T01:00:00.000Z", period: "PT60M", pv_power_rooftop: 2.5 },
      ],
      [
        { period_end: "2026-12-18T01:00:00.000Z", cloud_opacity: 0.1, precipitation_rate: 0 },
        { period_end: "2026-12-18T02:00:00.000Z", cloud_opacity: 0.2, precipitation_rate: 0 },
        { period_end: "2026-12-19T01:00:00.000Z", cloud_opacity: 0.6, precipitation_rate: 0 },
      ],
      new Date("2026-12-18T12:00:00.000Z"),
      5,
    );

    expect(result.today.kWh).toBe(8);
    expect(result.tomorrow.kWh).toBe(2.5);
    expect(result.today.mood).toBe("clear");
    expect(result.tomorrow.mood).toBe("mixed");
  });

  it("treats wet forecasts as stormy even when cloud opacity is missing", () => {
    expect(classifyMood(null, 1.2, 0, 5)).toEqual({ mood: "stormy", moodLabel: "Rainy outlook" });
  });

  it("derives a sunshine mood from production when weather data is unavailable", () => {
    expect(classifyMood(null, null, 24, 5)).toEqual({ mood: "clear", moodLabel: "Big sunshine" });
    expect(classifyMood(null, null, 3.5, 5)).toEqual({ mood: "cloudy", moodLabel: "Lower production" });
  });

  it("sums hobbyist 30-minute pv_estimate intervals into daily kWh", () => {
    const result = aggregateForecasts(
      [
        { period_end: "2026-12-18T01:00:00.000Z", pv_estimate: 4 },
        { period_end: "2026-12-18T01:30:00.000Z", pv_estimate: 2 },
      ],
      [],
      new Date("2026-12-18T12:00:00.000Z"),
    );

    expect(result.today.kWh).toBe(3);
  });
});
