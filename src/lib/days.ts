import { PROGRAMMED } from '@/data/programmed';
import { addDays, fromDateKey } from '@/engine/date';
import { resolveDay } from '@/engine/rotation';
import type { DayType, Rotation } from '@/engine/types';

export type StripDay = {
  date: string;
  /** "TUE" */
  weekday: string;
  /** 8 */
  dayOfMonth: number;
  /** Day type actually trained that day (a programmed workout or a flex wins). */
  type: DayType;
  /** "Today", or the day's type ("Full Body", "Rest"). */
  label: string;
  isToday: boolean;
};

const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const LONG: Record<DayType, string> = { upper: 'Upper Body', lower: 'Lower Body', full: 'Full Body', mobility: 'Mobility', rest: 'Rest' };

/** The days shown in the workout screen's strip: yesterday through a week ahead. */
export function daysAround(today: string, rotation: Rotation, flexOverrides: Record<string, DayType>, before = 1, after = 7): StripDay[] {
  return Array.from({ length: before + after + 1 }, (_, i) => {
    const date = addDays(today, i - before);
    const r = resolveDay(rotation, flexOverrides, date);
    const prog = !r.flexed ? PROGRAMMED[date] : undefined;
    const type = prog ? prog.dayType : r.day;
    const d = fromDateKey(date);
    return {
      date,
      weekday: WD[d.getDay()],
      dayOfMonth: d.getDate(),
      type,
      label: date === today ? 'Today' : LONG[type],
      isToday: date === today,
    };
  });
}
