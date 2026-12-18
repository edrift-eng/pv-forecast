import { Platform } from "react-native";

let initialized = false;

export function initWidgetRuntime(): void {
  // Home-screen widgets are Android-only here. The native runtime imports
  // react-native-android-widget, so never load it on iOS or web.
  if (initialized || Platform.OS !== "android") return;
  initialized = true;
  require("./widget-runtime.native");
}
