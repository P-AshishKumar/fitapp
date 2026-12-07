# Optional Supabase cloud backup

FitTrack works without an account. An optional manual backup can copy workout data to your own Supabase project and restore it on another device. This is not automatic synchronization: backup replaces the cloud copy and restore replaces the local workout data. Back up local data first and choose the newest copy carefully. Pelvic floor sessions, active guides and the relaxation-only preference remain local; free-text notes are uploaded and should be reviewed before backup.

## Setup

1. Create a Supabase project and run `supabase/fittrack_backups.sql` in its SQL Editor. The SQL enables row-level security and restricts access to the authenticated owner. Verify policies using two separate test accounts before real use.
2. In project API settings find the project URL and **publishable** key (or the legacy anon key). Never use a secret or service-role key in the browser.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` for local development and the hosting provider's environment settings for deployment; restart or rebuild after changing them. These public values are embedded in browser code.
4. In Authentication → URL Configuration, set the production Site URL and add the exact `/settings` redirect for each origin you use, including `http://localhost:3000/settings` for local development. Ensure email sign-in is enabled. Supabase email has rate limits and production email may require a custom provider.
5. Open Settings, request a sign-in link, open it on the same device, select Connect account, and explicitly choose Back up this device. On a second device sign in to the same account and choose Restore from cloud.

Signing out does not delete the cloud backup. Delete the user's record through the Supabase dashboard if needed. Keep independent JSON exports; a single cloud snapshot is not version history. Data in free-text notes may contain sensitive information and is included in backups. Do not upload animation media without suitable rights.

## Limitations

There is no automatic sync, conflict resolution, account deletion UI, or protection against two devices overwriting the same cloud backup. A free Supabase project may pause after inactivity. Offline workouts continue locally and require an explicit backup after reconnection. Cloud behavior must be tested against a configured real project before relying on it.
