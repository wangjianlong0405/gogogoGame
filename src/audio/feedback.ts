/** 轻量音效与振动（无外部音频文件，便于 PWA 离线） */

import { isHapticsEnabled, isSoundEnabled } from "../settings/preferences";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  return audioCtx;
}

export async function ensureAudioUnlocked(): Promise<void> {
  const c = getAudioContext();
  if (c?.state === "suspended") await c.resume();
}

function tone(
  freq: number,
  durationSec: number,
  gain = 0.07,
  type: OscillatorType = "sine"
): void {
  if (!isSoundEnabled()) return;
  const c = getAudioContext();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = c.currentTime;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + durationSec);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + durationSec + 0.02);
}

/** 成功落子后的反馈：提子越多额外「叮」越多 */
export function feedbackAfterMove(captures: number): void {
  if (isSoundEnabled()) {
    void ensureAudioUnlocked();
    tone(480, 0.045, 0.065);
    if (captures > 0) {
      const n = Math.min(captures, 6);
      for (let i = 0; i < n; i++) {
        window.setTimeout(() => {
          tone(360 + i * 35, 0.06, 0.055, "triangle");
        }, 55 + i * 42);
      }
    }
  }

  if (
    isHapticsEnabled() &&
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  ) {
    if (captures > 0) {
      const pat: number[] = [12];
      for (let i = 0; i < Math.min(captures, 4); i++) pat.push(18, 22);
      navigator.vibrate(pat);
    } else {
      navigator.vibrate(10);
    }
  }
}

/** 过关短促上升音（可选） */
export function feedbackPracticeClear(): void {
  if (isSoundEnabled()) {
    void ensureAudioUnlocked();
    [523, 659, 784].forEach((hz, i) => {
      window.setTimeout(() => tone(hz, 0.1, 0.06), i * 85);
    });
  }
  if (
    isHapticsEnabled() &&
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  ) {
    navigator.vibrate([20, 40, 25, 45, 30]);
  }
}
