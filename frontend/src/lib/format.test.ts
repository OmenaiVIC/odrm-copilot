import { describe, expect, it } from 'vitest';
import { formatBreakEvenMonths } from './format';

describe('formatBreakEvenMonths', () => {
  it('converts fractional years to rounded months', () => {
    expect(formatBreakEvenMonths(1.5)).toBe('18 Months');
    expect(formatBreakEvenMonths(2.63)).toBe('32 Months');
    expect(formatBreakEvenMonths(1.04)).toBe('12 Months');
    expect(formatBreakEvenMonths(2.0)).toBe('24 Months');
  });

  it('returns a plain fallback when payback is unavailable', () => {
    expect(formatBreakEvenMonths(null)).toBe('Not available');
    expect(formatBreakEvenMonths(Number.NaN)).toBe('Not available');
    expect(formatBreakEvenMonths(Number.POSITIVE_INFINITY)).toBe('Not available');
  });
});
