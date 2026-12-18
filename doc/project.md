# Vestyy Web

Moroccan community marketplace for second-hand and new fashion. Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and next-intl (FR/EN/AR, RTL).

## Tech Stack

- **Framework**: Next.js 16, App Router
- **UI**: React 19, TypeScript
- **Styling**: Tailwind CSS v4, custom tokens in `src/app/globals.css`
- **i18n**: next-intl — FR/EN/AR, RTL for Arabic
- **Formatting**: oxfmt

## Setup

Requires Node.js 22 (see `.mise.toml`).

```bash
npm install
```

Copy `.env.example` to `.env.local` for local development:
```env
API_URL=http://localhost:8080
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_APPSYNC_EVENTS_HTTP_ENDPOINT=https://dev.appsync.vestyy.com/event
NEXT_PUBLIC_APPSYNC_EVENTS_WEBSOCKET_ENDPOINT=wss://dev.appsync.vestyy.com/event/realtime
```

The dev AppSync domain must be deployed through `aws-infra` before realtime connections work. Restart the dev server after changing endpoint values. Production uses Vercel production environment variables; keep the dev values in local development configuration.

Listing and profile images use CloudFront: `https://dev.static.vestyy.com` in development and `https://static.vestyy.com` in production. The environment defaults to `NODE_ENV`. Set `NEXT_PUBLIC_APP_ENV=dev` or `NEXT_PUBLIC_APP_ENV=prod` at build time to explicitly select the asset environment (for example, use `dev` for a staging deployment built with `next build`). The values `development` and `production` also work. Set `NEXT_PUBLIC_LISTING_ASSETS_BASE_URL` at build time to override the asset URL entirely.

```bash
npm run dev        # localhost:3000 (local API)
npm run dev:prod   # localhost:3000 (production API)
npm run build && npm run start
npx oxfmt --check .
```

## Production deployment

Vercel's automatic Git deployments are disabled by `vercel.json` for all
branches. The `Deploy production to Vercel` job in `.github/workflows/ci.yml`
runs after the Web CI build and E2E suite succeed, on pushes to `main` or a
manual **Run workflow** on `main`. Pull requests and other branches run CI
without deploying. Lint and typecheck remain non-blocking, as in the existing
pipeline. Release tagging runs independently of deployment.

Before enabling this configuration on `main`, add the repository secret
`VERCEL_TOKEN` in GitHub **Settings → Secrets and variables → Actions**, using
a Vercel access token authorized to deploy the project. This is the only
GitHub configuration required for deployment credentials.

`VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are defined directly in the deployment
job's `env` in `.github/workflows/ci.yml`. These non-secret IDs select the
existing `laarossis-projects/vestio-web` project on a fresh CI runner; no GitHub
repository variables are needed.

Find the IDs in Vercel's project/account settings or `.vercel/project.json`
after linking the project locally. Keep the production API URL and other app
environment variables configured in Vercel. CI uploads the exact checked-out
commit and Vercel performs the production build with those settings; it does
not upload the CI test build. The deployment job fails if required configuration
is missing or the Vercel build fails. It waits for deployment completion.

The automatic-deployment setting takes effect for commits containing this
configuration; it does not cancel deployments already running or block manual
deployments from Vercel's dashboard or CLI. See the
[Vercel Git configuration](https://vercel.com/docs/project-configuration/git-configuration)
and [CLI authentication](https://vercel.com/docs/cli/global-options#token)
documentation.

## Project Structure

```
src/
├── app/           # App Router pages and layouts
├── components/    # UI components (layout/, home/, shared/, feature dirs)
├── constants/     # App constants (auth cookie names)
├── i18n/          # next-intl config and dictionaries
├── lib/
│   ├── api/       # HTTP client, error handling, endpoint definitions
│   ├── actions/   # Server actions
│   └── ...        # Auth helpers, category utils, event resolvers
└── types/         # TypeScript type definitions
```

## Documentation

- [Architecture](./ARCHITECTURE.md)
- [API Layer](./api/API_LAYER.md)
- [Authentication](./modules/AUTH.md)
- [Internationalization](./modules/I18N.md)
- [Server Actions](./modules/ACTIONS.md)
- [Components](./components/COMPONENTS.md)
- [Best Practices](./guides/BEST_PRACTICES.md)
- [Development Guide](./guides/DEVELOPMENT.md)
- [Business behavior](./business.md)
- [Testing](./testing.md)
- [Styling](./styling.md)
- [AI Guidelines](./AI_GUIDELINES.md)
