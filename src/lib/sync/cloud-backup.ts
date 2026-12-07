import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createBackup, restoreBackup } from "@/lib/storage/backup";
import { validateBackup, type FitTrackBackup, MAX_BACKUP_BYTES } from "@/lib/validation/backup";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloudConfigured = Boolean(url && key);
let client: SupabaseClient | undefined;
export function cloudClient() {
  if (!url || !key) throw new Error("Cloud backup is not configured. See docs/SUPABASE.md.");
  return (client ??= createClient(url, key));
}

/** Remove pelvic floor activity and its preference before transmission. */
export function prepareCloudBackup(backup: FitTrackBackup): FitTrackBackup {
  return validateBackup({ ...backup, data: { ...backup.data,
    pelvicSessions: [],
    guides: backup.data.guides.filter((g) => g.routineId !== "pelvic-floor" && !g.pelvicConfig && !g.id.startsWith("pelvic:")),
    settings: backup.data.settings.map((s) => ({ ...s, relaxationOnly: false })),
  } });
}

/** Preserve private pelvic floor information on the receiving device. */
export function mergeLocalPelvic(cloud: FitTrackBackup, local: FitTrackBackup): FitTrackBackup {
  return validateBackup({ ...cloud, data: { ...cloud.data,
    pelvicSessions: local.data.pelvicSessions,
    guides: [...cloud.data.guides.filter((g) => g.routineId !== "pelvic-floor" && !g.pelvicConfig && !g.id.startsWith("pelvic:")),
      ...local.data.guides.filter((g) => g.routineId === "pelvic-floor" || Boolean(g.pelvicConfig) || g.id.startsWith("pelvic:"))],
    settings: cloud.data.settings.map((s) => ({ ...s, relaxationOnly: local.data.settings[0]?.relaxationOnly ?? false })),
  } });
}

export async function uploadCloudBackup(userId: string) {
  const backup = prepareCloudBackup(await createBackup());
  if (new TextEncoder().encode(JSON.stringify(backup)).byteLength > MAX_BACKUP_BYTES) throw new Error("Backup exceeds the 20 MB limit.");
  const { error } = await cloudClient().from("fittrack_backups").upsert({ owner_id: userId, payload: backup, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
export async function fetchCloudBackup(userId: string) {
  const { data, error } = await cloudClient().from("fittrack_backups").select("payload,updated_at").eq("owner_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("No cloud backup found for this account.");
  return { backup: validateBackup(data.payload), updatedAt: data.updated_at as string };
}
export async function restoreCloudBackup(backup: FitTrackBackup) {
  await restoreBackup(mergeLocalPelvic(backup, await createBackup()));
}
