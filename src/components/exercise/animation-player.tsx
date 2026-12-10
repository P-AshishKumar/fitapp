"use client";
import { useEffect, useRef, useState } from "react";
import { VideoOff } from "lucide-react";
import { useApp } from "@/stores/app";
import type { Exercise } from "@/types";
import {
  playableAnimation,
  resolveAnimation,
  safeMediaUrl,
} from "@/lib/animations/providers";
import { Badge } from "@/components/ui";
import personalGifs from "@/lib/animations/personal-gifs.json";
export function AnimationPlayer({
  exercise,
  compact = false,
}: {
  exercise: Exercise;
  compact?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true),
    [failed, setFailed] = useState(false);
  const app = useApp();
  const animation = resolveAnimation(exercise.id, app.animations);
  const personal = Object.hasOwn(personalGifs, exercise.id);
  const available = (personal || playableAnimation(animation)) && !failed;
  const generatedWarmups = [
    "walking", "arm-circles", "wall-slides", "scapular-push-up",
    "band-pull-apart", "scapular-pull-up", "wrist-rotation",
    "ankle-mobility", "external-rotation", "hip-hinge", "bodyweight-squat", "bird-dog", "adductor-rockback", "thoracic-rotation", "leg-swing", "hip-90",
  ];
  const generatedPoster = exercise.id === "rowing"
    ? "/posters/rowing-generated.png"
    : generatedWarmups.includes(exercise.id)
      ? `/posters/warmups/${exercise.id}.png`
      : undefined;
  const videoSrc = personal ? `/animations/personal/${exercise.id}.mp4` : safeMediaUrl(animation?.mp4);
  const posterSrc = personal ? `/posters/personal/${exercise.id}.jpg` : safeMediaUrl(animation?.poster);
  useEffect(() => {
    setFailed(false);
    setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [exercise.id]);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing) video.play().catch(() => setPlaying(false));
    else video.pause();
  }, [playing, exercise.id, available]);
  return (
    <div>
    <div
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
      ) : generatedPoster ? (
        <img
          src={generatedPoster}
          alt={`Illustration of ${exercise.name}`}
          className="h-full w-full object-contain"
          width="1672"
          height="941"
        />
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
    </div>
      {available && personal && !compact && <p className="mt-2 text-xs text-muted">Personal reference · rights unverified</p>}
      {!available && generatedPoster && <p className="mt-2 text-xs text-muted">AI-generated illustration · follow the written instructions for movement.</p>}
      {available && !personal && animation?.attribution && !compact && (
        <p className="mt-2 text-xs text-muted">
          {animation.attribution}
        </p>
      )}
    </div>
  );
}
