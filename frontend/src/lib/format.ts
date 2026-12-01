export function formatBreakEvenMonths(years: number | null | undefined): string {
  if (years === null || years === undefined || !Number.isFinite(years)) {
    return 'Not available';
  }
  const months = Math.round(years * 12);
  return `${months} Month${months === 1 ? '' : 's'}`;
}

export function formatUsdCompact(value: number): string {
  if (!Number.isFinite(value)) {
    return 'Not available';
  }

  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  const compact = (amount: number): string =>
    amount.toFixed(1).replace(/\.0$/, '');

  if (absolute >= 1_000_000) {
    return `${sign}$${compact(absolute / 1_000_000)}M`;
  }
  if (absolute >= 1_000) {
    return `${sign}$${compact(absolute / 1_000)}K`;
  }
  return `${sign}$${compact(absolute)}`;
}
