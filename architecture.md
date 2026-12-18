# SolarCast Forecast Widget — Architecture and Design

## Design direction

SolarCast uses a **sunny editorial dashboard** aesthetic: a deep navy sky canvas, warm solar yellow highlights, coral weather accents, and soft cloud-white surfaces. The product should feel optimistic and useful rather than technical.

The core principles are glanceable hierarchy, weather as a visual explanation, compact but friendly copy, and honest data states. The signature elements are an orbit-like sun mark, cloud/sun production mood cards, and a warm yellow “energy pulse” accent behind forecast numbers. Interactions are direct: one prominent refresh action, one configuration path, and one external Toolkit CTA. Motion is limited to a gentle refresh spin and a small card lift on press so the widget remains calm on a home screen.

Brand essence: **“Know when your roof will shine.”** Personality: bright, practical, playful.

## Application structure

The Expo Router app remains the managed mobile shell. `app/(tabs)/index.tsx` owns the in-app setup/dashboard view. `lib/solcast.ts` owns the typed Solcast HTTP client plus pure aggregation and production-mood functions. `lib/solarcast-storage.ts` owns secure configuration persistence. `components/solarcast-card.tsx` renders the app-level forecast cards.

Native Android widget code is isolated behind platform files. `widget-runtime.native.tsx` registers the `react-native-android-widget` task handler and configuration screen, while `widget-runtime.web.tsx` is a no-op so Web Preview remains functional. `components/widget-preview.native.tsx` uses the package’s native preview surface, and the Web variant renders the same visual language with regular React Native components.

The app config registers one provider named `SolarCastWidget` with the Android widget plugin. The provider is reconfigurable through `reconfigurable|configuration_optional`, has a one-hour Android update period, supports horizontal and vertical resizing, and uses width/height targets that accommodate small, medium, and large launcher placements through responsive rendering based on `widgetInfo.width` and `widgetInfo.height`.

## Data flow

The configuration activity collects the Solcast API key and the `rooftop_resource_id` from a Toolkit Home PV site. The API key is stored with Expo SecureStore. On `WIDGET_ADDED`, `WIDGET_UPDATE`, or `WIDGET_RESIZED`, the headless widget task reads configuration, calls the free hobbyist `/rooftop_sites/{id}/forecasts` endpoint, sums each 30-minute `pv_estimate` interval into local daily kWh totals for today and tomorrow, and renders the matching responsive widget. Production-based sunshine moods are used because weather and commercial location endpoints are not part of the free hobbyist plan. The provider’s `updatePeriodMillis` is 3,600,000 ms; Android may batch background widget work, so the app labels the refresh as hourly rather than promising an exact wall-clock tick.

A widget root uses `OPEN_URI` with the Solcast Toolkit URL, so a short press opens the external Toolkit directly. Long-press reconfiguration is supplied by the Android provider configuration activity and is available from the launcher’s widget configuration affordance.

## Error and empty states

Without configuration, the app and widget show an inviting setup state instead of fake production values. API errors preserve the last successful forecast where available and show the last refresh time plus a concise error message. Invalid numeric settings are rejected before saving. Forecast aggregation tolerates missing fields and partial day responses.

## Validation plan

Run `pnpm check`, `pnpm lint`, and focused Vitest tests for daily aggregation and production mood. Start the managed Metro/API entries and verify Web Preview for the setup/dashboard UI. Native provider discovery and long-press configuration must be verified with a development or release Android build from the Dashboard because Expo Go does not load custom native modules.
