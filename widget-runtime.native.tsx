import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  registerWidgetConfigurationScreen,
  registerWidgetTaskHandler,
  requestWidgetUpdate,
} from "react-native-android-widget";

import { emptyForecast, renderSolarWidget } from "@/components/native-solar-widget";
import { getSolarForecast } from "@/lib/solcast-service";
import { loadLastForecast, loadSolarConfig, parseSolarConfig, saveSolarConfig } from "@/lib/solarcast-storage";

function WidgetConfigurationScreen({ widgetInfo, renderWidget, setResult }: any) {
  const [apiKey, setApiKey] = useState("");
  const [rooftopResourceId, setRooftopResourceId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void loadSolarConfig().then((config) => {
      if (!config) return;
      setApiKey(config.apiKey);
      setRooftopResourceId(config.rooftopResourceId);
    });
  }, []);

  const save = async () => {
    try {
      const config = parseSolarConfig({ apiKey, rooftopResourceId });
      await saveSolarConfig(config);
      setMessage("Saved. Refreshing your widget…");
      await requestWidgetUpdate({
        widgetName: widgetInfo.widgetName,
        renderWidget: async (info: any) => {
          try {
            const result = await getSolarForecast(config, { force: true });
            return renderSolarWidget(info, result.forecast);
          } catch {
            return renderSolarWidget(info, (await loadLastForecast()) ?? emptyForecast());
          }
        },
      });
      setResult("ok");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save settings.");
    }
  };

  renderWidget(renderSolarWidget(widgetInfo, emptyForecast()));
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.kicker}>SOLARCAST SETUP</Text>
      <Text style={styles.title}>Tune your sunshine.</Text>
      <Text style={styles.subtitle}>Your API key stays on this device. Create a Home PV system in Solcast Toolkit and paste its rooftop_resource_id here.</Text>
      <Field label="Solcast API key" value={apiKey} onChangeText={setApiKey} placeholder="Paste your key" secure />
      <Field label="Home PV rooftop resource ID" value={rooftopResourceId} onChangeText={setRooftopResourceId} placeholder="e.g. abc123..." />
      {!!message && <Text style={styles.message}>{message}</Text>}
      <Pressable onPress={() => void save()} style={styles.button}>
        <Text style={styles.buttonText}>SAVE & REFRESH</Text>
      </Pressable>
      <Pressable onPress={() => setResult("cancel")} style={styles.cancel}>
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}

function Field({ label, value, onChangeText, placeholder, keyboardType = "default", secure = false, half = false }: any) {
  return (
    <View style={[styles.field, half && styles.halfField]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#7890A8" keyboardType={keyboardType} secureTextEntry={secure} autoCapitalize="none" style={styles.input} />
    </View>
  );
}

registerWidgetConfigurationScreen(WidgetConfigurationScreen);
registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, renderWidget }) => {
  if (widgetAction === "WIDGET_DELETED") return;

  // Android can display a newly-added provider before the headless JS task has
  // finished opening SecureStore or contacting Solcast. Draw a fully opaque
  // placeholder first so a slow headless task cannot leave a transparent tile.
  renderWidget(renderSolarWidget(widgetInfo, emptyForecast()));

  const fallback = (await loadLastForecast()) ?? emptyForecast();
  renderWidget(renderSolarWidget(widgetInfo, fallback));

  const config = await loadSolarConfig();
  if (!config) {
    return;
  }
  try {
    const result = await getSolarForecast(config);
    renderWidget(renderSolarWidget(widgetInfo, result.forecast));
  } catch {
    renderWidget(renderSolarWidget(widgetInfo, fallback));
  }
});

const styles = StyleSheet.create({
  screen: { backgroundColor: "#0D1B2A", padding: 24, flexGrow: 1 },
  kicker: { color: "#FFD166", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#F7F4EF", fontSize: 30, fontWeight: "900", marginTop: 10 },
  subtitle: { color: "#AAB7C8", fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  row: { flexDirection: "row", gap: 10 },
  field: { marginBottom: 12, flex: 1 },
  halfField: { flex: 1 },
  label: { color: "#AAB7C8", fontSize: 11, fontWeight: "700", marginBottom: 6 },
  input: { backgroundColor: "#142B42", borderColor: "#27415B", borderRadius: 12, borderWidth: 1, color: "#F7F4EF", paddingHorizontal: 13, paddingVertical: 12 },
  message: { color: "#83E3C1", fontSize: 13, marginVertical: 8 },
  button: { alignItems: "center", backgroundColor: "#FFD166", borderRadius: 16, paddingVertical: 15, marginTop: 8 },
  buttonText: { color: "#0D1B2A", fontSize: 13, fontWeight: "900", letterSpacing: 1 },
  cancel: { alignItems: "center", paddingVertical: 16 },
  cancelText: { color: "#AAB7C8", fontSize: 13 },
});
