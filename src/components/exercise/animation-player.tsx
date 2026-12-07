"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Maximize2, Pause, Play, VideoOff } from "lucide-react";
import { useApp } from "@/stores/app";
import type { Exercise } from "@/types";
import {
  playableAnimation,
  resolveAnimation,
  safeMediaUrl,
} from "@/lib/animations/providers";
import { Button, Badge } from "@/components/ui";
import { downloadAnimation } from "@/lib/storage/animation-cache";
import personalGifs from "@/lib/animations/personal-gifs.json";
export function AnimationPlayer({
  exercise,
  compact = false,
}: {
  exercise: Exercise;
  compact?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null),
    container = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true),
    [speed, setSpeed] = useState(1),
    [failed, setFailed] = useState(false),
    [busy, setBusy] = useState(false);
  const app = useApp();
  const animation = resolveAnimation(exercise.id, app.animations);
  const personal = Object.hasOwn(personalGifs, exercise.id);
  const available = (personal || playableAnimation(animation)) && !failed;
  const videoSrc = personal ? `/animations/personal/${exercise.id}.mp4` : safeMediaUrl(animation?.mp4);
  const posterSrc = personal ? `/posters/personal/${exercise.id}.jpg` : safeMediaUrl(animation?.poster);
  useEffect(() => {
    setFailed(false);
    setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [exercise.id]);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.playbackRate = speed;
    if (playing) video.play().catch(() => setPlaying(false));
    else video.pause();
  }, [playing, speed, exercise.id, available]);
  return (
    <div
      ref={container}
      className={`animation-player relative overflow-hidden rounded-2xl border border-border bg-[#191b18] ${compact ? "aspect-[16/10]" : "aspect-video"}`}
    >
      {available ? (
        <video
          key={exercise.id}
          ref={ref}
          poster={posterSrc}
          loop
          muted
          playsInline
          preload={compact ? "metadata" : "auto"}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
          aria-label={`${exercise.name} demonstration`}
        >
          {!personal && safeMediaUrl(animation?.webm) && (
            <source src={safeMediaUrl(animation?.webm)} type="video/webm" />
          )}
          {videoSrc && (
            <source src={videoSrc} type="video/mp4" />
          )}
        </video>
      ) : (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center"
          data-testid="animation-fallback"
        >
          <img
            src={
              safeMediaUrl(animation?.poster) ??
              "/posters/exercise-placeholder.svg"
            }
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
            loading="lazy"
            width="960"
            height="540"
          />
          <div className="rounded-full border border-primary/20 bg-primary/5 p-4 text-primary/70">
            <VideoOff size={compact ? 22 : 32} />
          </div>
          <p className="text-sm font-medium text-[#d1d6c9]">
            {failed ? "Video unavailable" : "Demonstration not yet licensed"}
          </p>
          {!compact && (
            <p className="max-w-sm text-xs leading-relaxed text-[#9ca493]">
              Follow the written coaching below. A licensed anatomical video can
              be added to this exercise.
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-1">
            {exercise.primaryMuscles.slice(0, 3).map((m) => (
              <Badge key={m}>{m}</Badge>
            ))}
          </div>
        </div>
      )}
      {available && !compact && (
        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-xl bg-black/75 p-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label={playing ? "Pause demonstration" : "Play demonstration"}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </Button>
          {[0.5, 1, 1.5].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={speed === s ? "default" : "ghost"}
              onClick={() => setSpeed(s)}
              aria-label={`Playback speed ${s}×`}
            >
              {s}×
            </Button>
          ))}
          <span className="flex-1" />
          {!personal && animation?.offlineAllowed && (
            <Button
              variant="ghost"
              size="icon"
              disabled={busy}
              aria-label="Download animation for offline use"
              onClick={() => {
                setBusy(true);
                void app
                  .run(async () => {
                    await downloadAnimation(animation);
                    app.toast("Animation saved for offline use.");
                  })
                  .finally(() => setBusy(false));
              }}
            >
              <Download size={18} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Full-screen demonstration"
            onClick={() =>
              void container.current
                ?.requestFullscreen?.()
                .catch(() =>
                  app.toast("Full screen is unavailable in this browser."),
                )
            }
          >
            <Maximize2 size={18} />
          </Button>
        </div>
      )}
      {available && personal && !compact && <p className="absolute top-2 left-3 rounded bg-black/75 p-1 text-xs text-white">Personal reference · rights unverified</p>}
      {available && !personal && animation?.attribution && !compact && (
        <p className="absolute top-2 left-3 text-xs text-white/70">
          {animation.attribution}
        </p>
      )}
    </div>
  );
}
