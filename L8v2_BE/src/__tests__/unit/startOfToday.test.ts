import { startOfToday } from '@/repositories/EventRepository';

describe('startOfToday', () => {
  it('truncates to local midnight', () => {
    const d = startOfToday(new Date(2026, 11, 2, 21, 45, 10, 500));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()])
      .toEqual([2026, 11, 2, 0, 0, 0, 0]);
  });

  it('leaves midnight unchanged (BVA: exactly 00:00)', () => {
    const midnight = new Date(2026, 11, 2, 0, 0, 0, 0);
    expect(startOfToday(midnight).getTime()).toBe(midnight.getTime());
  });

  it('does not mutate its argument', () => {
    const now = new Date(2026, 11, 2, 12, 0);
    startOfToday(now);
    expect(now.getHours()).toBe(12);
  });
});
