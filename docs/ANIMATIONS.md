# Licensed exercise demonstrations

## Current asset status

No exercise video library, account, API key or purchased license was supplied. FitTrack therefore includes **no anatomical exercise video demonstrations**. Every seeded exercise has an explicit unavailable mapping and an original static FitTrack placeholder poster. The placeholder is labeled and does not purport to show correct movement or anatomy.

The player supports local WebM and MP4 sources, looping, play/pause, 0.5×/1×/1.5× playback, full-screen viewing, posters, failure fallback and explicit offline downloads for eligible local assets. These controls become useful when real, reviewed assets are mapped. The default catalog does not invent video URLs.

## Provider investigation

The following providers have distinct licenses; similar names do not imply shared ownership or permissions. Review the current agreement and obtain the appropriate license before using any content.

| Provider                                                                                                                  | Access and storage considerations                                                                                                                                                                                                                                                                           | Included in FitTrack |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| [MuscleWiki API](https://api.musclewiki.com/api-terms)                                                                    | Account/API access required. Current terms restrict media to streamed playback with transient buffering. Persistent offline media and rehosting are prohibited. Attribution and embedded branding requirements also apply.                                                                                  | No                   |
| [ExerciseDB / AscendAPI API](https://exercisedb.notion.site/ExerciseDB-API-Terms-of-Use-226983b728ca8090bf7be79564e4b356) | Subscription and API terms apply. The reviewed API terms prohibit persistent storage and limit operational caching. An open-source API server's software license does not establish rights to its media.                                                                                                    | No                   |
| [ExerciseDB.io purchased dataset](https://exercisedb.io/terms)                                                            | A separate product. The reviewed terms permit use of purchased data and GIFs within a licensed app, while prohibiting redistribution as a standalone dataset or media library. It supplies GIFs, so suitability for this app's WebM/MP4 requirement and any conversion rights must be confirmed separately. | No                   |
| [Exercise Animatic](https://www.exerciseanimatic.com/license)                                                             | Commercial app licenses are available for purchased videos. Confirm your product, source-repository distribution, end-user caching, conversions and offline rights in the actual purchase agreement.                                                                                                        | No                   |

Review date: December 6, 2026. No media was scraped, downloaded from these services, purchased or redistributed. Contract terms can change; retained written permission is necessary when the public agreement does not clearly cover an intended use.

## Add a reviewed local asset

1. Obtain a suitable animation and written display/distribution permission. Confirm that the human model, exercise technique, equipment and muscle highlighting meet the application's requirements. Avoid embedding provider keys in client code.
2. Put approved videos in `public/animations/` and a corresponding static poster in `public/posters/`. Do not commit purchased assets into a publicly accessible source repository unless the license permits that distribution.
3. Add a reviewed entry to `animationRegistry` in `src/lib/animations/providers.ts`, keyed by the stable exercise ID. Do not change exercise IDs or historical exercise snapshots.
4. Record source, purchase/license evidence and scope. Set `verifiedAt` only after review. Set `offlineAllowed` only if the actual agreement permits end-user downloads and persistent device caching.
5. Check playback on iOS Safari, Android Chrome and a desktop browser, then test a failed request and a cached offline reload.

Example field mapping (replace all paths with files you actually own):

```ts
animationRegistry["bench-press"] = {
  id: "licensed-bench-v1",
  exerciseId: "bench-press",
  provider: "local",
  webm: "/animations/your-owned-bench-press.webm",
  mp4: "/animations/your-owned-bench-press.mp4",
  poster: "/posters/your-owned-bench-press.jpg",
  license: "Your actual agreement and permitted-use summary",
  licenseUrl: "https://your-provider.example/actual-license",
  attribution: "Attribution required by your agreement",
  offlineAllowed: false, // Enable only with verified offline permission.
  verifiedAt: "2026-12-06T12:00:00.000Z",
  createdAt: "2026-12-06T12:00:00.000Z",
  updatedAt: "2026-12-06T12:00:00.000Z",
};
```

Those are documentation-only example paths, not shipped or playable assets.

## Provider boundary and offline storage

`AnimationProvider` defines asynchronous exercise-ID resolution. `resolveAnimation` uses a reviewed source-code registry override before stored database metadata. A future external integration should acquire short-lived URLs through a Next.js route handler where necessary, keep API keys server-only, and use the provider's permitted caching headers and transport. It must not enable persistent caching for streaming-only content.

`src/lib/storage/animation-cache.ts` exposes `downloadAnimation`, `listDownloadedAnimations`, `removeAnimation` and `clearDownloadedAnimations`. Downloads require `offlineAllowed`, a verification timestamp and an available source; only local mapped MP4/WebM URLs are accepted. The cache is named `fittrack-media-v1`. Settings lists downloaded bytes and allows removal. No media download occurs automatically.

Backups contain animation metadata, not video bytes. Import accepts safe local asset paths only, so a JSON restore cannot silently introduce a remote media origin. Downloads must be requested again after restore.

## Open-source research update

The [Forge Motion repository](https://github.com/Dante3750/forge-motion) states that its rendered images are CC0 and credits MakeHuman CC0 graphical assets. Its media branch contains animated WebP previews and sprite sheets, rather than ready-to-use MP4/WebM files. The project does not claim that its ordinary renders highlight active muscles, and its published movement catalog does not contain the requested seated 90/90 hip rotations. Its broad exercise mapping includes approximate substitutions, so individual movements must be checked before use. No Forge Motion assets have been bundled or mapped.

[Workout Free Videos](https://github.com/namnq/workout-free-videos) declares its videos CC0, but the associated GymPlan site separately describes licensed footage; the source chain and individual clip quality were not independently verified. Its catalog does not contain seated 90/90 hip rotations. No videos from that repository have been bundled or mapped.

[Form exercise motion studio](https://github.com/blwsk/exercise-animations) documents a MakeHuman-derived CC0 character, but the inspected repository does not state a project-wide license for its authored motions and code. Its eight motions do not include 90/90 hip rotations. No project assets or code have been incorporated.

These sources are candidates for further review, not a claim that their clips have been visually or technically validated. This workspace's shell cannot download media, and the available browser host could not inspect the animations. Exercise-specific fallbacks remain until usable media is obtained and reviewed.

## Personal reference media

At the user's explicit request, selected GIFs from `JahelCuadrado/ExerciseGymGifsDB` commit `f6d16e977fbee3c04295311c44cb8374ca8ff182` were copied as temporary personal reference assets. The matching list and original paths are recorded in `src/lib/animations/personal-gifs.json`. MP4 copies and posters were generated from the GIFs for the existing video player; original GIFs are retained. This is a user-requested personal prototype: **the repository owner states that they do not own or grant rights to the collected images**. Rights and redistribution permissions are unverified, so these files must not be published, redistributed, or represented as licensed. They are not placed in the service worker's offline cache. GIF headers were checked, but no antivirus scanner was available. Visual review of the initial frame was performed; full exercise technique and clinical accuracy have not been verified. Remove or replace these references before publishing.
