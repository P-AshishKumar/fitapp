"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import {
  Check,
  Heart,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Wind,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Modal,
  PageHeader,
  Progress,
  Select,
} from "@/components/ui";
import { db } from "@/lib/db";
import { clock, stamp, uid } from "@/lib/utils";
import { useApp } from "@/stores/app";
import {
  advancePelvic,
  defaultPelvicConfig,
  elapsedActiveMs,
  pauseGuide,
  pelvicPhases,
  remainingSeconds,
  startGuide,
  validPelvicConfig,
  type GuideRuntime,
  type PelvicConfig,
} from "./timing";
import { enableCues, playCue } from "./cues";
const guideId = "pelvic:session";
export function PelvicFloorScreen() {
  const { settings, pelvicSessions, run, load, toast, setSettings } = useApp();
  const [config, setConfig] = useState<PelvicConfig>({
      ...defaultPelvicConfig,
      relaxationOnly: settings.relaxationOnly,
    }),
    [progress, setProgress] = useState<GuideRuntime | null>(null),
    [hydrated, setHydrated] = useState(false),
    [now, setNow] = useState(() => Date.now()),
    [busy, setBusy] = useState(false),
    [resetOpen, setResetOpen] = useState(false);
  const ref = useRef<GuideRuntime | null>(null),
    queue = useRef<Promise<unknown>>(Promise.resolve()),
    finishing = useRef(false);
  const phases = useMemo(() => pelvicPhases(config), [config]);
  const persist = useCallback(async (next: GuideRuntime) => {
    next.updatedAt = stamp();
    const previous = ref.current;
    ref.current = next;
    const pending = queue.current.then(() => db.guides.put(next));
    queue.current = pending.catch(() => {});
    try {
      await pending;
      setProgress(next);
    } catch (error) {
      ref.current = previous;
      throw error;
    }
  }, []);
  useEffect(() => {
    let live = true;
    void run(async () => {
      const saved = (await db.guides.get(guideId)) as GuideRuntime | undefined;
      if (live) {
        if (
          saved &&
          saved.pelvicConfig &&
          validPelvicConfig(saved.pelvicConfig)
        ) {
          const restored = {
            ...saved,
            elapsedMs: saved.elapsedMs ?? 0,
            runStartedAt: saved.runStartedAt ?? null,
            repetitions: saved.repetitions ?? 0,
          };
          ref.current = restored;
          setConfig(saved.pelvicConfig);
          setProgress(restored);
        }
        setHydrated(true);
      }
    });
    return () => {
      live = false;
    };
  }, [run]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    const sync = () => setNow(Date.now());
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    const current = ref.current;
    if (!current?.running) return;
    const next = advancePelvic(
      current,
      pelvicPhases(current.pelvicConfig ?? config),
      now,
    );
    if (next.index !== current.index || next.running !== current.running)
      void run(async () => {
        await persist(next);
        playCue(settings.sound, settings.vibration);
      });
  }, [now, config, persist, run, settings.sound, settings.vibration]);
  const act = async (action: (p: GuideRuntime) => GuideRuntime) => {
    const current = ref.current;
    if (!current || busy) return;
    setBusy(true);
    await run(async () => persist(action(current)));
    setBusy(false);
  };
  const start = async () => {
    if (!validPelvicConfig(config) || busy || !hydrated) return;
    enableCues(settings.sound);
    const date = stamp(),
      startAt = Date.now();
    const initial: GuideRuntime = {
      id: guideId,
      createdAt: date,
      updatedAt: date,
      routineId: "pelvic-floor",
      index: 0,
      completed: [],
      remaining: phases[0].seconds,
      endsAt: null,
      running: false,
      startedAt: startAt,
      elapsedMs: 0,
      runStartedAt: null,
      repetitions: 0,
      pelvicConfig: { ...config },
    };
    setBusy(true);
    await run(async () => {
      await persist(startGuide(initial, startAt));
    });
    setBusy(false);
  };
  const save = async () => {
    const current = ref.current;
    if (!current || finishing.current) return;
    finishing.current = true;
    setBusy(true);
    await run(async () => {
      const final = pauseGuide(advancePelvic(current, phases));
      const contractions = phases.reduce(
        (n, phase, i) =>
          n +
          (phase.contractionCompleted && final.completed.includes(i) ? 1 : 0),
        0,
      );
      await queue.current;
      await db.transaction("rw", [db.guides, db.pelvicSessions], async () => {
        const date = stamp();
        await db.pelvicSessions.put({
          id: uid(),
          createdAt: date,
          updatedAt: date,
          duration: Math.round(elapsedActiveMs(final) / 1000),
          contractions,
          relaxationOnly: config.relaxationOnly,
        });
        await db.guides.delete(guideId);
      });
      ref.current = null;
      setProgress(null);
      await load();
      toast("Pelvic floor session saved privately on this device.");
    });
    finishing.current = false;
    setBusy(false);
  };
  const reset = async () => {
    setBusy(true);
    await run(async () => {
      await queue.current;
      await db.guides.delete(guideId);
      ref.current = null;
      setProgress(null);
      setResetOpen(false);
    });
    setBusy(false);
  };
  const skip = async () =>
    act((p) => {
      const wasRunning = p.running;
      const paused = pauseGuide(p);
      const index = Math.min(phases.length, p.index + 1);
      const next = { ...paused, index, remaining: phases[index]?.seconds ?? 0 };
      return wasRunning && index < phases.length ? startGuide(next) : next;
    });
  const change = (key: keyof PelvicConfig, value: number | boolean) =>
    setConfig((c) => ({ ...c, [key]: value }));
  const phase = progress ? phases[progress.index] : undefined,
    finished = !!progress && progress.index >= phases.length,
    remaining = progress ? remainingSeconds(progress, now) : 0,
    elapsed = progress ? elapsedActiveMs(progress, now) / 1000 : 0,
    totalSeconds = phases.reduce((n, p) => n + p.seconds, 0),
    completedContractions = progress
      ? phases.reduce(
          (n, p, i) =>
            n +
            (p.contractionCompleted && progress.completed.includes(i) ? 1 : 0),
          0,
        )
      : 0;
  const scale =
    phase?.name === "Contract"
      ? 1.07
      : phase?.name === "Hold"
        ? 1.07
        : phase?.name === "Breathe"
          ? Math.floor((now - (progress?.runStartedAt ?? now)) / 4000) % 2 === 0
            ? 1.05
            : 0.92
          : 0.92;
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="BREATHE & RELEASE"
        title="A gentler kind of training."
        description="A guided rhythm for breathing, gentle contractions and complete relaxation."
      />
      <Card className="p-5 md:p-6 border-amber-500/25 bg-amber-500/[0.04]">
        <div className="flex items-start gap-3">
          <ShieldCheck className="text-amber-300 shrink-0 mt-1" size={22} />
          <div>
            <h2 className="font-semibold">Start with what is right for you.</h2>
            <p className="text-sm text-muted mt-2 leading-relaxed">
              Pelvic floor strengthening is not appropriate for everyone,
              particularly with pelvic pain or excessive pelvic floor tension.
              Choose relaxation only if strengthening is uncomfortable, and seek
              a pelvic health professional’s assessment for persistent symptoms.
              This timer offers general guidance and cannot assess your muscles.
            </p>
            <p className="text-sm text-muted mt-2 leading-relaxed">
              Use gentle effort, breathe normally and release fully between
              contractions. Do not practice while urinating or bear down.
            </p>
            <div className="flex flex-wrap gap-4 mt-3 text-sm">
              <a
                href="https://www.niddk.nih.gov/health-information/urologic-diseases/kegel-exercises"
                target="_blank"
                rel="noreferrer"
                className="underline text-muted"
              >
                NIDDK exercise guidance
              </a>
              <a
                href="https://www.ruh.nhs.uk/patients/services/physiotherapy/documents/PHY046_Relaxing_the_Pelvic_Floor.pdf"
                target="_blank"
                rel="noreferrer"
                className="underline text-muted"
              >
                NHS relaxation guidance
              </a>
            </div>
          </div>
        </div>
      </Card>
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
        <Card className="p-6 md:p-8 flex flex-col items-center text-center min-h-[480px]">
          <Badge>
            {config.relaxationOnly
              ? "RELAXATION ONLY"
              : "GENTLE GUIDED SESSION"}
          </Badge>
          <div className="relative grid place-items-center w-64 h-64 mt-6 mb-5">
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-primary/10"
            />
            <div
              aria-hidden="true"
              className="absolute inset-7 rounded-full border border-primary/20"
            />
            <div
              aria-hidden="true"
              className="absolute inset-12 rounded-full bg-primary/10 border border-primary/25 transition-transform duration-[3000ms] motion-reduce:transition-none"
              style={{ transform: `scale(${progress?.running ? scale : 1})` }}
            />
            <div className="relative">
              <Wind className="mx-auto text-primary mb-3" size={27} />
              <h2 className="text-3xl font-semibold" aria-live="polite">
                {finished ? "Complete" : (phase?.name ?? "Find your rhythm")}
              </h2>
              <p className="text-2xl tabular-nums mt-2">
                {progress
                  ? clock(remaining)
                  : `${Math.ceil(totalSeconds / 60)} min`}
              </p>
            </div>
          </div>
          <p className="text-muted leading-relaxed max-w-md min-h-14">
            {finished
              ? "Take a moment to notice how you feel. Save this session when you are ready."
              : (phase?.cue ??
                "Settle into a comfortable supported position. Begin with easy breathing and let your shoulders soften.")}
          </p>
          {progress ? (
            <>
              <div className="w-full mt-5">
                <Progress
                  value={
                    finished ? 100 : (progress.index / phases.length) * 100
                  }
                />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                <Button
                  disabled={busy || finished}
                  aria-label={
                    progress.running
                      ? "Pause pelvic floor timer"
                      : "Resume pelvic floor timer"
                  }
                  onClick={() => {
                    enableCues(settings.sound);
                    void act((p) =>
                      p.running ? pauseGuide(p) : startGuide(p),
                    );
                  }}
                >
                  {progress.running ? <Pause size={18} /> : <Play size={18} />}{" "}
                  {progress.running ? "Pause" : "Resume"}
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy || finished}
                  onClick={() => void skip()}
                >
                  <SkipForward size={17} />
                  Skip phase
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => setResetOpen(true)}
                  aria-label="Reset pelvic floor session"
                >
                  <RotateCcw size={18} />
                </Button>
              </div>
              <div className="flex gap-5 justify-center text-sm text-muted mt-4">
                <span>{clock(elapsed)} active</span>
                {!config.relaxationOnly && (
                  <span>
                    {completedContractions} /{" "}
                    {config.contractions + config.quickContractions}{" "}
                    contractions
                  </span>
                )}
              </div>
              <Button
                className="mt-5"
                variant={finished ? "default" : "secondary"}
                disabled={busy || elapsed < 1}
                onClick={() => void save()}
              >
                <Check size={17} />
                {finished ? "Save session" : "End & save completed time"}
              </Button>
            </>
          ) : (
            <Button
              className="mt-6"
              disabled={!hydrated || busy || !validPelvicConfig(config)}
              onClick={() => void start()}
            >
              <Play size={18} />
              Start session
            </Button>
          )}
          <p className="text-xs text-muted mt-5">
            Timers recover their position after a refresh. Background sound and
            vibration depend on your browser and device.
          </p>
        </Card>
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <Heart className="text-primary" size={23} />
            <h2 className="text-xl font-semibold">Your comfortable pace</h2>
          </div>
          <fieldset className="space-y-4" disabled={!!progress || busy}>
            <Field label="Session mode">
              <Select
                value={config.relaxationOnly ? "relax" : "gentle"}
                onChange={(e) => {
                  const value = e.target.value === "relax";
                  change("relaxationOnly", value);
                  void run(() => setSettings({ relaxationOnly: value }));
                }}
              >
                <option value="gentle">Breathing + gentle contractions</option>
                <option value="relax">Relaxation only</option>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Breathing (seconds)">
                <Input
                  type="number"
                  min={30}
                  max={300}
                  step={30}
                  value={config.breathingSeconds}
                  onChange={(e) =>
                    change("breathingSeconds", Number(e.target.value))
                  }
                />
              </Field>
              <Field label="Final rest (seconds)">
                <Input
                  type="number"
                  min={30}
                  max={300}
                  step={30}
                  value={config.finishSeconds}
                  onChange={(e) =>
                    change("finishSeconds", Number(e.target.value))
                  }
                />
              </Field>
            </div>
            {!config.relaxationOnly && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Contractions">
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      step={1}
                      value={config.contractions}
                      onChange={(e) =>
                        change("contractions", Number(e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Hold (3–5 seconds)">
                    <Input
                      type="number"
                      min={3}
                      max={5}
                      step={1}
                      value={config.holdSeconds}
                      onChange={(e) =>
                        change("holdSeconds", Number(e.target.value))
                      }
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Relax (5–10 seconds)">
                    <Input
                      type="number"
                      min={5}
                      max={10}
                      step={1}
                      value={config.relaxSeconds}
                      onChange={(e) =>
                        change("relaxSeconds", Number(e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Quick lifts (optional)">
                    <Input
                      type="number"
                      min={0}
                      max={5}
                      step={1}
                      value={config.quickContractions}
                      onChange={(e) =>
                        change("quickContractions", Number(e.target.value))
                      }
                    />
                  </Field>
                </div>
              </>
            )}
          </fieldset>
          {!!progress && (
            <p className="text-sm text-muted">
              Finish or reset your current session to change its timing.
            </p>
          )}
          {!validPelvicConfig(config) && (
            <p className="text-sm text-red-400" role="alert">
              Use breathing and rest from 30–300 seconds, 1–10 contractions, 3–5
              second holds, 5–10 second relaxation and 0–5 quick lifts.
            </p>
          )}
          <div className="border-t border-border pt-4 space-y-3">
            <label className="flex justify-between items-center gap-3 text-sm">
              Sound cues
              <input
                type="checkbox"
                className="w-5 h-5 accent-[#C4ED65]"
                checked={settings.sound}
                onChange={(e) => {
                  enableCues(e.target.checked);
                  void run(() => setSettings({ sound: e.target.checked }));
                }}
              />
            </label>
            <label className="flex justify-between items-center gap-3 text-sm">
              Vibration when supported
              <input
                type="checkbox"
                className="w-5 h-5 accent-[#C4ED65]"
                checked={settings.vibration}
                onChange={(e) =>
                  void run(() => setSettings({ vibration: e.target.checked }))
                }
              />
            </label>
          </div>
          <p className="text-sm text-muted leading-relaxed">
            The gentle example begins with two minutes of breathing and finishes
            with two minutes of rest. Release earlier or rest longer whenever
            you need to.
          </p>
        </Card>
      </div>
      <section>
        <h2 className="text-xl font-semibold mb-4">
          Your private session history
        </h2>
        {pelvicSessions.length ? (
          <div className="space-y-2">
            {[...pelvicSessions]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 10)
              .map((s) => (
                <Card
                  key={s.id}
                  className="p-4 flex justify-between items-center gap-3"
                >
                  <div>
                    <p className="font-medium">
                      {s.relaxationOnly
                        ? "Breathing & relaxation"
                        : "Gentle pelvic floor session"}
                    </p>
                    <p className="text-sm text-muted mt-1">
                      {format(new Date(s.createdAt), "MMM d, yyyy · h:mm a")}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p>{clock(s.duration)}</p>
                    {!s.relaxationOnly && (
                      <p className="text-muted mt-1">
                        {s.contractions} contractions
                      </p>
                    )}
                  </div>
                </Card>
              ))}
          </div>
        ) : (
          <Empty
            title="A private space for your practice"
            description="Only sessions you save appear here. Your data stays on this device by default."
          />
        )}
      </section>
      <Modal
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset this session?"
        description="Your unfinished timer and its unsaved progress will be removed. Saved history is kept."
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="danger" disabled={busy} onClick={() => void reset()}>
            Reset session
          </Button>
          <Button variant="secondary" onClick={() => setResetOpen(false)}>
            Keep session
          </Button>
        </div>
      </Modal>
    </div>
  );
}
