# FitTrack

A mobile-first, local-first fitness app built with Next.js App Router, strict TypeScript, Tailwind CSS, shadcn-style Radix components, Lucide, Zustand, Dexie/IndexedDB, React Hook Form, Zod, Recharts and date-fns.

## Run locally

Requires Node.js 20.9 or later and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The application does not require an account, database service, API key or environment file. Personal history starts empty; only the exercise library and default program are seeded.

For a production preview with service-worker/offline support:

```bash
npm run build
npm start
```

The build emits a service worker tied to the production application build. Development mode intentionally does not install the production service worker, avoiding stale development assets. Use an HTTPS deployment or localhost to test installation and offline behavior. A phone on your local network can view the development server through the Mac's LAN address, subject to local firewall settings; PWA features may require HTTPS.

## Application

- Home dashboard with today's program, weekly schedule and real training history.
- Five-day Push–Pull–Legs–Upper–Lower program with guided warm-up/cooldown and editable routines.
- Persistent active workouts with set types, notes, previous performance, canonical kg storage and kg/lb conversion.
- Rest timers based on absolute timestamps so backgrounding does not depend on decrementing counters.
- Searchable exercise catalog and technique guidance, history and optional conservative progression suggestions.
- Real workout analytics, personal records, calendar and optional bodyweight check-ins.
- Guided mobility, recovery and configurable gentle pelvic floor sessions, including relaxation-only mode.
- JSON export/validated replacement restore, CSV history export, storage controls and confirmed local data deletion.

All data lives on this device by default. See [Privacy](docs/PRIVACY.md) for storage and backup details.

## Exercise animation status

**No licensed anatomical exercise animation assets were supplied or purchased.** The player and extensible provider mapping are implemented with explicitly labeled static fallback posters. The default application does not claim these posters are exercise demonstrations.

[Animation integration and provider/license investigation](docs/ANIMATIONS.md) explains how to add owned or appropriately licensed WebM/MP4 videos, verify redistribution and offline permissions, and test playback. Streaming-only licenses must never be enabled for persistent downloads. No third-party copyrighted assets were scraped or bundled.

## Offline behavior

After a successful first online production load and service-worker activation, cached application routes and bundles support offline use. IndexedDB keeps workout logs and unfinished sessions on the device. The offline fallback handles uncached navigations. Explicitly downloaded, appropriately licensed local videos can be stored separately and removed in Settings.

Install via the browser's application menu. On supported iOS browsers, use Share → Add to Home Screen. Installation, persistent storage, sound, vibration and background execution vary by browser. In-app timers reconcile timestamps on return; reliable closed-app/background notifications are not promised.

Export regular JSON backups. Browser/site-data deletion or storage eviction can remove IndexedDB records. Backup restore is a replacement operation, requires confirmation, validates entity shapes and relationships, and writes in a single IndexedDB transaction. Exported backups are not encrypted.

## Routes

`/`, `/workout`, `/workout/active`, `/routines`, `/routines/[id]`, `/exercises`, `/exercises/[id]`, `/history`, `/history/[id]`, `/progress`, `/mobility`, `/recovery`, `/pelvic-floor`, `/calendar`, `/profile`, `/settings`.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

The Playwright suite requires a compatible installed Chromium browser. If needed, run `npx playwright install chromium` before end-to-end tests. A browser install may need network access. Run a development server in another terminal before `npm run test:e2e`, or set `PLAYWRIGHT_START_SERVER=1` to let the runner start one. Use `PLAYWRIGHT_CHANNEL=chrome` to use an installed Google Chrome. Unit/integration tests use Vitest and fake-indexeddb. See [verification status and browser limits](docs/QA.md) for the exact checks and production offline test commands.

## Structure

- `src/app`: App Router route wrappers and layout.
- `src/features`: workout, routine, exercise, recovery, analytics and settings behavior.
- `src/components`: shared accessible UI, navigation, exercise player and timer components.
- `src/data`: original exercise guidance and the seeded personalized program.
- `src/lib/db`: versioned Dexie database and migrations.
- `src/lib/calculations`: unit conversion, volume, estimated 1RM and double progression.
- `src/lib/validation` and `src/lib/storage`: validated backups and licensed media cache.
- `src/lib/animations`: provider interface and reviewed animation registry.
- `src/lib/sync`: future opt-in synchronization boundary.
- `tests`: automated unit, integration and browser tests.

Stored weights are kg. Added bodyweight loading, assistance values, timed efforts and distance tracking retain their measurement semantics. Training volume is calculated from actual completed external-load sets; bodyweight and assisted efforts are not mixed into a fabricated load total. Estimated 1RM is labeled as an estimate and is limited to supported low-repetition weighted sets.

## Deploy on Vercel

1. Put the source in a repository. Keep private purchased assets out of public source control unless their license expressly permits repository redistribution.
2. Import the repository into Vercel and choose the Next.js framework preset.
3. Use `npm install` as the install command and `npm run build` as the build command.
4. No environment variables or external database are required. Deploy over HTTPS.
5. Open the deployment online, wait for the service worker to activate, then verify installation, offline refresh and an unfinished workout on your target browsers.

A compatible Node host can also run `npm run build` followed by `npm start` behind an HTTPS reverse proxy. Serve `/sw.js` without long-lived HTTP caching and keep the manifest/icons public. Do not place per-user fitness data in shared server or CDN caches.

## Optional Supabase

Cloud sync is **not enabled or implemented as a live service**. [Supabase architecture notes](docs/SUPABASE.md) include an adapter boundary, proposed PostgreSQL/RLS schema and consent/conflict requirements for a future integration. The app functions without Supabase credentials.

## Known platform and content limits

- Anatomical WebM/MP4 demonstrations require licensed assets; the default library has honest fallbacks.
- Background audio/vibration and closed-app notifications depend on the platform; no reliable background notification claim is made.
- Storage persistence and PWA installation depend on browser support and a secure origin.
- Automated guidance is general fitness information and is not medical advice. Pelvic floor strengthening is not suitable for everyone, especially with pelvic pain or excessive tension; use relaxation-only mode and seek professional assessment for persistent symptoms.
