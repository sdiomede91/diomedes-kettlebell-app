/**
 * Workout styles: the shape of a day's session. The daily workout moves
 * through the styles you have switched on, one per day, so two days in a row
 * are never built the same way (with two or more styles on).
 */
export type WorkoutStyle = 'classic' | 'emom' | 'amrap' | 'heavy' | 'intervals';

export type StyleInfo = { id: WorkoutStyle; name: string; line: string };

/** In rotation order. */
export const STYLES: StyleInfo[] = [
  { id: 'classic', name: 'Classic', line: 'Strength, a short EMOM, then a finisher' },
  { id: 'emom', name: 'Long EMOM', line: 'One long every-minute block, 20–30 min' },
  { id: 'amrap', name: 'Strength & AMRAP', line: 'Strength, a 12-min AMRAP, then a finisher' },
  { id: 'heavy', name: 'Heavy Day', line: 'Two heavy strength sections, low reps' },
  { id: 'intervals', name: 'Intervals', line: 'Rounds of 40s on, 20s off' },
];

export const ALL_STYLES: WorkoutStyle[] = STYLES.map((s) => s.id);

export const STYLE_NAME: Record<WorkoutStyle, string> = Object.fromEntries(STYLES.map((s) => [s.id, s.name])) as Record<WorkoutStyle, string>;

export function isStyle(v: unknown): v is WorkoutStyle {
  return typeof v === 'string' && (ALL_STYLES as string[]).includes(v);
}

/** Your switched-on styles, in rotation order. None (or missing) means all of them. */
export function enabledStyles(chosen?: WorkoutStyle[]): WorkoutStyle[] {
  const on = ALL_STYLES.filter((s) => chosen?.includes(s));
  return on.length ? on : ALL_STYLES;
}

/** Whole days since 1970-01-01 for a YYYY-MM-DD key (no time zone or DST drift). */
function dayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** The style for a date: the next one in your list each day. */
export function styleForDate(dateKey: string, chosen?: WorkoutStyle[]): WorkoutStyle {
  const list = enabledStyles(chosen);
  return list[dayNumber(dateKey) % list.length];
}
