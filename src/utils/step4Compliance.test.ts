import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { WebSocket } from 'ws';
import { RoomManager } from '../../server/roomManager';
import { STARTER_TOPICS, validateCustomTopic } from '../game/topics';
import type { WsServerMessage } from '../game/types';
import {
  OFFLINE_PLAYABILITY_NOTICE,
  ONLINE_PREVIEW_LABEL,
  getOnlineBackendStatus,
} from './onlineBackend';
import {
  DEFAULT_SAFE_NICKNAME,
  MAX_NICKNAME_LENGTH,
  isCuratedStarterTopic,
  resolveOnlineSafeTopic,
  sanitizePlayerNickname,
} from './ugcSafety';

test('sanitizePlayerNickname enforces 14-char alphanumeric+space limit and profanity fallback to Backbencher', () => {
  assert.equal(sanitizePlayerNickname('Aarav 99').nickname, 'Aarav 99');
  assert.equal(sanitizePlayerNickname('Aarav 99').wasFlagged, false);

  const stripped = sanitizePlayerNickname('Priya!@#   Rocks   ExtraLongName');
  assert.equal(stripped.nickname.length <= MAX_NICKNAME_LENGTH, true);
  assert.equal(stripped.nickname, 'Priya Rocks Ex');
  assert.equal(/^[a-zA-Z0-9 ]+$/.test(stripped.nickname), true);

  const empty = sanitizePlayerNickname('   !!!   ');
  assert.equal(empty.nickname, DEFAULT_SAFE_NICKNAME);

  const flaggedEnglish = sanitizePlayerNickname('shithead');
  assert.equal(flaggedEnglish.nickname, 'Backbencher');
  assert.equal(flaggedEnglish.wasFlagged, true);

  const flaggedLeet = sanitizePlayerNickname('f4ck1ng');
  assert.equal(flaggedLeet.nickname, 'Backbencher');
  assert.equal(flaggedLeet.wasFlagged, true);

  const flaggedHindi = sanitizePlayerNickname('chutiya boy');
  assert.equal(flaggedHindi.nickname, 'Backbencher');
  assert.equal(flaggedHindi.wasFlagged, true);
});

test('UGC policy locks Online Room topics strictly to the 8 curated starter packs on client and server', () => {
  const custom = validateCustomTopic('My Secret Pack', ['Alpha', 'Beta', 'Gamma', 'Delta']).topic!;
  assert.equal(isCuratedStarterTopic(custom), false);
  assert.equal(isCuratedStarterTopic(STARTER_TOPICS[2]), true);

  const resolved = resolveOnlineSafeTopic(custom);
  assert.equal(resolved.id, STARTER_TOPICS[0].id);
  assert.equal(Boolean(resolved.isCustom), false);

  // Verify RoomManager enforces both curated topic lock and nickname sanitization
  const rm = new RoomManager();
  const messages: WsServerMessage[] = [];
  const fakeWs = {
    readyState: 1,
    OPEN: 1,
    send: (raw: string) => {
      messages.push(JSON.parse(raw) as WsServerMessage);
    },
  } as unknown as WebSocket;

  rm.registerClient(fakeWs);
  rm.handleMessage(
    fakeWs,
    JSON.stringify({
      type: 'create_room',
      playerName: 'badword shit!!!',
      settings: { topic: custom },
    })
  );

  const joined = messages.find((m) => m.type === 'room_joined');
  assert.ok(joined && joined.type === 'room_joined');
  assert.equal(joined.state.topic.isCustom, undefined);
  assert.equal(joined.state.topic.id, STARTER_TOPICS[0].id);
  assert.equal(joined.state.seats[0].name, 'Backbencher');
  rm.destroy();
});

test('IP & trademark audit verifies Bollywood Classics and Tech & Code use 100% generic items', () => {
  const bollywood = STARTER_TOPICS.find((t) => t.id === 'bollywood');
  assert.ok(bollywood);
  assert.deepEqual(
    bollywood.items.map((i) => i.label),
    ['Film Reel', 'Clapperboard', 'Popcorn', 'Spotlight']
  );

  const tech = STARTER_TOPICS.find((t) => t.id === 'tech-code');
  assert.ok(tech);
  assert.deepEqual(
    tech.items.map((i) => i.label),
    ['Laptop', 'Code', 'Robot', 'Rocket']
  );

  const forbiddenTerms = ['sholay', 'ddlj', 'lagaan', '3 idiots', 'wi-fi', 'wifi', 'parle'];
  for (const topic of STARTER_TOPICS) {
    for (const item of topic.items) {
      const lower = item.label.toLowerCase();
      for (const term of forbiddenTerms) {
        assert.equal(lower.includes(term), false, `Found forbidden term "${term}" in ${item.label}`);
      }
    }
  }
});

test('getOnlineBackendStatus defaults to unconfigured local preview and detects explicit backend credentials', () => {
  const emptyStatus = getOnlineBackendStatus({});
  assert.equal(emptyStatus.isConfigured, false);
  assert.equal(emptyStatus.provider, 'none');
  assert.ok(ONLINE_PREVIEW_LABEL.includes('v1.1'));
  assert.ok(OFFLINE_PLAYABILITY_NOTICE.includes('Vs. Bots'));

  assert.equal(
    getOnlineBackendStatus({
      VITE_SUPABASE_URL: 'https://demo.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-key',
    }).provider,
    'supabase'
  );
  assert.equal(
    getOnlineBackendStatus({
      VITE_FIREBASE_API_KEY: 'fb-key',
      VITE_FIREBASE_PROJECT_ID: 'fb-project',
    }).provider,
    'firebase'
  );
  assert.equal(
    getOnlineBackendStatus({
      VITE_ONLINE_WS_URL: 'wss://rooms.example.com/ws',
    }).provider,
    'custom_ws'
  );
});

test('public/privacy.html exists with required Play Store disclosures and notebook styling', () => {
  const privacyPath = path.resolve(process.cwd(), 'public/privacy.html');
  assert.equal(fs.existsSync(privacyPath), true);
  const html = fs.readFileSync(privacyPath, 'utf8');
  assert.ok(html.includes('#f4f0e6'));
  assert.ok(html.includes('LOCK! &ndash; 16 Parchi Thap'));
  assert.ok(html.includes('Local Storage Only (v1.0)'));
  assert.ok(html.includes('No third-party ad SDKs'));
  assert.ok(html.includes('No location tracking'));
  assert.ok(html.includes('Online Rooms (When Enabled)'));
  assert.ok(html.includes('REPLACE_WITH_YOUR_SUPPORT_EMAIL@gmail.com'));
});
