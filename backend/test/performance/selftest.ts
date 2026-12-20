/**
 * Harness self-test for the performance statistics (TASK-023 acceptance:
 * harness unit checks). Run with:
 *   yarn --cwd backend node ./node_modules/ts-node/dist/bin.js test/performance/selftest.ts
 */
import assert from 'node:assert/strict';
import { median, p95, roundMs, summarize } from './stats';

// Median: odd count is the middle value; even count averages the two middles.
assert.equal(median([500, 100, 300]), 300);
assert.equal(median([400, 100, 300, 200]), 250);

// p95: nearest-rank; for 5 reps the 5th smallest (maximum) is used.
assert.equal(p95([100, 500, 300, 200, 400]), 500);
assert.equal(
  p95([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 100]),
  19,
);
assert.equal(p95([10, 20, 30]), 30);

// Summaries keep raw values sorted and round computed values to 0.01 ms.
assert.deepEqual(summarize([300, 100, 200]), {
  reps: 3,
  rawMs: [100, 200, 300],
  medianMs: 200,
  p95Ms: 300,
  minMs: 100,
  maxMs: 300,
});
assert.equal(roundMs(12.3456), 12.35);

assert.throws(() => median([]), /at least one measurement/);
assert.throws(() => p95([]), /at least one measurement/);

console.log('performance harness self-test passed');
