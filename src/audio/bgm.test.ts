import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bgmEngine,
  getBgmMoodConfig,
  getDuckProfile,
  midiToHz,
  resolveBgmMood,
} from './bgm';

test('BGM mood configs map Title (~85 BPM), Classic (~100 BPM), and Rush (~122 BPM) cleanly', () => {
  const title = getBgmMoodConfig('title');
  const classic = getBgmMoodConfig('classic');
  const rush = getBgmMoodConfig('rush');

  assert.equal(title.bpm, 85);
  assert.equal(classic.bpm, 100);
  assert.equal(rush.bpm, 122);

  // Energy & brightness increase smoothly from Title -> Classic -> Rush
  assert.ok(title.filterHz < classic.filterHz && classic.filterHz < rush.filterHz);
  // Gentle background volume stays well beneath SFX levels
  assert.ok(title.baseVolume <= 0.15 && classic.baseVolume <= 0.15 && rush.baseVolume <= 0.15);
});

test('resolveBgmMood adapts accurately across Title, Online Lobby, Classic, and Rush screens', () => {
  assert.equal(resolveBgmMood({ screen: 'title', passingMode: 'rush' }), 'title');
  assert.equal(resolveBgmMood({ screen: 'online_lobby', passingMode: 'rush' }), 'title');
  assert.equal(resolveBgmMood({ screen: 'online_playing', passingMode: 'rush', phase: 'lobby' }), 'title');
  assert.equal(resolveBgmMood({ screen: 'local_playing', passingMode: 'classic', phase: 'playing' }), 'classic');
  assert.equal(resolveBgmMood({ screen: 'local_playing', passingMode: 'rush', phase: 'playing' }), 'rush');
  assert.equal(resolveBgmMood({ screen: 'online_playing', passingMode: 'rush', phase: 'slap_open' }), 'rush');
});

test('duck profiles dip strongly for LOCK!/Win and softly for Bluffs, and MIDI pitch math is exact', () => {
  const soft = getDuckProfile('soft');
  const strong = getDuckProfile('strong');

  assert.ok(strong.targetGain < soft.targetGain);
  assert.ok(strong.holdSec > soft.holdSec);
  assert.ok(Math.abs(midiToHz(69) - 440) < 0.001);
  assert.ok(Math.abs(midiToHz(60) - 261.6256) < 0.01);
});

test('bgmEngine methods are safe in headless/non-browser environments and clean up on dispose', () => {
  bgmEngine.setMood('rush');
  assert.equal(bgmEngine.getMood(), 'rush');
  bgmEngine.setPaused(true);
  bgmEngine.setMasterMuted(true);
  bgmEngine.duck('strong');
  assert.equal(bgmEngine.isPlaying(), false);
  bgmEngine.dispose();
  assert.equal(bgmEngine.isPlaying(), false);
});
