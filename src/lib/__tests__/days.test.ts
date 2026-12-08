import { DEFAULT_ROTATION } from '@/engine/rotation';
import { daysAround } from '@/lib/days';

describe('daysAround', () => {
  const days = daysAround('2026-12-08', DEFAULT_ROTATION, {});

  it('runs from yesterday to a week ahead', () => {
    expect(days).toHaveLength(9);
    expect(days[0].date).toBe('2026-12-07');
    expect(days[1]).toMatchObject({ date: '2026-12-08', weekday: 'TUE', dayOfMonth: 8, label: 'Today', isToday: true });
    expect(days[8].date).toBe('2026-12-15');
  });

  it('shows the programmed workout on its day', () => {
    expect(days[2]).toMatchObject({ date: '2026-12-09', weekday: 'WED', type: 'full', label: 'Full Body' });
  });

  it('follows a flex instead of the programmed day', () => {
    const flexed = daysAround('2026-12-08', DEFAULT_ROTATION, { '2026-12-09': 'rest' });
    expect(flexed[2]).toMatchObject({ type: 'rest', label: 'Rest' });
  });
});
