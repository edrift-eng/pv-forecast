// Custom entry point (package.json "main").
//
// Android starts the widget task headlessly from the JS entry point. It does
// not mount the Expo Router root layout, so registering the widget task
// handler only from app/_layout.tsx meant the handler was never registered
// when a widget was added or updated by the launcher: nothing ever drew the
// widget, leaving a transparent tile. Register here, before handing over to
// Expo Router, as the react-native-android-widget Expo Router guide requires.
import { initWidgetRuntime } from "./widget-runtime";

initWidgetRuntime();

import "expo-router/entry";
