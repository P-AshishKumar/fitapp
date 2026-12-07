"use client";
import { useState } from "react";
import { Cloud } from "lucide-react";
import { Button, Card, Field, Input } from "@/components/ui";
import { useApp, serialized } from "@/stores/app";
import { cloudClient, cloudConfigured, fetchCloudBackup, restoreCloudBackup, uploadCloudBackup } from "@/lib/sync/cloud-backup";

export function CloudBackup() {
  const [email, setEmail] = useState("");
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { load } = useApp();
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setMessage("");
    try { await fn(); } catch (error) { setMessage(error instanceof Error ? error.message : "Cloud operation failed."); } finally { setBusy(false); }
  };
  return <Card className="p-6 space-y-4">
    <div className="flex items-center gap-3"><Cloud className="text-primary" /><h2 className="text-xl font-semibold">Cloud backup</h2></div>
    <p className="text-sm text-muted">Optional manual backup to Supabase. Workouts and measurements are uploaded only when you choose. Pelvic floor history and preferences stay on this device. This does not automatically sync or merge devices.</p>
    {!cloudConfigured ? <p className="text-sm text-muted">Not configured. Add your Supabase project URL and publishable key to enable this feature; see docs/SUPABASE.md.</p> : <>
      {!user ? <>
        <Field label="Email address"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !email.trim()} onClick={() => void run(async () => {
            const { error } = await cloudClient().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/settings` } });
            if (error) throw error;
            setMessage("Check your email for the sign-in link. Open it on this device, then select Connect account.");
          })}>Email sign-in link</Button>
          <Button variant="secondary" disabled={busy} onClick={() => void run(async () => {
            const { data, error } = await cloudClient().auth.getUser();
            if (error || !data.user) throw new Error("No signed-in account found. Request a sign-in link first.");
            setUser({ id: data.user.id, email: data.user.email });
          })}>Connect account</Button>
        </div>
      </> : <>
        <p className="text-sm">Signed in as {user.email ?? "your account"}</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void run(async () => {
            if (!window.confirm("Upload this device’s workout data and replace your existing cloud backup? Pelvic floor history stays on this device.")) return;
            await uploadCloudBackup(user.id); setMessage("Cloud backup saved.");
          })}>Back up this device</Button>
          <Button variant="secondary" disabled={busy} onClick={() => void run(async () => {
            const cloud = await fetchCloudBackup(user.id);
            if (!window.confirm(`Restore the cloud backup from ${new Date(cloud.updatedAt).toLocaleString()}? This replaces local workout data. Pelvic floor data remains on this device. Export a local backup first if needed.`)) return;
            await serialized(() => restoreCloudBackup(cloud.backup)); await load(); setMessage("Cloud backup restored on this device. Refresh to reload all preferences.");
          })}>Restore from cloud</Button>
          <Button variant="ghost" disabled={busy} onClick={() => void run(async () => { const { error } = await cloudClient().auth.signOut(); if (error) throw error; setUser(null); setMessage("Signed out. Your cloud backup remains stored."); })}>Sign out</Button>
        </div>
      </>}
    </>}
    {message && <p role="status" className="text-sm text-muted">{message}</p>}
  </Card>;
}
