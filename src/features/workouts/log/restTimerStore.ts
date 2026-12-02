/** Rest timer state persisted in localStorage so it survives reloads / the app being closed. */
const KEY = 'gym-tracker.restTimer';

export interface RestTimerState {
  endsAt: number;
  totalSec: number;
}

export function loadRestTimer(): RestTimerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<RestTimerState>;
    return typeof v.endsAt === 'number' && typeof v.totalSec === 'number' ? { endsAt: v.endsAt, totalSec: v.totalSec } : null;
  } catch {
    return null;
  }
}

export function saveRestTimer(s: RestTimerState | null): void {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable — timer just won't persist */
  }
}

let audio: AudioContext | null = null;

/** Must be called from a user gesture (e.g. ticking a set) so iOS lets us play sound later. */
export function primeAudio(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    audio = null;
  }
}

/** Three short beeps + vibration (where supported). */
export function alertRestOver(): void {
  try {
    navigator.vibrate?.([200, 100, 200, 100, 200]);
  } catch {
    /* ignore */
  }
  if (!audio) return;
  const t0 = audio.currentTime;
  for (let i = 0; i < 3; i++) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t0 + i * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.3, t0 + i * 0.25 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.25 + 0.18);
    osc.connect(gain).connect(audio.destination);
    osc.start(t0 + i * 0.25);
    osc.stop(t0 + i * 0.25 + 0.2);
  }
}
