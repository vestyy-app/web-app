# Frontend observability

Grafana Faro starts before hydration from `src/instrumentation-client.ts` in
production builds. Development runs do not collect telemetry. The initializer
prevents duplicate setup and catches initialization failures to preserve hydration.

The configuration uses the Grafana Cloud collector directly, with app name
`vestyy-web-app`, version `1.0.0`, environment `production` and 65% session
sampling. No Faro environment variables are required. Production preview builds
also use this configuration.

Default web instrumentations and `TracingInstrumentation` capture browser
telemetry and fetch/XHR traces. This app uses Next.js App Router, so the React
Router integration from Grafana's React example does not apply.

Allow deployed frontend origins in the Grafana application's CORS settings.
After deployment, check successful collector requests in browser developer tools
and sessions under `vestyy-web-app` in Grafana. Session sampling means not every
session is sent. Live ingestion has to be verified after deployment.

The existing Next.js server instrumentation in `src/instrumentation.ts` remains
separately configured; browser collection alone does not configure backend export
or full browser-to-database correlation.

Reference: [Grafana's Next.js instrumentation guide](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/frontend-observability/get-started/instrument-nextjs/).
