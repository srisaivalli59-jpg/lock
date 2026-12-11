import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRoundStopwatchMMSS, stepRoundStopwatchMs } from './timer';

test('formatRoundStopwatchMMSS formats zero, seconds, and minutes cleanly', () => {
  assert.equal(formatRoundStopwatchMMSS(0), '00:00');
  assert.equal(formatRoundStopwatchMMSS(950), '00:00');
  assert.equal(formatRoundStopwatchMMSS(1000), '00:01');
  assert.equal(formatRoundStopwatchMMSS(59900), '00:59');
  assert.equal(formatRoundStopwatchMMSS(60000), '01:00');
  assert.equal(formatRoundStopwatchMMSS(125400), '02:05');
  assert.equal(formatRoundStopwatchMMSS(-400), '00:00');
});

test('stepRoundStopwatchMs freezes while paused and clamps background jumps', () => {
  assert.equal(stepRoundStopwatchMs(4200, 1000, false), 4200);
  assert.equal(stepRoundStopwatchMs(4200, 250, true), 4450);
  assert.equal(stepRoundStopwatchMs(4200, 99999, true), 5700);
});
