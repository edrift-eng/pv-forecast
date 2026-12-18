import { StyleSheet, Text, View } from "react-native";

import { SolarcastCard, COLORS } from "@/components/solarcast-card";
import type { SolarForecast } from "@/lib/solcast";

const SAMPLE: SolarForecast = {
  today: { dateKey: "", label: "Today", kWh: 18.4, mood: "clear", moodLabel: "Big sunshine", cloudOpacity: 0.08, precipitation: 0 },
  tomorrow: { dateKey: "", label: "Tomorrow", kWh: 12.7, mood: "mixed", moodLabel: "Mixed sunshine", cloudOpacity: 0.5, precipitation: 0 },
  refreshedAt: new Date().toISOString(),
};

export function WidgetPreviewCard() {
  return (
    <View style={styles.shell}>
      <View style={styles.header}>
        <Text style={styles.brand}>SOLARCAST</Text>
        <Text style={styles.link}>Tap → toolkit</Text>
      </View>
      <View style={styles.cards}>
        <SolarcastCard forecast={SAMPLE.today} compact />
        <SolarcastCard forecast={SAMPLE.tomorrow} compact />
      </View>
      <Text style={styles.updated}>Updated today at 9:42 AM · hourly refresh</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { backgroundColor: COLORS.navy, borderRadius: 26, borderColor: COLORS.line, borderWidth: 1, padding: 14, maxWidth: 540 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  brand: { color: COLORS.sun, fontSize: 12, fontWeight: "900", letterSpacing: 1.2 },
  link: { color: COLORS.mint, fontSize: 11, fontWeight: "700" },
  cards: { flexDirection: "row", gap: 9 },
  updated: { color: "#7890A8", fontSize: 10, marginTop: 10 },
});
