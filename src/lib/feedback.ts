import type { UserSettings } from "@/types";
let audioContext: AudioContext | undefined;
export function primeAudio() {
  try {
    audioContext ??= new AudioContext();
    void audioContext.resume();
  } catch {
    /*Audio is optional.*/
  }
}
export function feedback(settings: Pick<UserSettings, "sound" | "vibration">) {
  if (
    settings.vibration &&
    typeof navigator !== "undefined" &&
    "vibrate" in navigator
  )
    try {
      navigator.vibrate([300, 150, 300, 150, 500]);
    } catch {
      /* Vibration is optional and may be blocked by the browser. */
    }
  if (settings.sound) {
    try {
      primeAudio();
      if (!audioContext) return;
      const oscillator = audioContext.createOscillator(),
        gain = audioContext.createGain();
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.frequency.value = 660;
      gain.gain.setValueAtTime(0.12, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.5,
      );
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch {
      /*Browsers may block audio without a user gesture.*/
    }
  }
}
