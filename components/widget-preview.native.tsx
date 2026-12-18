import { StyleSheet, Text, View } from "react-native";

import type { SolarForecast } from "@/lib/solcast";
import { SolarcastCard, COLORS } from "@/components/solarcast-card";

function previewForecast(): SolarForecast {
  return {
    today: { dateKey: "", label: "Today", kWh: 18.4, mood: "clear", moodLabel: "Big sunshine", cloudOpacity: null, precipitation: null },
    tomorrow: { dateKey: "", label: "Tomorrow", kWh: 12.7, mood: "mixed", moodLabel: "Mixed sunshine", cloudOpacity: null, precipitation: null },
    refreshedAt: new Date().toISOString(),
  };
}

export function WidgetPreviewCard() {
  const forecast = previewForecast();
  return (
    <View style={styles.previewShell}>
      <View style={styles.widgetHeader}>
        <Text style={styles.brand}>SOLARCAST</Text>
        <Text style={styles.openHint}>↗</Text>
      </View>
      <View style={styles.cardsRow}>
        <SolarcastCard forecast={forecast.today} compact />
        <SolarcastCard forecast={forecast.tomorrow} compact />
      </View>
      <Text style={styles.updated}>Updated just now</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  previewShell: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.line,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
  },
  widgetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 9 },
  brand: { color: COLORS.sun, fontSize: 11, fontWeight: "900", letterSpacing: 1.2 },
  openHint: { color: COLORS.mint, fontSize: 16 },
  cardsRow: { flexDirection: "row", gap: 8, minHeight: 132 },
  updated: { color: "#7890A8", fontSize: 10, marginTop: 8 },
});
