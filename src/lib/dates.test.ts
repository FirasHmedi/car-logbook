import { addDays, addMonthsToDay, daysBetween, isValidDay } from './dates';

describe('dates', () => {
  it('counts days across months and leap years', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetween('2025-02-28', '2025-03-01')).toBe(1);
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
  });

  it('rejects impossible dates', () => {
    expect(isValidDay('2025-02-29')).toBe(false);
    expect(isValidDay('2025-13-01')).toBe(false);
    expect(isValidDay('2024-02-29')).toBe(true);
  });

  it('adds months and clamps to the end of the month', () => {
    expect(addMonthsToDay('2026-03-15', 12)).toBe('2027-03-15');
    expect(addMonthsToDay('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonthsToDay('2027-12-31', 2)).toBe('2028-02-29');
    expect(addMonthsToDay('2026-11-10', 3)).toBe('2027-02-10');
    expect(addMonthsToDay('2026-01-10', -1)).toBe('2025-12-10');
  });
});
