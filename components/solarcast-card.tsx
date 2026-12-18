import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import type { DailyForecast } from "@/lib/solcast";

type Props = {
  forecast: DailyForecast;
  compact?: boolean;
};

const MOOD_ICON: Record<DailyForecast["mood"], keyof typeof Ionicons.glyphMap> = {
  clear: "sunny",
  bright: "sunny-outline",
  mixed: "partly-sunny",
  cloudy: "cloudy",
  stormy: "rainy",
};

const MOOD_COLOR: Record<DailyForecast["mood"], string> = {
  clear: "#FFD166",
  bright: "#F9B233",
  mixed: "#FF9F68",
  cloudy: "#A8B6C8",
  stormy: "#7F8CFF",
};

export function moodIcon(mood: DailyForecast["mood"]): keyof typeof Ionicons.glyphMap {
  return MOOD_ICON[mood];
}

export function SolarcastCard({ forecast, compact = false }: Props) {
  const color = MOOD_COLOR[forecast.mood];
  return (
    <View style={[styles.card, compact && styles.compactCard]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.day}>{forecast.label}</Text>
          <Text style={styles.mood}>{forecast.moodLabel}</Text>
        </View>
        <View style={[styles.iconBubble, { backgroundColor: `${color}28` }]}>
          <Ionicons name={MOOD_ICON[forecast.mood]} size={compact ? 24 : 30} color={color} />
        </View>
      </View>
      <View style={styles.valueRow}>
        <Text style={[styles.value, compact && styles.compactValue]}>{forecast.kWh.toFixed(1)}</Text>
        <Text style={styles.unit}>kWh</Text>
      </View>
      {!compact && (
        <View style={styles.weatherRow}>
          <Text style={styles.weatherText}>
            {forecast.cloudOpacity === null ? "Production-based outlook" : `${Math.round(forecast.cloudOpacity * 100)}% cloud cover`}
          </Text>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={styles.weatherText}>Solcast estimate</Text>
        </View>
      )}
    </View>
  );
}

export const COLORS = {
  ink: "#F7F4EF",
  muted: "#AAB7C8",
  navy: "#0D1B2A",
  navySoft: "#142B42",
  sun: "#FFD166",
  coral: "#FF8A65",
  mint: "#83E3C1",
  line: "#27415B",
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.navySoft,
    borderColor: COLORS.line,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    flex: 1,
    minHeight: 164,
  },
  compactCard: { minHeight: 132, padding: 14, borderRadius: 20 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  day: { color: COLORS.ink, fontSize: 16, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.8 },
  mood: { color: COLORS.muted, fontSize: 12, marginTop: 5 },
  iconBubble: { width: 48, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  valueRow: { flexDirection: "row", alignItems: "baseline", marginTop: 20 },
  value: { color: COLORS.ink, fontSize: 38, fontWeight: "900", letterSpacing: -1.4 },
  compactValue: { fontSize: 28, marginTop: 8 },
  unit: { color: COLORS.sun, fontSize: 15, fontWeight: "800", marginLeft: 5 },
  weatherRow: { flexDirection: "row", alignItems: "center", marginTop: 13 },
  weatherText: { color: COLORS.muted, fontSize: 11 },
  dot: { width: 4, height: 4, borderRadius: 2, marginHorizontal: 7 },
});
