import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowIntroOnLoad } from './introStorage';

test('shouldShowIntroOnLoad plays on every fresh entry/reload and only bypasses for ?autostart=1', () => {
  // Every normal load / refresh should trigger the intro
  assert.equal(shouldShowIntroOnLoad(''), true);
  assert.equal(shouldShowIntroOnLoad('?room=1234'), true);
  assert.equal(shouldShowIntroOnLoad(''), true);

  // Explicit ?autostart=1 bypasses intro immediately
  assert.equal(shouldShowIntroOnLoad('?autostart=1'), false);
  assert.equal(shouldShowIntroOnLoad('?mode=bots&autostart=1'), false);
});
