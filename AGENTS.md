# FitTrack project conventions

- Next.js App Router, strict TypeScript, local-first Dexie. Never read IndexedDB during SSR.
- Use the feature modules and the existing design tokens. No fake personal history or analytics.
- All stored weights are kg, all durations are seconds or explicitly named milliseconds. Convert at boundaries only.
- Completed sessions contain exercise/routine snapshots. Editing source routines must not rewrite history.
- Persist session mutations atomically before reporting success. Rest timers use absolute timestamps.
- No tracking, network sync, or media caching without explicit permission and appropriate asset licensing.
- Only map verified media. Missing licensed assets must display an honest fallback.
- Keep service-worker cache version tied to the production build. Never cache API streams or unapproved external media.
- Validate imports fully before a single atomic replace. Retain a restore confirmation.
- Run npm run typecheck, npm run lint, npm test, npm run build, and npm run test:e2e for meaningful changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
