# Frontend observability

Vercel Analytics and Speed Insights remain in the root layout. Grafana Faro starts
before hydration from `src/instrumentation-client.ts` in production builds,
including production-mode previews. It uses the configured public collector URL,
app `vestyy-web-app`, namespace `vestyy`, version `1.0.0`, environment `production`
and 80% session sampling. No Faro build variables are required.
Development does not initialize Faro. No React Router integration is needed for
Next.js App Router.

Faro captures browser errors, navigation and fetch/XHR telemetry. Same-origin
requests, including Server Actions, propagate W3C trace context. The Next.js
server uses `@vercel/otel` with service `vestyy-web-frontend`, namespace `vestyy`,
and propagates context only to the configured backend origin. Backend service
`vestyy-backend` uses that same namespace.

## Request architecture

```mermaid
flowchart TD
  browser["Browser · Grafana Faro / OpenTelemetry"]
  next["Next.js · Vercel · @vercel/otel"]
  backend["Spring Boot · AWS · Micrometer + OpenTelemetry agent + MDC"]
  postgres["PostgreSQL · JDBC client spans"]
  services["Other services · instrumented clients"]
  browser -->|"HTTP traceparent · same trace ID"| next
  next -->|"HTTP traceparent · same trace ID"| backend
  backend --> postgres
  backend --> services
```

For a traced request, the trace ID remains the same across these spans; each
operation has a different span ID. An actual W3C trace ID has 32 hexadecimal
characters (`abc123` is only shorthand). Initial document navigation can start
the trace on the server; subsequent instrumented browser requests carry their
active context. Separate user actions can start separate traces.

Spring Boot Actuator provides Micrometer metrics through the Java agent's
enabled Micrometer bridge. The Java agent owns backend tracing and Logback
trace/span MDC. JDBC spans measure backend database calls; PostgreSQL server
internals and downstream service internals require separate instrumentation.
`X-Request-Id` remains a separate HTTP log correlation identifier.

## User and store correlation

Frontend application logs include `userId` and, for a store operation, `storeId`.
Server Actions establish an OpenTelemetry context per invocation, and each backend
API call uses its own identity scope and `backend.request` span. Newly created
server spans inherit these attributes through the identity span processor.
No process-wide server identity is stored. Public calls omit identity; personal
API calls omit store selection. Store administration uses the target store UUID
from its API path ahead of any selected-store header.

Server user IDs are UUID-only hints read from the access token's subject, and
store IDs come from the outgoing API path/header. This decoding does not verify
the token or authorize store access. Backend MDC remains authoritative. Malformed
or missing token subjects produce no identity attributes, including store identity.
Only IDs are extracted; tokens, email addresses and names are not telemetry fields.

After session bootstrap, the browser reads an authenticated profile and validates
the selected store through a Server Action. Faro user metadata contains `id` and
`attributes.userId`/`attributes.storeId`, applying to subsequent browser logs,
errors, events and measurements. Browser spans also carry `userId`/`storeId`
captured when the span starts. Early events can remain anonymous while identity
loads. Auth changes clear the previous identity immediately, and stale asynchronous
responses are ignored. Full navigation on store switches loads the new identity.
Failed store validation omits the store ID; logout resets Faro user metadata.

Identity is attached to logs, spans and Faro metadata, not server metric labels.
Sampling remains 80%. The local production smoke intercepts browser exports and
captures server OTLP; live Grafana ingestion still requires deployment verification.

In Grafana Explore, select Loki and inspect Next.js application logs with
`{service_name="vestyy-web-frontend"} | userId="<user UUID>"`.
Add `| storeId="<store UUID>"` to filter store operations. These are OTLP log
attributes/structured metadata, not extra indexed labels. Browser Faro data is
separate: open the browser application's logs, use its existing stream selector,
search for the UUID and expand the log fields. The browser payload carries
`user.id` and `user.attributes.userId`/`user.attributes.storeId`; collector mappings
can flatten those field names. These fields appear only after this code is deployed.

The proxy appends a `Server-Timing` traceparent field to matched page responses
when an active valid span exists. This preserves the sampling flag and existing
timing fields and lets Faro correlate page performance with server work. The
existing matcher excludes API routes and static assets. Authorization behavior
is unchanged.

## Server export and Grafana configuration

Keep or restore these server-only Vercel variables with the values generated by
your Grafana Cloud OpenTelemetry connection:

```dotenv
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp-gateway-prod-ca-east-0.grafana.net/otlp
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_EXPORTER_OTLP_HEADERS=<Grafana-generated Authorization=Basic value>
```

Never prefix the authorization variable with `NEXT_PUBLIC_`. The Faro browser
collector and server OTLP endpoint serve different roles. Both Next.js and backend
traces must reach the same Grafana stack. If a Vercel tracing integration selects
another exporter, configure its routing/drain to Grafana or verify the intended
OTLP export in the deployment; browser Faro alone cannot fill a server-trace gap.

In Grafana Cloud, enable Application Observability and trace metrics generation.
Under **Observability → Configuration → Traces metrics generation → Filter rules**,
include Client and Producer span kinds while retaining Server and Consumer.
This includes browser/client services in the service graph. Use the stack's
supported hosted metrics datasource for entity/dependency graph generation.
Allow deployed frontend origins in the Faro application's CORS settings.

These dashboard settings require Grafana account access and are not configured
by installing the SDK. The graph reflects observed instrumented service calls;
it does not automatically describe every business entity or database relationship.
Sampling also means not every browser session has a recorded trace.

## Verification

After deployment, check browser collector requests, same-origin `traceparent`
headers and page `Server-Timing`. In Grafana, inspect one request with browser,
Next.js and Spring Boot spans sharing a trace ID, then inspect the service graph.
Vercel Analytics and Speed Insights continue independently. Live export, graph
settings and account-level ingestion remain unverified by local checks.

References:

- [Grafana Next.js instrumentation](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/frontend-observability/get-started/instrument-nextjs/)
- [Include web applications in Application Observability](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/application-observability/manual/configure/#include-web-applications-and-mobile-devices)
