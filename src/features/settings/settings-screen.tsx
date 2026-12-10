"use client";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Download,
  Upload,
  ShieldCheck,
  HardDrive,
  Trash2,
  CheckCircle2,
  Volume2,
  Smartphone,
} from "lucide-react";
import {
  Button,
  Card,
  Field,
  Input,
  Select,
  PageHeader,
  Empty,
  Modal,
  Badge,
} from "@/components/ui";
import { useApp, serialized } from "@/stores/app";
import { download } from "@/lib/utils";
import {
  MAX_BACKUP_BYTES,
  parseBackup,
  type FitTrackBackup,
} from "@/lib/validation/backup";
import {
  createBackup,
  restoreBackup,
  clearLocalData,
  workoutCSV,
} from "@/lib/storage/backup";
import {
  listDownloadedAnimations,
  removeAnimation,
  clearDownloadedAnimations,
  downloadAnimation,
} from "@/lib/storage/animation-cache";
import type { UserSettings } from "@/types";
import { feedback, primeAudio } from "@/lib/feedback";
import { CloudBackup } from "./cloud-backup";
const settingsSchema = z.object({
  unit: z.enum(["kg", "lb"]),
  theme: z.enum(["dark", "light"]),
  defaultRest: z
    .string()
    .refine(
      (v) => /^\d+$/.test(v) && Number(v) >= 5 && Number(v) <= 1800,
      "Choose 5–1800 seconds.",
    ),
  sound: z.boolean(),
  vibration: z.boolean(),
  relaxationOnly: z.boolean(),
});
type SettingsForm = z.infer<typeof settingsSchema>;
function Toggle({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 border-t border-border py-4">
      <span>
        <span className="block font-medium">{label}</span>
        <span className="mt-1 block text-sm text-muted">{description}</span>
      </span>
      {children}
    </label>
  );
}
export function SettingsScreen() {
  const {
    settings,
    setSettings,
    sessions,
    animations,
    exercises,
    load,
    toast,
  } = useApp();
  const form = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { ...settings, defaultRest: String(settings.defaultRest) },
  });
  const [pending, setPending] = useState<FitTrackBackup | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearText, setClearText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState<{ url: string; bytes: number }[]>([]);
  const [storage, setStorage] = useState<{
    usage?: number;
    quota?: number;
    persisted?: boolean;
  }>({});
  const picker = useRef<HTMLInputElement>(null);
  const refreshStorage = async () => {
    setFiles(await listDownloadedAnimations());
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      const persisted = await navigator.storage.persisted?.();
      setStorage({ ...estimate, persisted });
    }
  };
  useEffect(() => {
    void refreshStorage().catch(() => {});
  }, []);
  const perform = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to complete this action.",
      );
    } finally {
      setBusy(false);
    }
  };
  const save = async (values: SettingsForm) => {
    await perform(async () => {
      await setSettings({
        ...values,
        defaultRest: Number(values.defaultRest),
      } as Partial<UserSettings>);
      toast("Preferences saved.");
    });
  };
  const exportJSON = async () => {
    await perform(async () => {
      download(
        `fittrack-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(await createBackup(), null, 2),
      );
      toast("Backup exported. Keep it somewhere private.");
    });
  };
  const importFile = async (file: File) => {
    await perform(async () => {
      if (file.size > MAX_BACKUP_BYTES)
        throw Error("Backup exceeds the 20 MB limit.");
      const backup = parseBackup(await file.text());
      setConfirmRestore(false);
      setPending(backup);
    });
  };
  const restore = async () => {
    if (!pending || !confirmRestore) return;
    await perform(async () => {
      await serialized(() => restoreBackup(pending));
      await clearDownloadedAnimations();
      await load();
      setPending(null);
      await refreshStorage();
      form.reset({
        ...useApp.getState().settings,
        defaultRest: String(useApp.getState().settings.defaultRest),
      });
      toast("Backup restored on this device.");
    });
  };
  const clear = async () => {
    if (clearText !== "DELETE") return;
    await perform(async () => {
      await serialized(() => clearLocalData());
      await clearDownloadedAnimations();
      await load();
      setClearOpen(false);
      setClearText("");
      await refreshStorage();
      form.reset({
        ...useApp.getState().settings,
        defaultRest: String(useApp.getState().settings.defaultRest),
      });
      toast("Personal data cleared. Your default program is ready.");
    });
  };
  const licensed = animations.filter(
    (a) =>
      a.provider !== "unavailable" &&
      a.offlineAllowed &&
      a.verifiedAt &&
      (a.mp4 || a.webm),
  );
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PREFERENCES"
        title="Train your way."
        description="Small settings that make FitTrack feel like you."
      />
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300"
        >
          {error}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-1 text-xl font-semibold">Training preferences</h2>
          <p className="mb-6 text-sm text-muted">
            Weights are stored in kg and converted for display.
          </p>
          <form onSubmit={form.handleSubmit(save)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Weight unit">
                <Select {...form.register("unit")} aria-label="Weight unit">
                  <option value="kg">Kilograms (kg)</option>
                  <option value="lb">Pounds (lb)</option>
                </Select>
              </Field>
              <Field label="Appearance">
                <Select {...form.register("theme")}>
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </Select>
              </Field>
            </div>
            <Field
              label="Default rest (seconds)"
              hint={
                form.formState.errors.defaultRest?.message ||
                "Used for newly added exercises. Existing routines keep their configured rest."
              }
            >
              <Input
                {...form.register("defaultRest")}
                type="number"
                min="5"
                max="1800"
                step="1"
                inputMode="numeric"
              />
            </Field>
            <Toggle
              label="Sound cues"
              description="A gentle cue when an in-app timer finishes."
            >
              <input
                className="size-5 accent-primary"
                type="checkbox"
                {...form.register("sound")}
              />
            </Toggle>
            <Toggle
              label="Vibration cues"
              description="Where supported by your device and browser."
            >
              <input
                className="size-5 accent-primary"
                type="checkbox"
                {...form.register("vibration")}
              />
            </Toggle>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  primeAudio();
                  feedback({ vibration: true, sound: form.getValues("sound") });
                  toast("Test sent. If you felt it, enable vibration above and save preferences.");
                }}
              >
                Test vibration
              </Button>
              <p className="text-xs text-muted">Works only if your browser and phone allow vibration.</p>
            </div>
            <Toggle
              label="Relaxation-only pelvic floor"
              description="Make gentle breathing and relaxation your default."
            >
              <input
                className="size-5 accent-primary"
                type="checkbox"
                {...form.register("relaxationOnly")}
              />
            </Toggle>
            <Button
              type="submit"
              disabled={busy || form.formState.isSubmitting}
            >
              Save preferences
            </Button>
          </form>
          <p className="mt-4 text-xs text-muted">
            Keep FitTrack open and visible for timer cues. Browsers may pause
            timers and block vibration when the screen is locked, another app is
            open, or FitTrack is closed.
          </p>
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <ShieldCheck className="text-primary" />
              <h2 className="text-xl font-semibold">
                Your data belongs to you
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              By default data stays in this browser on this device. Fitness,
              bodyweight and pelvic floor history are included in your private
              backup. Export regularly; clearing browser storage can remove your
              data.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={exportJSON} disabled={busy}>
                <Download size={18} /> Export JSON
              </Button>
              <Button
                variant="secondary"
                onClick={() => picker.current?.click()}
                disabled={busy}
              >
                <Upload size={18} /> Restore backup
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  download(
                    "fittrack-workout-history.csv",
                    workoutCSV(sessions),
                    "text/csv;charset=utf-8",
                  );
                  toast("Workout history exported.");
                }}
              >
                Export CSV
              </Button>
            </div>
            <input
              ref={picker}
              className="hidden"
              type="file"
              accept=".json,application/json"
              aria-label="Choose FitTrack backup"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importFile(file);
                e.target.value = "";
              }}
            />
            <p className="mt-4 text-xs text-muted">
              JSON restores all local data. CSV is a readable log of completed
              sets, including warm-ups.
            </p>
          </Card>
          <CloudBackup />
        </div>
      </div>
      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <HardDrive className="text-primary" />
              <h2 className="text-xl font-semibold">Offline storage</h2>
            </div>
            <p className="mt-2 text-sm text-muted">
              {storage.usage !== undefined
                ? `${(storage.usage / 1048576).toFixed(1)} MB used by this site`
                : "Storage usage is provided when supported by your browser."}
              {storage.quota
                ? ` · ${(storage.quota / 1048576).toFixed(0)} MB estimated quota`
                : ""}
            </p>
          </div>
          {storage.persisted ? (
            <Badge>
              <CheckCircle2 size={14} /> Persistent storage granted
            </Badge>
          ) : (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() =>
                perform(async () => {
                  const granted = await navigator.storage?.persist?.();
                  await refreshStorage();
                  toast(
                    granted
                      ? "Persistent storage granted."
                      : "This browser manages storage automatically. Keep regular backups.",
                  );
                })
              }
            >
              Request persistent storage
            </Button>
          )}
        </div>
        <p className="mb-4 text-sm text-muted">
          Licensed videos can be downloaded individually. No exercise
          demonstration assets are bundled yet; guidance and workout logging
          work without them.
        </p>
        {licensed.length > 0 && (
          <div className="mb-5 space-y-3">
            {licensed.map((a) => (
              <div
                className="flex items-center justify-between gap-4 rounded-xl bg-secondary p-4"
                key={a.id}
              >
                <span>
                  {exercises.find((e) => e.id === a.exerciseId)?.name ??
                    a.exerciseId}
                </span>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    perform(async () => {
                      await downloadAnimation(a);
                      await refreshStorage();
                      toast("Licensed demonstration downloaded.");
                    })
                  }
                >
                  <Download size={16} /> Download
                </Button>
              </div>
            ))}
          </div>
        )}
        {files.length ? (
          <div className="divide-y divide-border">
            {files.map((file) => (
              <div
                key={file.url}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">
                    {decodeURIComponent(file.url.split("/").pop() ?? file.url)}
                  </p>
                  <p className="text-xs text-muted">
                    {(file.bytes / 1048576).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${file.url.split("/").pop()}`}
                  disabled={busy}
                  onClick={() =>
                    perform(async () => {
                      await removeAnimation(file.url);
                      await refreshStorage();
                    })
                  }
                >
                  <Trash2 size={18} />
                </Button>
              </div>
            ))}
            <Button
              className="mt-4"
              variant="secondary"
              disabled={busy}
              onClick={() =>
                perform(async () => {
                  await clearDownloadedAnimations();
                  await refreshStorage();
                  toast("Downloaded videos removed.");
                })
              }
            >
              Remove downloaded videos
            </Button>
          </div>
        ) : (
          <Empty
            title="No downloaded demonstrations"
            description="Download controls appear when appropriately licensed videos are added."
          />
        )}
        <div className="mt-5 flex items-start gap-3 rounded-xl bg-secondary p-4">
          <Smartphone className="shrink-0 text-primary" size={20} />
          <p className="text-sm text-muted">
            Install from your browser menu, or use Share → Add to Home Screen on
            supported iOS browsers. Offline access requires a production build
            and a successful first online load.
          </p>
        </div>
      </Card>
      <Card className="border-red-500/20 p-6">
        <h2 className="font-semibold">Clear this device</h2>
        <p className="mt-2 text-sm text-muted">
          Permanently remove your local history, measurements, custom routines
          and settings. Export a backup first.
        </p>
        <Button
          className="mt-4"
          variant="danger"
          onClick={() => {
            setClearText("");
            setClearOpen(true);
          }}
        >
          Clear local data
        </Button>
      </Card>
      <Modal
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setPending(null);
        }}
        title="Restore this backup?"
        description="This replaces the fitness information currently stored on this device."
      >
        {pending && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-secondary p-4">
              <div>
                <p className="text-2xl font-semibold">
                  {
                    pending.data.sessions.filter(
                      (s) => s.status === "completed",
                    ).length
                  }
                </p>
                <p className="text-sm text-muted">completed workouts</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">
                  {pending.data.routines.length}
                </p>
                <p className="text-sm text-muted">workout routines</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">
                  {pending.data.measurements.length}
                </p>
                <p className="text-sm text-muted">measurements</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">
                  {pending.data.pelvicSessions.length +
                    pending.data.mobilitySessions.length +
                    pending.data.recoverySessions.length}
                </p>
                <p className="text-sm text-muted">guided sessions</p>
              </div>
            </div>
            <p className="text-sm text-muted">
              Exported {new Date(pending.exportedAt).toLocaleString()}. Imported
              videos are not downloaded automatically.
            </p>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-primary"
                checked={confirmRestore}
                onChange={(e) => setConfirmRestore(e.target.checked)}
              />
              I understand that this will replace my current local data.
            </label>
            <div className="flex flex-wrap gap-3">
              <Button disabled={!confirmRestore || busy} onClick={restore}>
                {busy ? "Restoring…" : "Replace and restore"}
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setPending(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        open={clearOpen}
        onOpenChange={(open) => {
          if (!busy) setClearOpen(open);
        }}
        title="Permanently clear local data"
        description="This action removes personal fitness data from this browser. Your default program will be reset."
      >
        <div className="space-y-5">
          <Button variant="secondary" disabled={busy} onClick={exportJSON}>
            <Download size={18} /> Export backup first
          </Button>
          <Field label="Type DELETE to confirm">
            <Input
              value={clearText}
              onChange={(e) => setClearText(e.target.value)}
              autoComplete="off"
            />
          </Field>
          <div className="flex gap-3">
            <Button
              variant="danger"
              disabled={clearText !== "DELETE" || busy}
              onClick={clear}
            >
              {busy ? "Clearing…" : "Delete local data"}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setClearOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted">
        <Volume2 size={14} /> FitTrack · local-first, private by default
      </div>
    </div>
  );
}
