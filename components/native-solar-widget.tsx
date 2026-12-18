"use no memo";

// This file builds a react-native-android-widget tree, which the library
// walks by calling these functions directly -- there is no React renderer
// and no hooks dispatcher. The React Compiler (experiments.reactCompiler)
// rewrites components to call its memo-cache hook, so a compiled DayBlock
// throws "Invalid hook call" everywhere except when renderWidget happened
// to be called during another component's render. That left the launcher
// widget transparent and made configure-save fail. Opt this module out of
// the compiler and keep these as raw functions.
import {
  FlexWidget,
  TextWidget,
  type WidgetInfo,
} from "react-native-android-widget";

import type { DailyForecast, SolarForecast } from "@/lib/solcast";
import { SOLCAST_TOOLKIT_URL } from "@/lib/solcast";

const MOOD_GLYPH: Record<DailyForecast["mood"], string> = {
  clear: "☀",
  bright: "◌",
  mixed: "◐",
  cloudy: "☁",
  stormy: "♒",
};

const MOOD_COLOR: Record<DailyForecast["mood"], `#${string}`> = {
  clear: "#FFD166",
  bright: "#F9B233",
  mixed: "#FF9F68",
  cloudy: "#A8B6C8",
  stormy: "#7F8CFF",
};

export function emptyForecast(): SolarForecast {
  return {
    today: { dateKey: "", label: "Today", kWh: 0, mood: "bright", moodLabel: "Add your Solcast key", cloudOpacity: null, precipitation: null },
    tomorrow: { dateKey: "", label: "Tomorrow", kWh: 0, mood: "mixed", moodLabel: "Configure widget", cloudOpacity: null, precipitation: null },
    refreshedAt: new Date(0).toISOString(),
  };
}

function refreshedLabel(refreshedAt: string): string {
  if (new Date(refreshedAt).getTime() === 0) return "Long-press to configure";
  return `Updated ${new Date(refreshedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

function DayBlock({ forecast, compact }: { forecast: DailyForecast; compact?: boolean }) {
  "use no memo";
  const color = MOOD_COLOR[forecast.mood];
  return (
    <FlexWidget style={{ flex: 1, padding: compact ? 8 : 12, backgroundColor: "#142B42", borderRadius: 18 }}>
      <FlexWidget style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <TextWidget text={forecast.label.toUpperCase()} style={{ color: "#AAB7C8", fontSize: compact ? 10 : 11, fontWeight: "bold" }} />
        <TextWidget text={MOOD_GLYPH[forecast.mood]} style={{ color, fontSize: compact ? 21 : 26 }} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", marginTop: compact ? 8 : 15 }}>
        <TextWidget text={forecast.kWh.toFixed(1)} style={{ color: "#F7F4EF", fontSize: compact ? 24 : 32, fontWeight: "bold" }} />
        <TextWidget text=" kWh" style={{ color: "#FFD166", fontSize: compact ? 11 : 13, fontWeight: "bold" }} />
      </FlexWidget>
      {!compact && <TextWidget text={forecast.moodLabel} style={{ color: "#AAB7C8", fontSize: 11, marginTop: 4 }} />}
    </FlexWidget>
  );
}

export function renderSolarWidget(info: WidgetInfo, forecast: SolarForecast) {
  "use no memo";
  const compact = info.width < 180 || info.height < 120;
  const tall = info.height >= 220;
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        padding: compact ? 10 : 14,
        backgroundColor: "#0D1B2A",
        borderRadius: 24,
        flexDirection: "column",
        justifyContent: "space-between",
      }}
      clickAction="OPEN_URI"
      clickActionData={{ uri: SOLCAST_TOOLKIT_URL }}
      accessibilityLabel="SolarCast forecast. Tap to open the Solcast Toolkit."
    >
      <FlexWidget style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <TextWidget text="SOLARCAST" style={{ color: "#FFD166", fontSize: compact ? 10 : 12, fontWeight: "bold", letterSpacing: 1 }} />
        <TextWidget text="↗" style={{ color: "#83E3C1", fontSize: 16 }} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: tall ? "row" : "column", flex: 1, flexGap: compact ? 7 : 10, marginTop: 10 }}>
        {DayBlock({ forecast: forecast.today, compact })}
        {!compact && DayBlock({ forecast: forecast.tomorrow, compact: false })}
      </FlexWidget>
      <TextWidget text={refreshedLabel(forecast.refreshedAt)} style={{ color: "#7890A8", fontSize: 10, marginTop: 9 }} />
    </FlexWidget>
  );
}
