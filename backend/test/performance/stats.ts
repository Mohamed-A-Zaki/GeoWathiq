/** Statistics helpers for the performance evidence harness (TASK-023). */

export const PAGE_LOAD_THRESHOLD_MS = 3_000;
export const SEARCH_FILTER_THRESHOLD_MS = 2_000;

/**
 * Sorts a copy of the raw measurements in ascending order.
 */
export function sortedCopy(values: readonly number[]): number[] {
  return [...values].sort((left, right) => left - right);
}

/**
 * Median using the standard middle value: for an even count, the average of
 * the two middle measurements.
 */
export function median(values: readonly number[]): number {
  if (values.length === 0) {
    throw new Error('median requires at least one measurement');
  }

  const sorted = sortedCopy(values);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }

  return (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * 95th percentile using the nearest-rank method: the ceil(0.95 * n)-th
 * smallest measurement (1-indexed). For n = 5 this is the maximum.
 */
export function p95(values: readonly number[]): number {
  if (values.length === 0) {
    throw new Error('p95 requires at least one measurement');
  }

  const sorted = sortedCopy(values);
  const rank = Math.max(1, Math.ceil(0.95 * sorted.length));
  return sorted[rank - 1];
}

export function roundMs(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface SummaryStats {
  reps: number;
  rawMs: number[];
  medianMs: number;
  p95Ms: number;
  minMs: number;
  maxMs: number;
}

export function summarize(rawMs: readonly number[]): SummaryStats {
  if (rawMs.length === 0) {
    throw new Error('summarize requires at least one measurement');
  }

  const sorted = sortedCopy(rawMs);
  return {
    reps: rawMs.length,
    rawMs: sorted,
    medianMs: roundMs(median(rawMs)),
    p95Ms: roundMs(p95(rawMs)),
    minMs: roundMs(sorted[0]),
    maxMs: roundMs(sorted[sorted.length - 1]),
  };
}
