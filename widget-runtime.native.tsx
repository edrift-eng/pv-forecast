import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  registerWidgetConfigurationScreen,
  registerWidgetTaskHandler,
  requestWidgetUpdate,
} from "react-native-android-widget";

import { emptyForecast, renderSolarWidget, TOGGLE_DAY_ACTION } from "@/components/native-solar-widget";
import type { SolarForecast } from "@/lib/solcast";
import { getSolarForecast } from "@/lib/solcast-service";
import {
  clearWidgetDayOffset,
  loadLastForecast,
  loadSolarConfig,
  loadWidgetDayOffset,
  parseSolarConfig,
  saveSolarConfig,
  saveWidgetDayOffset,
} from "@/lib/solarcast-storage";

const WIDGET_NAMES = ["SolarCastSmall", "SolarCastMedium", "SolarCastLarge"];

// Redraw every placed SolarCast widget with an already-fetched forecast.
//
// The render callback must be synchronous: requestWidgetUpdate does not wait
// for its per-widget callbacks (it fires them from forEach), so an async
// renderWidget that fetches first can still be in flight when the caller
// moves on -- in the configuration screen that meant setResult("ok") closed
// the activity before the forecast was ever drawn, leaving the placeholder
// on the home screen. Fetch first, then render synchronously, then yield a
// tick so the library's queued draw calls run before we return.
async function updateAllWidgets(forecast: SolarForecast): Promise<void> {
  await Promise.all(
    WIDGET_NAMES.map((widgetName) =>
      requestWidgetUpdate({
        widgetName,
        renderWidget: (info: any) => renderSolarWidget(info, forecast),
      }),
    ),
  );
  await new Promise((resolve) => setTimeout(resolve, 50));
}

function WidgetConfigurationScreen({ widgetInfo, renderWidget, setResult }: any) {
  const [apiKey, setApiKey] = useState("");
  const [rooftopResourceId, setRooftopResourceId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showApiKeyHelp, setShowApiKeyHelp] = useState(false);

  useEffect(() => {
    void (async () => {
      const [config, cached] = await Promise.all([
        loadSolarConfig().catch(() => null),
        loadLastForecast().catch(() => null),
      ]);
      if (config) {
        setApiKey(config.apiKey);
        setRooftopResourceId(config.rooftopResourceId);
      }
      // Draw once, with real data if we have it. This used to run in the
      // render body with emptyForecast(), so every keystroke and every
      // status message redrew the placeholder over the widget.
      renderWidget(renderSolarWidget(widgetInfo, cached ?? emptyForecast()));
    })();
    // renderWidget/widgetInfo are stable for this configuration session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setMessage("Saved. Fetching your forecast…");
    try {
      const config = parseSolarConfig({ apiKey, rooftopResourceId });
      await saveSolarConfig(config);
      // Fetch before drawing or closing anything. If this throws there is
      // no cached forecast to fall back on, so stay on this screen and show
      // why instead of closing onto a placeholder that never fills in.
      const result = await getSolarForecast(config, { force: true });
      // Back to today as the primary day after (re)configuring.
      await clearWidgetDayOffset(widgetInfo.widgetId);
      // Synchronous draw of this exact widget, then every other size.
      renderWidget(renderSolarWidget(widgetInfo, result.forecast));
      await updateAllWidgets(result.forecast);
      setResult("ok");
    } catch (error) {
      setBusy(false);
      setMessage(error instanceof Error ? error.message : "Could not save settings.");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.kicker}>SOLARCAST SETUP</Text>
      <Text style={styles.title}>Tune your sunshine.</Text>
      <Text style={styles.subtitle}>Your API key stays on this device. Create a Home PV system in Solcast Toolkit and paste its rooftop_resource_id here.</Text>
      <Field label="Solcast API key" value={apiKey} onChangeText={setApiKey} placeholder="Paste your key" secure />
      <Pressable onPress={() => setShowApiKeyHelp((value) => !value)} hitSlop={6}>
        <Text style={styles.helpToggle}>{showApiKeyHelp ? "Hide API key help" : "ⓘ How do I get a Solcast API key?"}</Text>
      </Pressable>
      {showApiKeyHelp && (
        <View style={styles.helpBox}>
          <Text style={styles.helpText}>1. Register a free Home User account at toolkit.solcast.com.au/register and confirm your email.</Text>
          <Text style={styles.helpText}>2. On the dashboard, choose “Add your first Home PV system” and enter your location, AC/DC capacity, panel azimuth and tilt, installation date and efficiency factor, then save.</Text>
          <Text style={styles.helpText}>3. Copy your API key from the account menu (your username, top right) → “Your API Key”, and paste it above.</Text>
          <Text style={styles.helpText}>4. For the rooftop resource ID below, open “View site detail” for your system — the rooftop_resource_id is in the site summary.</Text>
          <Pressable onPress={() => void Linking.openURL("https://toolkit.solcast.com.au/register")}>
            <Text style={styles.helpLink}>OPEN SOLCAST REGISTRATION ↗</Text>
          </Pressable>
        </View>
      )}
      <Field label="Home PV rooftop resource ID" value={rooftopResourceId} onChangeText={setRooftopResourceId} placeholder="e.g. abc123..." />
      {!!message && <Text style={styles.message}>{message}</Text>}
      <Pressable onPress={() => void save()} disabled={busy} style={styles.button}>
        <Text style={styles.buttonText}>{busy ? "FETCHING FORECAST…" : "SAVE & REFRESH"}</Text>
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
registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, renderWidget }) => {
  if (widgetAction === "WIDGET_DELETED") {
    await clearWidgetDayOffset(widgetInfo.widgetId);
    return;
  }

  // Small widget day flip: today is primary, tapping switches to tomorrow
  // and back. The choice is stored per widget for the current date only.
  let dayOffset = await loadWidgetDayOffset(widgetInfo.widgetId);
  if (widgetAction === "WIDGET_CLICK" && clickAction === TOGGLE_DAY_ACTION) {
    dayOffset = dayOffset === 0 ? 1 : 0;
    await saveWidgetDayOffset(widgetInfo.widgetId, dayOffset).catch(() => undefined);
  }

  // Android can display a newly-added provider before the headless JS task has
  // finished opening SecureStore or contacting Solcast. Draw a fully opaque
  // placeholder first so a slow headless task cannot leave a transparent tile.
  // (This handler is registered from index.ts, the JS entry point, so it
  // actually runs for launcher-initiated updates.)
  renderWidget(renderSolarWidget(widgetInfo, emptyForecast(), dayOffset));

  // A SecureStore failure must not kill the handler before it can draw
  // whatever it does have.
  const fallback = (await loadLastForecast().catch(() => null)) ?? emptyForecast();
  renderWidget(renderSolarWidget(widgetInfo, fallback, dayOffset));

  const config = await loadSolarConfig().catch(() => null);
  if (!config) {
    return;
  }
  try {
    const result = await getSolarForecast(config);
    renderWidget(renderSolarWidget(widgetInfo, result.forecast, dayOffset));
  } catch {
    renderWidget(renderSolarWidget(widgetInfo, fallback, dayOffset));
  }
});

const styles = StyleSheet.create({
  screen: { backgroundColor: "#0D1B2A", padding: 24, paddingTop: 56, flexGrow: 1 },
  kicker: { color: "#FFD166", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#F7F4EF", fontSize: 30, fontWeight: "900", marginTop: 10 },
  subtitle: { color: "#AAB7C8", fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  row: { flexDirection: "row", gap: 10 },
  field: { marginBottom: 12 },
  halfField: { flex: 1 },
  label: { color: "#AAB7C8", fontSize: 11, fontWeight: "700", marginBottom: 6 },
  input: { backgroundColor: "#142B42", borderColor: "#27415B", borderRadius: 12, borderWidth: 1, color: "#F7F4EF", paddingHorizontal: 13, paddingVertical: 12 },
  message: { color: "#83E3C1", fontSize: 13, marginVertical: 8 },
  helpToggle: { color: "#FFD166", fontSize: 13, fontWeight: "700", marginBottom: 12 },
  helpBox: { backgroundColor: "#0D1B2A", borderColor: "#27415B", borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 12 },
  helpText: { color: "#AAB7C8", fontSize: 13, lineHeight: 19, marginBottom: 7 },
  helpLink: { color: "#FFD166", fontSize: 12, fontWeight: "900", letterSpacing: 0.8, marginTop: 4 },
  button: { alignItems: "center", backgroundColor: "#FFD166", borderRadius: 16, paddingVertical: 15, marginTop: 8 },
  buttonText: { color: "#0D1B2A", fontSize: 13, fontWeight: "900", letterSpacing: 1 },
  cancel: { alignItems: "center", paddingVertical: 16 },
  cancelText: { color: "#AAB7C8", fontSize: 13 },
});
