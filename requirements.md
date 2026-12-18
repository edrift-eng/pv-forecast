# SolarCast Forecast Widget — Requirements

## Product

SolarCast is an Android home-screen widget app that shows whole-day solar production forecasts for today and tomorrow, sourced from the Solcast API.

## Required behavior

- Provide small, medium, and large Android widget sizes with responsive layouts.
- Display production estimates in kWh for today and tomorrow.
- Show a last-refresh date and time.
- Refresh forecast data hourly through the Android widget update period, with a manual refresh available in the app.
- Use Solcast weather data when the account has that entitlement; otherwise derive fun production iconography and a plain-language mood from the rooftop forecast itself.
- Store the Solcast API key securely.
- Long-pressing the Android widget must expose a reconfigurable configuration activity where the API key can be entered or updated.
- Short-pressing the widget must open `https://toolkit.solcast.com.au/`.
- The app must make the missing Solcast site inputs explicit: latitude, longitude, and PV system capacity are needed to calculate a rooftop PV production forecast, so they are included in the same configuration flow.

## Data contract

- Use `GET https://api.solcast.com.au/data/forecast/rooftop_pv_power` with hourly periods to calculate kWh from `pv_power_rooftop` in kW.
- The free-plan path only requires `GET https://api.solcast.com.au/data/forecast/rooftop_pv_power`. The radiation/weather endpoint is optional because some free accounts receive a 403 for that product.
- Authenticate every request with `Authorization: Bearer <API_KEY>`.
- Aggregate returned hourly records into local calendar dates for today and tomorrow.

## Validation

- Pure forecast aggregation and production-mood logic have automated tests.
- TypeScript check and lint run before delivery.
- Native Android widget behavior requires an Expo development/release build; Expo Go/Web Preview can validate the app setup screen and visual preview, but cannot install native widget providers.
