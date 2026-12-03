import { describe, expect, it } from 'vitest';
import {
  BASE_CAPEX_USD,
  BASE_CAPACITY_KMOL_PER_H,
  MOLAR_VOLUME_NM3_PER_KMOL,
  estimateCapexUsd,
  estimateFeedRate,
  optionalNumber,
} from './parametric';

describe('parametric cost estimating relationships', () => {
  it('converts normal volume and methane fraction to kmol/h', () => {
    expect(estimateFeedRate(1000, 0.5)).toBeCloseTo(500 / MOLAR_VOLUME_NM3_PER_KMOL, 10);
  });

  it('scales feed rate linearly with concentration', () => {
    expect(estimateFeedRate(1000, 0.8)).toBeCloseTo(estimateFeedRate(1000, 0.4) * 2, 10);
  });

  it('returns base capex at the reference capacity', () => {
    expect(estimateCapexUsd(BASE_CAPACITY_KMOL_PER_H)).toBeCloseTo(BASE_CAPEX_USD, 6);
  });

  it('applies the six-tenths rule and location factor', () => {
    expect(estimateCapexUsd(100, 1.2)).toBeCloseTo(
      BASE_CAPEX_USD * 2 ** 0.6 * 1.2,
      6,
    );
  });

  it('parses optional numeric strings', () => {
    expect(optionalNumber('')).toBeNull();
    expect(optionalNumber(undefined)).toBeNull();
    expect(optionalNumber('2.5')).toBe(2.5);
    expect(optionalNumber('not-a-number')).toBeNull();
  });
});
