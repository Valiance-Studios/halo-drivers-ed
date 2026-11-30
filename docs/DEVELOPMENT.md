# Development

## Machine Setup

- Node 26 through nvm: `nvm install && nvm use` (reads `.nvmrc`).
- Docker (Docker Desktop on macOS) for the local Postgres.
- The Firebase CLI comes from the dev dependencies (`npx firebase`). The Auth emulator runs on Node, so no Java is needed.
- For E2E tests once: `npx playwright install chromium`.

## Running Locally

Postgres runs in the background; steps 3 to 5 each keep a terminal:

| Step | Command | What it does |
| --- | --- | --- |
| 1 | `npm run db:up` | Starts Postgres 18 in Docker on port **5433** (not 5432, to avoid a local install). |
| 2 | `npm run db:reset` | Wipes the local database, applies the migrations, and seeds the catalog and demo slots. Refuses non-local databases. |
| 3 | `npm run emulators` | Starts the Auth emulator (9099, UI on 4000) as `demo-halo-drivers-ed`, creates **cadet@example.com** and allowlists it as an admin. |
| 4 | `npm run dev:api` | Runs the API from source on **8081**, restarting on changes (`node --watch`). |
| 5 | `npm run dev` | Runs Vite on **5173**, proxying `/api` to the API. |

`npm run db:down` stops Postgres (the data stays in the `postgres-data` volume). `npm run emulators:stop` cleans up emulators left running by a crashed run.

### Against Staging

`npm run dev:staging` runs the web app from source against the real Firebase project and the deployed API: Vite proxies `/api` to `HDE_API_URL` in `apps/web/.env.staging`, the hosted site, whose rewrite reaches the `hde-api` Cloud Run service. It needs an App Check debug token (see [Debug Tokens](DEPLOYMENT.md#debug-tokens)) and an allowlisted account. Local API changes are not used in this mode; for those, the emulators are what you want.

## Environment Files

Conventions are in [CLAUDE.md](../CLAUDE.md#environment-files). In short:

| File | Used by |
| --- | --- |
| `apps/web/.env.development` | `npm run dev`, the E2E tests: emulator, `demo-` project. |
| `apps/web/.env.staging` | `npm run dev:staging`, deploys. |
| `apps/web/.env.production` | Reserved; empty until a production project exists. |
| `apps/web/.env.example` | Template. |
| `apps/api/.env.development` | The API and the `db:*` scripts locally. Shell variables override it (Node's `--env-file` does not overwrite them), which is how the tests and `DATABASE_URL=... npm run db:allow` work. |

## Commands

| Command | What it does |
| --- | --- |
| `npm run check` | Formatting and lint together (`vp check`, then ESLint on Vue components), as CI runs them. |
| `npm run fmt` / `fmt:check` | Oxfmt over the whole repository, except Markdown and generated files. |
| `npm run lint` / `lint:fix` | Oxlint over the whole repository, then ESLint on Vue components (`lint:vue` runs only the latter). |
| `npm run type-check` | `vue-tsc --build` over every workspace. |
| `npm run build` | Type-check, then build the web app (`apps/web/dist`) and the API bundle (`apps/api/dist`). Needs no credentials. |
| `npm run build:staging` | Build the web app with `--mode staging`. |
| `npm run test:unit` | Vitest unit tests: web (jsdom), API (no database), scripts. |
| `npm run test:db` | The API's database tests, in their own `halo_drivers_ed_test` database (recreated each run). Needs `npm run db:up`. |
| `npm run test:e2e` | Playwright. Starts its own Auth emulator, API (port 8082, `halo_drivers_ed_e2e` database, recreated each run) and Vite (5174). Needs `npm run db:up`. |
| `npm run db:generate` | Writes a migration for changes to `apps/api/src/db/schema.ts`. |
| `npm run db:migrate` / `db:seed` | Applies migrations / loads the catalog and demo slots, on `DATABASE_URL` (local by default). |
| `npm run db:allow -- <email> [role]` | Allowlists an account as `admin` (the default) or `student`, or changes its role. Give students `student`: admins see and sign off everyone's lessons. |
| `npm run db:clear -- <what>` | Deletes bookings and what hangs off them. See [Clearing Data](#clearing-data). |
| `npm run deploy:api` / `deploy:web` | See [DEPLOYMENT.md](DEPLOYMENT.md). |

## Clearing Data

`npm run db:clear` deletes bookings and what hangs off them, from the local database unless you add `--deployed`:

| Command | Deletes |
| --- | --- |
| `npm run db:clear -- all` | Every lesson with its results and notes, all time off, and every demo session and guest. |
| `npm run db:clear -- student <email>` | One student's lessons with their results and notes. They start every course again, and keep their account and role. |
| `npm run db:clear -- instructor <slug>` | One instructor's time off, and their lessons that are not signed off (booked or cancelled). Signed-off lessons stay, since students' progress counts them; to redo a student's progress, clear that student. |

It always keeps the schema, the vehicles, instructors and their hours, the lesson plans, and the allowlist. To start a **local** database again from nothing, use `npm run db:reset` instead. An instructor's slug is their name in lowercase with hyphens, such as `master-chief`; a wrong one lists them all.

**Nothing is deleted without `--confirm`.** First run the command as above, which shows the database and how many rows would go:

```sh
npm run db:clear -- student pilot@example.com
```

```text
Would delete from the local database (halo_drivers_ed on localhost):
  Lessons (with their notes): 4
  Skill results:              10
  Time off:                   0
  Demo sessions:              0

Nothing deleted. To delete, run:
  npm run db:clear -- student pilot@example.com --confirm local
```

Then run the command it prints. `--confirm` says which database you mean, and the command refuses if that is not the one it would use:

| | Preview | Delete |
| --- | --- | --- |
| Local database | `npm run db:clear -- all` | `npm run db:clear -- all --confirm local` |
| Deployed database | `npm run db:clear -- all --deployed` | `npm run db:clear -- all --deployed --confirm deployed` |

It deletes everything in one transaction or nothing, and is safe while the API is running. Reload any open pages afterward. **There is no undo.**

**"No account is allowlisted as ..."** usually means the wrong database: the local one normally has only `cadet@example.com`, and accounts that sign in on the deployed site are in the deployed one, so add `--deployed`.

Before clearing the deployed database, see [Clearing Deployed Data](DEPLOYMENT.md#clearing-deployed-data).

## Tests

- **Unit**: `apps/web/tests/unit` (stores, the API client and utilities, with mocks), `apps/api/tests/unit` (routes with fake token verifier and repositories, lesson times, demo history, config rules, seed data, rate limits), `tests/scripts` (deploy checks, hosting headers).
- **Database**: `apps/api/tests/db`. They prove the constraints hold in Postgres itself, such as rejecting an instructor who teaches another faction's vehicle, and that changes made at the same time (booking, rescheduling, time off, demo slots) cannot break the rules.
- **E2E**: `apps/web/e2e`. Against the real API, database and Auth emulator: signing in and the allowlist, the courses page and themes, booking, rescheduling and cancelling, signing lessons off, certificates, time off, and the demo.

## CI

`.github/workflows/ci.yml` runs on every pull request and push to `main`:

- **checks**: formatting and lint, build (with type-check), unit tests.
- **integration-tests**: a Postgres 18 service container on port 5433 (matching `docker-compose.yml`), then the database and E2E tests. The Playwright report is uploaded on failure.

## Dependency Decisions

- **PrimeVue 4, not 5.** PrimeVue 5 (July 2026) is no longer MIT-licensed: it needs a PrimeUI license key, and without one it shows a license notice. The free Community License covers individuals and small organizations but must be renewed yearly. PrimeVue 4.5 is MIT. Moving to 5 later means getting a Community key, upgrading `primevue`, `@primevue/auto-import-resolver`, `@primeuix/themes` (3.x) and `primeicons` (8.x), and checking the changelog for API changes.
- **TypeScript 6.x**: TypeScript 7 does not expose the compiler API `vue-tsc` needs.
- **Vite+** (`vite-plus`) replaces separate Vite and Vitest packages, most of ESLint, and ESLint's formatting rules. The npm scripts use the local copy, so neither CI nor other machines need the global `vp`; a global `vp` uses the local copy for `dev`, `build`, `test`, `lint`, `fmt` and `check`. `vite` is an alias for `@voidzero-dev/vite-plus-core`, in both `devDependencies` and `overrides`: to upgrade, change `vite-plus` and both aliases together, to the core version that `vite-plus` depends on.
- **Oxlint, plus ESLint only for Vue components.** Oxlint reads only the script of a component, so `eslint-plugin-vue` (recommended rules, without the layout ones Oxfmt handles) covers Vue's rules, mainly the template ones such as `vue/require-v-for-key`. Oxlint's own `vue` plugin is off, to avoid duplicates. Remove ESLint (`eslint`, `eslint-plugin-vue`, `typescript-eslint`, `eslint.config.js`) once Oxlint lints templates. Oxlint's type-aware rules and `no-unused-vars` skip components too; `noUnusedLocals` in `apps/web/tsconfig.json` covers the latter through `vue-tsc`, and floating promises in components go unchecked.
- **`vue-tsc` stays the type checker**: Vite+'s own (`typeCheck`) does not check Vue components.
- **esbuild stays the API's bundler**, so the API image does not install Vite+.
- **Install scripts**: all denied in `allowScripts` (npm 12). None are needed: esbuild ships its binary as an optional platform package, and the rest (protobufjs, re2, fsevents, @firebase/util, @parcel/watcher) come from firebase-tools or are optional.
- **`npm audit`**: production dependencies are clean (`npm audit --omit=dev`). The `@grpc/grpc-js` override lifts a vulnerable copy nested under the Firebase web SDK's Firestore package (unused here). Three more overrides lift dev-only copies flagged by Dependabot whose parents have no fixed release: `minimatch` under `@vue/test-utils`'s `js-beautify` to 11.0.1 or later, `uuid` under firebase-tools' `gaxios` to 11.1.1 or later, and `esbuild` under drizzle-kit's `@esbuild-kit/core-utils` to 0.25 or later. Remove each once its parent depends on a fixed version. npm keeps a locked copy that an override no longer matches, so after adding one, delete that copy's entry in `package-lock.json` and run `npm install`. Do not override firebase-tools' `glob` 10 to `minimatch` 11 (the only fix for GHSA-g3hv-75wg-m249): it makes `firebase deploy` find no files and upload an empty site, so that alert stays open until firebase-tools moves to a newer `glob`. `npm audit` still lists moderate findings in dev tooling, which come with firebase-tools; `npm audit fix --force` would downgrade it, so leave them.
- **firebase-tools on Node 26** prints an `EBADENGINE` warning for `superstatic` (supports Node 20, 22, 24); it works.
