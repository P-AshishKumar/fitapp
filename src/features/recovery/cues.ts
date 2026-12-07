"use client";
let audioContext: AudioContext | null = null;
export function enableCues(sound: boolean) {
  if (!sound) return;
  try {
    audioContext ??= new AudioContext();
    void audioContext.resume();
  } catch {
    /* Sound is optional on browsers without Web Audio. */
  }
}
export function playCue(sound: boolean, vibration: boolean) {
  if (vibration && typeof navigator !== "undefined" && "vibrate" in navigator)
    navigator.vibrate(100);
  if (!sound || !audioContext) return;
  try {
    const context = audioContext,
      oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 660;
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.22);
  } catch {
    /* Device sound settings may prevent optional cues. */
  }
}
