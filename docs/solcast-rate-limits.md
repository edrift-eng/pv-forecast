# Solcast API limits used by SolarCast

Verified 18 December 2026 against Solcast documentation:

- Solcast API errors and retry guidance: https://docs.solcast.com.au/docs/errors
- Solcast public API documentation and rate-limit overview: https://www.postman.com/solcast/solcast-s-public-workspace/documentation/zsxj5c2/solcast-api
- Solcast API Toolkit account/subscription page: https://toolkit.solcast.com.au/account/subscription

The official error guide says rate limits vary by subscription plan and are enforced per API key. A `429 Too Many Requests` response includes `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` headers. `402 Payment Required` means the current product-plan transaction limit or entitlement has been reached. Solcast recommends retrying `429` and `5xx` with backoff, and not retrying other `4xx` responses.

The public API documentation says free users receive a limited number of free any-location requests to each endpoint, with plan-specific limits visible in the Toolkit. Because the exact quota is account-specific, SolarCast does not hard-code a presumed number. The free-plan app path uses the rooftop PV power endpoint only; radiation/weather is not required because some free accounts receive a 403 for that product. The Android provider re-renders hourly but the app only makes a new rooftop forecast pull after a six-hour cache interval or when the local day changes. It reads `Retry-After` on `429` and keeps the last successful forecast during the backoff. A `402` is surfaced to the user with a Toolkit subscription-page hint.
