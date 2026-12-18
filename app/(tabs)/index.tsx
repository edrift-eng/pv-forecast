import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { SolarcastCard, COLORS } from "@/components/solarcast-card";
import { WidgetPreviewCard } from "@/components/widget-preview";
import { SOLCAST_TOOLKIT_URL, type SolarForecast } from "@/lib/solcast";
import { getSolarForecast } from "@/lib/solcast-service";
import { loadLastForecast, loadSolarConfig, parseSolarConfig, saveSolarConfig } from "@/lib/solarcast-storage";

const EMPTY_FORECAST: SolarForecast = {
  today: { dateKey: "", label: "Today", kWh: 0, mood: "bright", moodLabel: "Awaiting setup", cloudOpacity: null, precipitation: null },
  tomorrow: { dateKey: "", label: "Tomorrow", kWh: 0, mood: "mixed", moodLabel: "Awaiting setup", cloudOpacity: null, precipitation: null },
  refreshedAt: new Date(0).toISOString(),
};

export default function HomeScreen() {
  const [forecast, setForecast] = useState<SolarForecast>(EMPTY_FORECAST);
  const [apiKey, setApiKey] = useState("");
  const [latitude, setLatitude] = useState("-33.8567");
  const [longitude, setLongitude] = useState("151.2152");
  const [capacityKw, setCapacityKw] = useState("5");
  const [tilt, setTilt] = useState("");
  const [azimuth, setAzimuth] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void (async () => {
      const [config, savedForecast] = await Promise.all([loadSolarConfig(), loadLastForecast()]);
      if (config) {
        setApiKey(config.apiKey);
        setLatitude(String(config.latitude));
        setLongitude(String(config.longitude));
        setCapacityKw(String(config.capacityKw));
        setTilt(config.tilt === undefined ? "" : String(config.tilt));
        setAzimuth(config.azimuth === undefined ? "" : String(config.azimuth));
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
      const config = parseSolarConfig({ apiKey, latitude, longitude, capacityKw, tilt, azimuth });
      await saveSolarConfig(config);
      const result = await getSolarForecast(config, { force: true });
      setForecast(result.forecast);
      setShowSetup(false);
      setMessage(result.fromCache ? "Showing your cached forecast to protect your Solcast quota." : "Forecast refreshed from Solcast.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not refresh the forecast.");
    } finally {
      setBusy(false);
    }
  };

  const updatedText = forecast.refreshedAt === new Date(0).toISOString()
    ? "Not refreshed yet"
    : `Last refresh · ${new Date(forecast.refreshedAt).toLocaleString()}`;

  return (
    <ScreenContainer style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topline}>
          <View style={styles.brandLockup}>
            <View style={styles.sunMark}><Ionicons name="sunny" size={20} color={COLORS.navy} /></View>
            <Text style={styles.brand}>SOLARCAST</Text>
          </View>
          <Pressable onPress={() => setShowSetup((value) => !value)} style={styles.settingsButton}>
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
            <Text style={styles.setupCopy}>Your key is stored securely on this device. Location and system size are required for a meaningful kWh estimate. SolarCast uses the free-plan rooftop forecast and derives its sunshine icons from expected production.</Text>
            <Field label="Solcast API key" value={apiKey} onChangeText={setApiKey} placeholder="Paste your API key" secure />
            <View style={styles.formRow}>
              <Field label="Latitude" value={latitude} onChangeText={setLatitude} placeholder="-33.8567" keyboardType="numeric" />
              <Field label="Longitude" value={longitude} onChangeText={setLongitude} placeholder="151.2152" keyboardType="numeric" />
            </View>
            <Field label="PV capacity (kW)" value={capacityKw} onChangeText={setCapacityKw} placeholder="5" keyboardType="numeric" />
            <View style={styles.formRow}>
              <Field label="Tilt (optional)" value={tilt} onChangeText={setTilt} placeholder="Auto" keyboardType="numeric" />
              <Field label="Azimuth (optional)" value={azimuth} onChangeText={setAzimuth} placeholder="Auto" keyboardType="numeric" />
            </View>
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

function Field({ label, value, onChangeText, placeholder, keyboardType = "default", secure = false }: any) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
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
  fieldLabel: { color: COLORS.muted, fontSize: 11, fontWeight: "800", marginBottom: 6 },
  input: { color: COLORS.ink, backgroundColor: COLORS.navy, borderColor: COLORS.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12 },
  saveButton: { backgroundColor: COLORS.sun, borderRadius: 14, alignItems: "center", paddingVertical: 14, marginTop: 3 },
  saveText: { color: COLORS.navy, fontSize: 12, fontWeight: "900", letterSpacing: 0.8 },
  message: { color: COLORS.mint, fontSize: 13, marginTop: 12, lineHeight: 18 },
  toolkitButton: { borderColor: COLORS.line, borderWidth: 1, borderRadius: 15, paddingVertical: 14, paddingHorizontal: 16, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 7, marginTop: 28 },
  toolkitText: { color: COLORS.sun, fontSize: 12, fontWeight: "900", letterSpacing: 1 },
});
