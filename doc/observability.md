# Frontend observability

The frontend uses Vercel Analytics through `@vercel/analytics/next` and Speed
Insights through `@vercel/speed-insights/next` in the root layout. It retains
`@vercel/otel` server instrumentation in
`src/instrumentation.ts`. Backend fetches continue to propagate W3C trace context.

Grafana Faro and its browser tracing packages are removed. There is no browser
collector initializer or Faro configuration. Vercel's platform handles the
existing server observability integration.

Do not configure a Grafana OTLP exporter for this frontend. Remove any previous
Grafana `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_PROTOCOL` and
`OTEL_EXPORTER_OTLP_HEADERS` variables from the Vercel project. Third-party
tracing integrations must also be managed in Vercel settings if installed there.

Backend Grafana telemetry is independent and remains managed by the backend and
infrastructure repositories. Removing frontend Faro does not disable backend
traces, metrics or application logs.
