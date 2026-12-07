/**
 * Future opt-in cloud boundary. The shipped app never creates this adapter and
 * contains no Supabase client, credentials, network requests or automatic sync.
 */
export type SyncEntityKind =
  | "profile"
  | "settings"
  | "exercise"
  | "animation"
  | "routine"
  | "session"
  | "measurement"
  | "mobility-routine"
  | "mobility-session"
  | "recovery-session"
  | "pelvic-session"
  | "schedule";
export interface SyncDocument {
  id: string;
  kind: SyncEntityKind;
  revision: number;
  updatedAt: string;
  deletedAt?: string;
  payload: unknown;
}
export interface SyncConsent {
  enabled: true;
  includePelvicFloor: boolean;
  grantedAt: string;
}
export interface SyncBatch {
  documents: SyncDocument[];
  cursor: string | null;
}
export interface CloudSyncAdapter {
  /** Requires authenticated user, explicit consent, and row-level security. */
  push(
    documents: SyncDocument[],
    consent: SyncConsent,
  ): Promise<{ accepted: string[]; conflicts: SyncDocument[] }>;
  pull(cursor: string | null, consent: SyncConsent): Promise<SyncBatch>;
  deleteAccountData(): Promise<void>;
}
export const syncStatus = { enabled: false, provider: null } as const;
