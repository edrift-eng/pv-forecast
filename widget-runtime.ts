import { Platform } from "react-native";

let initialized = false;

export function initWidgetRuntime(): void {
  if (initialized || Platform.OS === "web") return;
  initialized = true;
  require("./widget-runtime.native");
}
