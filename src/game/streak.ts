// Daily cooking streak, kept separate from SavedProgress so old saves keep working.
const KEY = 'capy-kitchen-streak-v1';

export interface StreakState {
  lastDay: string; // local YYYY-MM-DD of the last finished recipe
  streak: number;
}

function dayKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function loadStreak(): StreakState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { lastDay: '', streak: 0 };
    const s = JSON.parse(raw) as StreakState;
    // A streak survives only if the last cook was today or yesterday.
    if (s.lastDay === dayKey(0) || s.lastDay === dayKey(-1)) return s;
    return { lastDay: s.lastDay, streak: 0 };
  } catch {
    return { lastDay: '', streak: 0 };
  }
}

export function cookedToday(s: StreakState): boolean {
  return s.lastDay === dayKey(0);
}

export function recordCook(): StreakState {
  const prev = loadStreak();
  const today = dayKey(0);
  const next: StreakState =
    prev.lastDay === today
      ? prev
      : { lastDay: today, streak: prev.lastDay === dayKey(-1) ? prev.streak + 1 : 1 };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode) */
  }
  return next;
}
