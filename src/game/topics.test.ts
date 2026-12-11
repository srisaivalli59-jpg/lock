import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_TOPICS, getCustomItemInitials, validateCustomTopic } from './topics';

test('all 8 starter topics contain 4 unique items with non-empty icon keys', () => {
  assert.equal(STARTER_TOPICS.length, 8);
  for (const topic of STARTER_TOPICS) {
    assert.equal(topic.items.length, 4, `${topic.title} should have 4 items`);
    const ids = new Set(topic.items.map((item) => item.id));
    const keys = new Set(topic.items.map((item) => item.iconKey));
    assert.equal(ids.size, 4, `${topic.title} item ids should be unique`);
    assert.equal(keys.size, 4, `${topic.title} icon keys should be unique`);
  }
});

test('getCustomItemInitials extracts 1-2 bold initials cleanly for splash badges', () => {
  assert.equal(getCustomItemInitials('Chai'), 'CH');
  assert.equal(getCustomItemInitials('Bun Maska'), 'BM');
  assert.equal(getCustomItemInitials('Filter Coffee'), 'FC');
  assert.equal(getCustomItemInitials('Film Reel'), 'FR');
  assert.equal(getCustomItemInitials('X'), 'X');
  assert.equal(getCustomItemInitials('   '), '★');
  assert.equal(getCustomItemInitials(undefined), '★');
});

test('validateCustomTopic creates custom topic with custom-star icon keys', () => {
  const res = validateCustomTopic('Chai Time', ['Chai', 'Biscuit', 'Bun Maska', 'Cutting']);
  assert.equal(res.ok, true);
  assert.ok(res.topic);
  assert.equal(res.topic.isCustom, true);
  assert.equal(res.topic.items.length, 4);
  assert.equal(res.topic.items[0].iconKey, 'custom-star');
});
