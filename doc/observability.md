# Frontend observability

Vercel Analytics and Speed Insights remain in the root layout. Grafana Faro starts
before hydration from `src/instrumentation-client.ts` in production builds,
including production-mode previews. It uses the configured public collector URL,
app `vestyy-web-app`, namespace `vestyy`, version `1.0.0`, environment `prod`
and 80% session sampling. No Faro build variables are required.
Development does not initialize Faro. No React Router integration is needed for
Next.js App Router. Faro app metadata and both `deployment.environment` and
`deployment.environment.name` trace resource attributes must all use `prod`.
Setting only the resource override leaves Faro's app metadata and legacy resource
attribute at a different environment and can split environment-scoped entities.

Faro captures browser errors, navigation and fetch/XHR telemetry. Same-origin
requests, including Server Actions, propagate W3C trace context. The Next.js
server uses `@vercel/otel` with service `vestyy-nextjs-server`, namespace `vestyy`,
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

After session bootstrap, the header and Faro share one private, uncached
`/api/account/identity` GET. It reads an authenticated profile and validates
the selected store through backend-authorized reads in parallel. Faro user metadata
contains `id` and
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
`{service_name="vestyy-nextjs-server"} | userId="<user UUID>"`.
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

### Incomplete instrumentation on Vercel

Grafana's **Incomplete instrumentation / missing required attributes** warning
can indicate missing host identity: `k8s.node.name`, `host.id` or the explicit
fallback `grafana.host.id`. Service name, namespace and environment do not satisfy
that requirement. The current server configuration does not add a host ID;
`@vercel/otel` supplies `cloud.provider=vercel` and the platform's region/deployment
metadata, which are different resource attributes. Confirm the attributes on a
recent deployed `vestyy-nextjs-server` span before diagnosing the live warning.

This application runs on Vercel Functions. Grafana explicitly lists Vercel
Serverless and Edge Functions as serverless environments, billed on telemetry
rather than host hours, and directs users to contact Grafana Support with subject
**Enable Application Observability in a serverless environment**. Provide the
stack, service `vestyy-nextjs-server`, namespace `vestyy`, environment `prod`, and
the resource attributes from a recent span; ask Support to validate the serverless
configuration and missing-attributes warning. This account-side setup has not
been verified locally.

Do not fabricate a host identity from the service name, project, deployment URL,
commit or a random value to silence the warning. Vercel does not expose an
underlying host ID through the metadata currently used here. If the application
moves to a VM, container or Kubernetes host, configure the appropriate real host
identity for that environment instead.

References: [Grafana host identification](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/application-observability/pricing/#how-application-observability-identifies-hosts)
and [Grafana serverless environments](https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/application-observability/#serverless-environments).

## Verification

Inspect in this order after deployment:

1. **Browser spans and propagation.** In DevTools → Network, perform an action
   that reads the API (for example open search filters). The same-origin POST
   to Next.js has a `Next-Action` header and a W3C `traceparent`. Faro exports a
   CLIENT span whose trace/span IDs match that header. Regular API requests use
   server-only `src/lib/api/request.ts`; they do not go directly from the browser
   to Spring Boot. `propagateTraceHeaderCorsUrls` is therefore not needed for the
   current API path. The server's `propagateContextUrls` allows only the configured
   backend origin, with an origin boundary. Do not use a wildcard or propagate to
   image storage, Grafana collectors or other third parties. If direct browser API
   calls are introduced later, explicitly allow only the owned API origin in Faro
   and enable that origin and trace headers in backend CORS.
2. **Gateway and CORS.** In AWS CloudFront → the `api.vestyy.com` distribution →
   Behaviors, verify caching is disabled and the origin request policy is
   `Managed-AllViewer`. It forwards `traceparent` and `tracestate`; verify no edge
   function or ALB header rule removes them. Production currently has no browser
   API CORS policy; local Spring CORS permits localhost but does not allow trace
   headers. Neither affects the server-to-server Next.js → API hop. Do not treat
   an OPTIONS 200 alone as CORS success: direct browser calls also need the correct
   `Access-Control-Allow-Origin` and `Access-Control-Allow-Headers` response.
3. **Backend continuation.** Inspect the running container for the Java agent,
   `OTEL_PROPAGATORS=tracecontext,baggage` and
   `OTEL_TRACES_SAMPLER=parentbased_always_on`. Then inspect the actual trace:
   the Spring HTTP SERVER span must retain the incoming trace ID and have the
   Next.js outbound CLIENT span ID as its parent. `tracestate` may be absent when
   no upstream vendor has set it. Configured propagation alone is not proof that
   the deployed request continued the trace.
4. **One Grafana stack.** In the Cloud Portal's selected stack, check the Faro
   application's Web SDK collector URL matches this application, and the stack's
   OpenTelemetry connection matches both the Vercel server exporter and Alloy's
   OTLP endpoint/tenant. Sharing a regional gateway hostname does not establish
   that two exports use the same stack. In Vercel → Project → Settings →
   Environment Variables, verify the production scope of the server-only OTLP
   endpoint, protocol and credentials without exposing their values. Check export
   failures in Vercel runtime logs and the Alloy journal.
5. **Entity identity.** Browser service `vestyy-web-app`, Next.js service
   `vestyy-nextjs-server` and Spring service `vestyy-backend` have distinct names,
   namespace `vestyy`, and environment `prod`. Inspect the Faro payload's
   `meta.app.environment` and resource attributes: both legacy and canonical
   environment attributes must agree. Clear graph environment filters when
   investigating older `production` entities; historical data is not renamed by
   deploying the fix. Production-mode previews currently share the browser's
   fixed `prod` label; server previews use `preview`, so verify on the production
   domain rather than a preview deployment.
6. **Graph metrics.** In Grafana → Observability → Configuration → Traces metrics
   generation, activate generation if needed and enable **Service graph metrics**
   (General or Service graph tab, depending on the stack). In Filter rules retain
   CLIENT and SERVER spans, as well as CONSUMER/PRODUCER if used. Under Dimensions
   retain service namespaces and deployment environments for both ends of edges.
   Backend Alloy forwards OTLP; it does not generate service-graph metrics locally.
   Use hosted generation where browser, Next.js and Spring traces meet; adding a
   connector to the backend-only Alloy pipeline would miss the other services.

First prove **one trace ID** end to end: copy the 32-hex trace ID from a sampled
Server Action's `traceparent` (`-01` flag), open Grafana Explore with the stack's
Tempo datasource and look up that ID. Expect browser CLIENT → Next.js SERVER →
Next.js CLIENT → Spring SERVER, with any INTERNAL spans between the HTTP spans.
Confirm parent-child IDs, rather than merely finding separate traces by service
name. Sampling is 80%, so use a sampled browser session.

Only then verify **the arrows** in the same stack's hosted Prometheus datasource:

```promql
sum by (client, server) (
  increase(traces_service_graph_request_total{
    client=~"vestyy-web-app|vestyy-nextjs-server",
    server=~"vestyy-nextjs-server|vestyy-backend"
  }[15m])
)
```

Expect browser → Next.js and Next.js → Spring edges; the request architecture has
an intermediate Next.js service, so a direct browser → Spring edge is not expected.
If a joined Tempo trace exists but this query is empty, inspect hosted generation,
span filters and Adaptive Metrics rules. Preserve `client`, `server`,
`client_service_namespace`, `server_service_namespace` and both environment labels
(`*_deployment_environment_name` or the legacy `*_deployment_environment`). In the
entity graph select namespace `vestyy`, environment `prod`, and a recent time range.
For the Tempo Service Graph view, also check its datasource's **Service graph**
setting points to that hosted Prometheus datasource.

The 2026-12-21 isolated production-build smoke captured trace
`51871ed9c024418719eb23b925afb4c4` across browser CLIENT, Next.js SERVER/CLIENT
and an existing Java-agent Spring Boot test container's SERVER spans, with matching
HTTP parent IDs. It also checked Faro's app metadata and both environment resource
attributes equal `prod`, and forwarding of `tracestate` to Spring. Telemetry was
captured locally, not sent to Grafana. Production CloudFront's `Managed-AllViewer`
policy and the running backend's Java agent, Alloy endpoint, W3C propagators and
`prod` environment were inspected read-only. Production browser exports confirmed
the pre-fix environment conflict. The Vercel environment-inspection API returned
403; live Next.js export routing and Grafana graph metrics remain unverified.

The Next.js service was subsequently renamed from `vestyy-web-frontend` to
`vestyy-nextjs-server`; older telemetry retains the previous name.

Local smoke checks can prove emitted payloads and request linkage. Grafana stack
routing, generated metrics and the resulting entity graph require account-side
verification; do not claim an arrow is fixed solely because the SDK is installed.

References:

- [Grafana Next.js instrumentation](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/frontend-observability/get-started/instrument-nextjs/)
- [Include web applications in Application Observability](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/application-observability/manual/configure/#include-web-applications-and-mobile-devices)
