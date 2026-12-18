import { WidgetPreview } from "react-native-android-widget";

import { emptyForecast, renderSolarWidget } from "@/components/native-solar-widget";

export function WidgetPreviewCard({ width = 330, height = 180 }: { width?: number; height?: number }) {
  const forecast = emptyForecast();
  forecast.today.kWh = 18.4;
  forecast.today.moodLabel = "Big sunshine";
  forecast.today.mood = "clear";
  forecast.tomorrow.kWh = 12.7;
  forecast.tomorrow.moodLabel = "Mixed sunshine";
  forecast.tomorrow.mood = "mixed";
  forecast.refreshedAt = new Date().toISOString();
  return (
    <WidgetPreview
      width={width}
      height={height}
      showBorder
      highlightClickableAreas
      renderWidget={({ width: previewWidth, height: previewHeight }) =>
        renderSolarWidget(
          { widgetName: "SolarCastWidget", widgetId: 0, width: previewWidth, height: previewHeight, screenInfo: { screenHeightDp: 800, screenWidthDp: 400, density: 1, densityDpi: 160, fontScale: 1 } },
          forecast,
        )
      }
    />
  );
}
