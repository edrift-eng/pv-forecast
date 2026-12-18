# Solcast API limits used by SolarCast

Verified 18 December 2026 against Solcast documentation:

- Solcast API errors and retry guidance: https://docs.solcast.com.au/docs/errors
- Solcast public API documentation and rate-limit overview: https://www.postman.com/solcast/solcast-s-public-workspace/documentation/zsxj5c2/solcast-api
- Solcast API Toolkit account/subscription page: https://toolkit.solcast.com.au/account/subscription
- Solcast Hobbyist/Home PV endpoint documentation: https://docs.solcast.com.au/docs/section/rooftop-sites-hobbyist

The official error guide says rate limits vary by subscription plan and are enforced per API key. A `429 Too Many Requests` response includes `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` headers. `402 Payment Required` means the current product-plan transaction limit or entitlement has been reached. Solcast recommends retrying `429` and `5xx` with backoff, and not retrying other `4xx` responses.

The hobbyist documentation states that Home PV accounts allow up to 10 API requests per UTC day and up to two rooftop sites. The free app path uses `GET /rooftop_sites/{rooftop_resource_id}/forecasts`, which returns `pv_estimate` in kW at `PT30M` intervals; SolarCast sums those intervals itself into daily kWh. Radiation/weather and location-based commercial endpoints are not required. The Android provider re-renders hourly but the app only makes a new rooftop forecast pull after a six-hour cache interval or when the local day changes. It reads `Retry-After` on `429` and keeps the last successful forecast during the backoff. A `402` is surfaced to the user with a Toolkit subscription-page hint.
