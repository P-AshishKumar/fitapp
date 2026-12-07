# Local data and privacy

FitTrack stores workouts, routines, body measurements, preferences and guided-session history in this browser's IndexedDB database. There is no login, analytics tracker or automatic synchronization. Exercise guidance is available from locally seeded text.

Installing the PWA and loading the application downloads application assets from its host. Choosing to download a reviewed local animation also requests that asset from the host. This does not transmit your workout log. A future external media provider could receive playback network requests; no external exercise library is configured in the supplied application.

Fitness and pelvic floor records may be sensitive. JSON exports include all local records and **are not encrypted**. Keep them in private storage, consider your device's backup settings, and avoid sending them to shared devices or untrusted services. CSV exports include completed workout sets and exercise notes, but do not include pelvic floor records or bodyweight measurements.

Browser storage is local to an origin, browser profile and device. Moving to another hostname, clearing site data, private browsing or device storage eviction can make records unavailable. Use Settings to request persistent storage where supported and export backups regularly. A persistence grant is browser-dependent and is not a substitute for a backup.

Restoring a valid backup replaces this browser's current local records after explicit confirmation. It does not merge records or download videos. Clear local data requires typing DELETE; it removes personal records and resets the default program. Downloaded exercise video bytes are removed as part of clear and restore actions.

No medical diagnosis or treatment is provided. Exercise and pelvic floor guidance should be adapted to individual circumstances; consult a qualified professional for persistent symptoms.
