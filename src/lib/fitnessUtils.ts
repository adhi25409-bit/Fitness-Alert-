export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateISO(d);
}

export function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWater(ml: number, unit: 'ml' | 'oz'): string {
  if (unit === 'oz') {
    return `${Math.round(ml / 29.5735)} oz`;
  }
  return `${Math.round(ml).toLocaleString()} ml`;
}

export function formatWeight(kg: number, unit: 'kg' | 'lbs'): string {
  if (unit === 'lbs') {
    return `${(kg * 2.20462).toFixed(1)} lbs`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export interface HydrationAssessment {
  level: 'hydrated' | 'behind' | 'dehydrated' | 'goal_met';
  label: string;
  detail: string;
  expectedMlByNow: number;
  deficitMl: number;
  percent: number;
}

export function assessHydration(
  intakeMl: number,
  goalMl: number,
  wakeTime: string,
  sleepTime: string,
  now: Date = new Date()
): HydrationAssessment {
  const percent = goalMl > 0 ? Math.min(100, Math.round((intakeMl / goalMl) * 100)) : 0;

  if (intakeMl >= goalMl) {
    return {
      level: 'goal_met',
      label: 'Hydration goal met',
      detail: 'Daily fluid target reached. Keep sipping steadily through the evening.',
      expectedMlByNow: goalMl,
      deficitMl: 0,
      percent: 100,
    };
  }

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const wakeMin = parseTimeToMinutes(wakeTime);
  const sleepMin = parseTimeToMinutes(sleepTime);
  const windowTotal = Math.max(60, sleepMin > wakeMin ? sleepMin - wakeMin : 14 * 60);
  const elapsed = Math.max(0, Math.min(windowTotal, nowMin - wakeMin));
  const paceRatio = Math.max(0.15, elapsed / windowTotal);
  const expectedMlByNow = Math.round((goalMl * paceRatio) / 50) * 50;
  const deficitMl = Math.max(0, expectedMlByNow - intakeMl);

  if (deficitMl >= 400) {
    return {
      level: 'dehydrated',
      label: 'Hydration alert',
      detail: `You are ${deficitMl.toLocaleString()} ml behind your expected pace for this hour. Drink a glass now.`,
      expectedMlByNow,
      deficitMl,
      percent,
    };
  }

  if (deficitMl >= 150) {
    return {
      level: 'behind',
      label: 'Drink soon',
      detail: `Slightly behind pace by ${deficitMl.toLocaleString()} ml. Have 250 ml soon to stay hydrated.`,
      expectedMlByNow,
      deficitMl,
      percent,
    };
  }

  return {
    level: 'hydrated',
    label: 'Well hydrated',
    detail: 'Intake is right on pace for the day. Keep up your routine.',
    expectedMlByNow,
    deficitMl: 0,
    percent,
  };
}

export interface WorkoutAlertCountdown {
  status: 'scheduled_today' | 'due_now' | 'completed_today' | 'rest_day' | 'disabled';
  headline: string;
  subline: string;
  minutesDelta: number;
}

export function getWorkoutCountdown(
  enabled: boolean,
  timeHHMM: string,
  days: number[],
  completedToday: boolean,
  now: Date = new Date()
): WorkoutAlertCountdown {
  if (!enabled) {
    return {
      status: 'disabled',
      headline: 'Reminders paused',
      subline: 'Turn on workout alerts in Reminders',
      minutesDelta: 0,
    };
  }
  if (completedToday) {
    return {
      status: 'completed_today',
      headline: 'Completed today',
      subline: `Next alert scheduled at ${timeHHMM}`,
      minutesDelta: 0,
    };
  }

  const todayDay = now.getDay();
  if (!days.includes(todayDay)) {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const nextDay = days
      .map((d) => ({ d, diff: (d - todayDay + 7) % 7 || 7 }))
      .sort((a, b) => a.diff - b.diff)[0];
    return {
      status: 'rest_day',
      headline: 'Recovery day',
      subline: nextDay ? `Next workout ${dayNames[nextDay.d]} at ${timeHHMM}` : 'No scheduled days set',
      minutesDelta: 0,
    };
  }

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const targetMin = parseTimeToMinutes(timeHHMM);
  const diff = targetMin - nowMin;

  if (diff <= 0 && diff >= -180) {
    return {
      status: 'due_now',
      headline: 'Time to workout',
      subline: `Scheduled for ${timeHHMM} · ready when you are`,
      minutesDelta: diff,
    };
  }

  if (diff < -180) {
    return {
      status: 'due_now',
      headline: 'Workout overdue',
      subline: `Missed ${timeHHMM} window · a short session still counts`,
      minutesDelta: diff,
    };
  }

  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return {
    status: 'scheduled_today',
    headline: hrs > 0 ? `In ${hrs}h ${mins}m` : `In ${mins}m`,
    subline: `Scheduled today at ${timeHHMM}`,
    minutesDelta: diff,
  };
}

export function playAlertChime(kind: 'workout' | 'hydration' | 'goal'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      kind === 'hydration'
        ? [587.33, 783.99]
        : kind === 'goal'
        ? [523.25, 659.25, 783.99]
        : [440, 554.37, 659.25];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.38);
    });
  } catch {
    // Ignore audio context autoplay errors silently
  }
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}
