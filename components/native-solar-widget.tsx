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

type DaySize = "small" | "medium" | "large";

function DayBlock({
  forecast,
  size,
  showMood,
}: {
  forecast: DailyForecast;
  size: DaySize;
  showMood: boolean;
}) {
  "use no memo";
  const color = MOOD_COLOR[forecast.mood];
  const large = size === "large";
  return (
    <FlexWidget
      style={{
        flex: 1,
        padding: large ? 14 : 10,
        backgroundColor: "#142B42",
        borderRadius: 18,
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <FlexWidget style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <TextWidget
          text={forecast.label.toUpperCase()}
          maxLines={1}
          truncate="END"
          style={{ color: "#AAB7C8", fontSize: large ? 12 : 10, fontWeight: "bold" }}
        />
        <TextWidget text={MOOD_GLYPH[forecast.mood]} style={{ color, fontSize: large ? 28 : 20 }} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", marginTop: large ? 10 : 4 }}>
        <TextWidget
          text={forecast.kWh.toFixed(1)}
          maxLines={1}
          style={{ color: "#F7F4EF", fontSize: large ? 36 : 26, fontWeight: "bold" }}
        />
        <TextWidget text=" kWh" style={{ color: "#FFD166", fontSize: large ? 14 : 12, fontWeight: "bold" }} />
      </FlexWidget>
      {showMood && (
        <TextWidget
          text={forecast.moodLabel}
          maxLines={1}
          truncate="END"
          style={{ color: "#AAB7C8", fontSize: large ? 12 : 10, marginTop: 3 }}
        />
      )}
    </FlexWidget>
  );
}

export const TOGGLE_DAY_ACTION = "TOGGLE_DAY";

export function renderSolarWidget(info: WidgetInfo, forecast: SolarForecast, dayOffset: 0 | 1 = 0) {
  "use no memo";
  // Layout by the placed shape, not just thresholds: the old logic stacked
  // the two days vertically in the wide-but-short medium widget (squeezing
  // both into empty pills) and spent ~40dp on a title + footer in the small
  // widget, clipping the kWh figure. No title now; the whole widget is the
  // tap target.
  const { width, height } = info;
  const wide = width >= height * 1.4;
  const small = !wide && width < 200 && height < 200;
  const size: DaySize = small ? "small" : wide && height < 200 ? "medium" : "large";
  const showMood = height >= 130;
  const showFooter = height >= 125;
  // Small widget: today is primary; tapping flips to tomorrow and back.
  // Android launchers own swipe gestures on widgets, so a tap is the
  // reliable equivalent -- the footer says so and dots show which day.
  const primary = dayOffset === 1 ? forecast.tomorrow : forecast.today;

  return (
    <FlexWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        padding: size === "large" ? 14 : 10,
        backgroundColor: "#0D1B2A",
        borderRadius: 24,
        flexDirection: "column",
        justifyContent: "space-between",
      }}
      clickAction={small ? TOGGLE_DAY_ACTION : "OPEN_URI"}
      clickActionData={small ? {} : { uri: SOLCAST_TOOLKIT_URL }}
      accessibilityLabel={
        small
          ? "SolarCast forecast. Tap to switch between today and tomorrow."
          : "SolarCast forecast. Tap to open the Solcast Toolkit."
      }
    >
      <FlexWidget
        style={{
          flexDirection: small ? "column" : "row",
          flex: 1,
          flexGap: size === "large" ? 10 : 8,
        }}
      >
        {DayBlock({ forecast: small ? primary : forecast.today, size, showMood })}
        {!small && DayBlock({ forecast: forecast.tomorrow, size, showMood })}
      </FlexWidget>
      {showFooter && small && (
        <FlexWidget
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 7,
          }}
        >
          <TextWidget
            text={dayOffset === 1 ? "○●  Tap for today" : "●○  Tap for tomorrow"}
            maxLines={1}
            style={{ color: "#7890A8", fontSize: 10 }}
          />
          <FlexWidget
            clickAction="OPEN_URI"
            clickActionData={{ uri: SOLCAST_TOOLKIT_URL }}
            accessibilityLabel="Open the Solcast Toolkit"
            style={{ paddingHorizontal: 8, paddingVertical: 2 }}
          >
            <TextWidget text="↗" style={{ color: "#83E3C1", fontSize: 14 }} />
          </FlexWidget>
        </FlexWidget>
      )}
      {showFooter && !small && (
        <TextWidget
          text={refreshedLabel(forecast.refreshedAt)}
          maxLines={1}
          style={{ color: "#7890A8", fontSize: 10, marginTop: 7 }}
        />
      )}
    </FlexWidget>
  );
}
