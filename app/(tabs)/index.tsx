import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { requestWidgetUpdate } from "react-native-android-widget";

import { ScreenContainer } from "@/components/screen-container";
import { SolarcastCard, COLORS } from "@/components/solarcast-card";
import { WidgetPreviewCard } from "@/components/widget-preview";
import { SOLCAST_TOOLKIT_URL, type SolarForecast } from "@/lib/solcast";
import { getSolarForecast } from "@/lib/solcast-service";
import { loadLastForecast, loadSolarConfig, parseSolarConfig, saveSolarConfig } from "@/lib/solarcast-storage";
import { renderSolarWidget } from "@/components/native-solar-widget";

const EMPTY_FORECAST: SolarForecast = {
  today: { dateKey: "", label: "Today", kWh: 0, mood: "bright", moodLabel: "Awaiting setup", cloudOpacity: null, precipitation: null },
  tomorrow: { dateKey: "", label: "Tomorrow", kWh: 0, mood: "mixed", moodLabel: "Awaiting setup", cloudOpacity: null, precipitation: null },
  refreshedAt: new Date(0).toISOString(),
};

export default function HomeScreen() {
  const [forecast, setForecast] = useState<SolarForecast>(EMPTY_FORECAST);
  const [apiKey, setApiKey] = useState("");
  const [rooftopResourceId, setRooftopResourceId] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const [showApiKeyHelp, setShowApiKeyHelp] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void (async () => {
      const [config, savedForecast] = await Promise.all([loadSolarConfig(), loadLastForecast()]);
      if (config) {
        setApiKey(config.apiKey);
        setRooftopResourceId(config.rooftopResourceId);
        setShowSetup(false);
      } else {
        setShowSetup(true);
      }
      if (savedForecast) setForecast(savedForecast);
    })();
  }, []);

  const refresh = async () => {
    setBusy(true);
    setMessage("");
    try {
      const config = parseSolarConfig({ apiKey, rooftopResourceId });
      await saveSolarConfig(config);
      const result = await getSolarForecast(config, { force: true });
      setForecast(result.forecast);
      // App refreshes and widget refreshes share the same secure cache, but a
      // launcher instance still needs an explicit redraw request. Render the
      // already-fetched result into every supported provider without making
      // three additional Solcast requests.
      await Promise.all(
        ["SolarCastSmall", "SolarCastMedium", "SolarCastLarge"].map((widgetName) =>
          requestWidgetUpdate({
            widgetName,
            renderWidget: (info: any) => renderSolarWidget(info, result.forecast),
          }),
        ),
      );
      setShowSetup(false);
      setMessage(result.fromCache ? "Showing your cached forecast to protect your Solcast quota." : "Forecast refreshed from Solcast.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not refresh the forecast.");
    } finally {
      setBusy(false);
    }
  };

  // The setup card lives at the bottom of the scroll view, so toggling it
  // from the top-right button looked like the button did nothing. Open the
  // card and scroll it into view.
  const openSettings = () => {
    setShowSetup(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const updatedText = forecast.refreshedAt === new Date(0).toISOString()
    ? "Not refreshed yet"
    : `Last refresh · ${new Date(forecast.refreshedAt).toLocaleString()}`;

  return (
    <ScreenContainer style={styles.screen}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topline}>
          <View style={styles.brandLockup}>
            <View style={styles.sunMark}><Ionicons name="sunny" size={20} color={COLORS.navy} /></View>
            <Text style={styles.brand}>SOLARCAST</Text>
          </View>
          <Pressable onPress={openSettings} style={styles.settingsButton} accessibilityLabel="Open Solcast settings">
            <Ionicons name="options-outline" size={19} color={COLORS.ink} />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR ROOF, TOMORROW’S SUNSHINE</Text>
          <Text style={styles.title}>Know when your roof will shine.</Text>
          <Text style={styles.subtitle}>A playful solar forecast that lives on your home screen and updates every hour.</Text>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Forecast glance</Text>
            <Text style={styles.sectionSubtitle}>{updatedText}</Text>
          </View>
          <Pressable onPress={() => void refresh()} disabled={busy} style={styles.refreshButton}>
            {busy ? <ActivityIndicator color={COLORS.navy} size="small" /> : <Ionicons name="refresh" size={17} color={COLORS.navy} />}
            <Text style={styles.refreshText}>{busy ? "Updating" : "Refresh"}</Text>
          </Pressable>
        </View>

        <View style={styles.cardsRow}>
          <SolarcastCard forecast={forecast.today} />
          <SolarcastCard forecast={forecast.tomorrow} />
        </View>

        <View style={styles.widgetSection}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>Your home-screen widget</Text>
              <Text style={styles.sectionSubtitle}>Small, medium, or large — same sunny read.</Text>
            </View>
            <Ionicons name="phone-portrait-outline" size={22} color={COLORS.sun} />
          </View>
          <WidgetPreviewCard />
          <Text style={styles.helper}>Short press opens the Solcast Toolkit. Long press the widget to change your API key or site settings.</Text>
        </View>

        {showSetup && (
          <View style={styles.setupCard}>
            <Text style={styles.setupKicker}>WIDGET CONFIGURATION</Text>
            <Text style={styles.setupTitle}>Connect your Solcast forecast.</Text>
            <Text style={styles.setupCopy}>Your key is stored securely on this device. Create your Home PV system in Solcast Toolkit, then paste its rooftop_resource_id below.</Text>
            <Field label="Solcast API key" value={apiKey} onChangeText={setApiKey} placeholder="Paste your API key" secure onHelpPress={() => setShowApiKeyHelp((value) => !value)} helpOpen={showApiKeyHelp} />
            {showApiKeyHelp && (
              <View style={styles.helpBox}>
                <Text style={styles.helpTitle}>Getting a free Solcast API key</Text>
                <Text style={styles.helpText}>1. Register a free Home User account at toolkit.solcast.com.au/register and confirm your email.</Text>
                <Text style={styles.helpText}>2. On the dashboard, choose “Add your first Home PV system” and enter your location, AC/DC capacity, panel azimuth and tilt, installation date and efficiency factor, then save.</Text>
                <Text style={styles.helpText}>3. Copy your API key from the account menu (your username, top right) → “Your API Key”, and paste it above.</Text>
                <Text style={styles.helpText}>4. For the rooftop resource ID below, open “View site detail” for your system — the rooftop_resource_id is in the site summary.</Text>
                <Text style={styles.helpText}>The free account allows up to 10 API requests a day; this app caches forecasts to stay within that.</Text>
                <Pressable onPress={() => void Linking.openURL("https://toolkit.solcast.com.au/register")} style={styles.helpLink}>
                  <Text style={styles.helpLinkText}>OPEN SOLCAST REGISTRATION</Text>
                  <Ionicons name="arrow-up-right-box" size={15} color={COLORS.sun} />
                </Pressable>
              </View>
            )}
            <Field label="Home PV rooftop resource ID" value={rooftopResourceId} onChangeText={setRooftopResourceId} placeholder="e.g. abc123..." />
            <Pressable onPress={() => void refresh()} disabled={busy} style={styles.saveButton}>
              <Text style={styles.saveText}>{busy ? "CONNECTING…" : "SAVE & FETCH FORECAST"}</Text>
            </Pressable>
            {!!message && <Text style={styles.message}>{message}</Text>}
          </View>
        )}

        {!showSetup && !!message && <Text style={styles.message}>{message}</Text>}

        <Pressable onPress={() => void Linking.openURL(SOLCAST_TOOLKIT_URL)} style={styles.toolkitButton}>
          <Text style={styles.toolkitText}>OPEN SOLCAST TOOLKIT</Text>
          <Ionicons name="arrow-up-right-box" size={17} color={COLORS.sun} />
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

function Field({ label, value, onChangeText, placeholder, keyboardType = "default", secure = false, onHelpPress, helpOpen = false }: any) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {!!onHelpPress && (
          <Pressable onPress={onHelpPress} hitSlop={8} accessibilityLabel={helpOpen ? "Hide API key help" : "How to get a Solcast API key"}>
            <Ionicons name={helpOpen ? "information-circle" : "information-circle-outline"} size={17} color={COLORS.sun} />
          </Pressable>
        )}
      </View>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#7890A8" keyboardType={keyboardType} secureTextEntry={secure} autoCapitalize="none" style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: COLORS.navy },
  content: { padding: 22, paddingBottom: 48, maxWidth: 760, width: "100%", alignSelf: "center" },
  topline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 9 },
  sunMark: { width: 34, height: 34, borderRadius: 12, backgroundColor: COLORS.sun, alignItems: "center", justifyContent: "center" },
  brand: { color: COLORS.ink, fontSize: 13, fontWeight: "900", letterSpacing: 1.5 },
  settingsButton: { width: 38, height: 38, borderRadius: 14, borderColor: COLORS.line, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  hero: { marginTop: 42, maxWidth: 540 },
  eyebrow: { color: COLORS.sun, fontSize: 11, fontWeight: "900", letterSpacing: 1.6 },
  title: { color: COLORS.ink, fontSize: 42, lineHeight: 46, fontWeight: "900", letterSpacing: -1.8, marginTop: 11 },
  subtitle: { color: COLORS.muted, fontSize: 16, lineHeight: 24, marginTop: 13, maxWidth: 470 },
  sectionHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 34, marginBottom: 13 },
  sectionTitle: { color: COLORS.ink, fontSize: 19, fontWeight: "900" },
  sectionSubtitle: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  refreshButton: { backgroundColor: COLORS.sun, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 6 },
  refreshText: { color: COLORS.navy, fontSize: 12, fontWeight: "900" },
  cardsRow: { flexDirection: "row", gap: 12 },
  widgetSection: { marginTop: 36 },
  helper: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 11, maxWidth: 500 },
  setupCard: { marginTop: 36, backgroundColor: COLORS.navySoft, borderColor: COLORS.line, borderWidth: 1, borderRadius: 24, padding: 18 },
  setupKicker: { color: COLORS.mint, fontSize: 11, fontWeight: "900", letterSpacing: 1.4 },
  setupTitle: { color: COLORS.ink, fontSize: 24, fontWeight: "900", marginTop: 8 },
  setupCopy: { color: COLORS.muted, fontSize: 13, lineHeight: 20, marginTop: 8, marginBottom: 14 },
  formRow: { flexDirection: "row", gap: 10 },
  field: { flex: 1, marginBottom: 12 },
  fieldLabelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  fieldLabel: { color: COLORS.muted, fontSize: 11, fontWeight: "800" },
  helpBox: { backgroundColor: COLORS.navy, borderColor: COLORS.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  helpTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "900", marginBottom: 8 },
  helpText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginBottom: 7 },
  helpLink: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  helpLinkText: { color: COLORS.sun, fontSize: 11, fontWeight: "900", letterSpacing: 0.8 },
  input: { color: COLORS.ink, backgroundColor: COLORS.navy, borderColor: COLORS.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12 },
  saveButton: { backgroundColor: COLORS.sun, borderRadius: 14, alignItems: "center", paddingVertical: 14, marginTop: 3 },
  saveText: { color: COLORS.navy, fontSize: 12, fontWeight: "900", letterSpacing: 0.8 },
  message: { color: COLORS.mint, fontSize: 13, marginTop: 12, lineHeight: 18 },
  toolkitButton: { borderColor: COLORS.line, borderWidth: 1, borderRadius: 15, paddingVertical: 14, paddingHorizontal: 16, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 7, marginTop: 28 },
  toolkitText: { color: COLORS.sun, fontSize: 12, fontWeight: "900", letterSpacing: 1 },
});
