import type { WebSocket } from 'ws';
import {
  BAIT_WINDOW_MS,
  BOT_PRESETS,
  PILE_ON_WINDOW_MS,
  RUSH_BEAT_DURATION_MS,
  SUDDEN_SPEEDUP_THRESHOLD_MS,
  chooseBotChitToPass,
  createMatchState,
  finalizeRoundFromSlaps,
  getBotPassDelayMs,
  getBotReactionDelayMs,
  getMaxMatchCount,
  hasFourOfAKind,
  passChitClassic,
  pressLockButton,
  queueChitRush,
  recordSlap,
  resolveExpiredBluff,
  resolveSimultaneousRushBeat,
  sanitizeStateForSeat,
  shouldBotFallForBluff,
  shouldBotTriggerBluff,
  startNewRound,
  triggerFakeLock,
  validateLatencyFairReactionMs,
} from '../src/game/engine';
import { STARTER_TOPICS } from '../src/game/topics';
import { resolveOnlineSafeTopic, sanitizePlayerNickname } from '../src/utils/ugcSafety';
import type {
  AuthoritativeMatchState,
  RoomSettingsUpdate,
  SeatIndex,
  Topic,
  WsClientMessage,
  WsServerMessage,
} from '../src/game/types';

interface ClientConn {
  clientId: string;
  ws: WebSocket;
  roomCode: string | null;
  seatIndex: SeatIndex | null;
  pingMs: number;
  recentActionTimestamps: number[];
}

type TimerHandle = ReturnType<typeof setTimeout>;

interface OnlineRoom {
  code: string;
  hostClientId: string;
  state: AuthoritativeMatchState;
  seatClients: Map<SeatIndex, ClientConn>;
  passTimers: Set<TimerHandle>;
  lockTimers: Set<TimerHandle>;
  bluffTimers: Set<TimerHandle>;
  pendingBotLockSeats: Set<SeatIndex>;
  panickedBluffKeys: Set<string>;
  rushInterval: ReturnType<typeof setInterval> | null;
  lastActiveAt: number;
}

const GUEST_AVATARS: Array<'guest1' | 'guest2' | 'guest3'> = ['guest1', 'guest2', 'guest3'];
const STALE_ROOM_TTL_MS = 30 * 60 * 1000; // 30-minute idle TTL
const MAX_ACTIONS_PER_SECOND = 16;

export class RoomManager {
  private rooms = new Map<string, OnlineRoom>();
  private clients = new Map<WebSocket, ClientConn>();
  private clientSeq = 1;
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor() {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleRooms();
    }, 60_000);
    if (typeof this.cleanupInterval.unref === 'function') {
      this.cleanupInterval.unref();
    }
  }

  public destroy(): void {
    clearInterval(this.cleanupInterval);
    for (const room of this.rooms.values()) {
      this.clearRoomTimers(room);
    }
    this.rooms.clear();
    this.clients.clear();
  }

  public getActiveRoomCount(): number {
    return this.rooms.size;
  }

  public cleanupStaleRooms(now: number = Date.now()): number {
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActiveAt >= STALE_ROOM_TTL_MS) {
        this.clearRoomTimers(room);
        for (const client of room.seatClients.values()) {
          client.roomCode = null;
          client.seatIndex = null;
          this.send(client.ws, {
            type: 'error',
            message: `Room ${code} expired after 30 minutes of inactivity.`,
          });
        }
        room.seatClients.clear();
        this.rooms.delete(code);
        removed += 1;
      }
    }
    return removed;
  }

  public registerClient(ws: WebSocket): ClientConn {
    const conn: ClientConn = {
      clientId: `c-${this.clientSeq++}-${Math.random().toString(36).slice(2, 7)}`,
      ws,
      roomCode: null,
      seatIndex: null,
      pingMs: 60,
      recentActionTimestamps: [],
    };
    this.clients.set(ws, conn);
    return conn;
  }

  private checkRateLimit(conn: ClientConn, now: number): boolean {
    const cutoff = now - 1000;
    conn.recentActionTimestamps = conn.recentActionTimestamps.filter((ts) => ts >= cutoff);
    if (conn.recentActionTimestamps.length >= MAX_ACTIONS_PER_SECOND) {
      return false;
    }
    conn.recentActionTimestamps.push(now);
    return true;
  }

  public handleDisconnect(ws: WebSocket): void {
    const conn = this.clients.get(ws);
    if (!conn) return;
    this.clients.delete(ws);
    this.detachClientFromRoom(conn);
  }

  public handleMessage(ws: WebSocket, raw: string): void {
    const conn = this.clients.get(ws);
    if (!conn) return;
    if (typeof raw !== 'string' || raw.length > 16_384) {
      this.send(ws, { type: 'error', message: 'Invalid message payload.' });
      return;
    }

    let msg: WsClientMessage;
    try {
      msg = JSON.parse(raw) as WsClientMessage;
    } catch {
      this.send(ws, { type: 'error', message: 'Invalid message format.' });
      return;
    }

    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
      this.send(ws, { type: 'error', message: 'Invalid message format.' });
      return;
    }

    if (msg.type === 'ping') {
      const now = Date.now();
      const sentAt = typeof msg.sentAt === 'number' && Number.isFinite(msg.sentAt) ? msg.sentAt : now;
      this.send(ws, { type: 'pong', sentAt, serverTime: now });
      return;
    }

    if (!this.checkRateLimit(conn, Date.now())) {
      this.send(ws, { type: 'action_rejected', reason: 'Slow down — too many rapid actions.' });
      return;
    }

    switch (msg.type) {
      case 'create_room':
        this.createRoom(conn, typeof msg.playerName === 'string' ? msg.playerName : 'Host', msg.settings);
        break;
      case 'join_room':
        this.joinRoom(
          conn,
          typeof msg.roomCode === 'string' ? msg.roomCode : '',
          typeof msg.playerName === 'string' ? msg.playerName : 'Guest'
        );
        break;
      case 'leave_room':
        this.detachClientFromRoom(conn);
        break;
      case 'kick_player':
        if (msg.seatIndex === 0 || msg.seatIndex === 1 || msg.seatIndex === 2 || msg.seatIndex === 3) {
          this.handleKickPlayer(conn, msg.seatIndex);
        }
        break;
      case 'update_settings':
        if (msg.settings && typeof msg.settings === 'object') {
          this.updateSettings(conn, msg.settings);
        }
        break;
      case 'start_match':
        this.startMatch(conn);
        break;
      case 'pass_chit':
        if (typeof msg.chitId === 'string') {
          this.handlePassChit(conn, msg.chitId);
        }
        break;
      case 'queue_chit':
        if (typeof msg.chitId === 'string') {
          this.handleQueueChit(conn, msg.chitId);
        }
        break;
      case 'press_lock':
        this.handlePressLock(conn);
        break;
      case 'press_slap':
        this.handlePressSlap(
          conn,
          typeof msg.reactionMs === 'number' && Number.isFinite(msg.reactionMs) ? msg.reactionMs : 500
        );
        break;
      case 'press_fake_lock':
        this.handlePressFakeLock(conn);
        break;
      case 'next_round':
        this.handleNextRound(conn);
        break;
      case 'rematch':
        this.handleRematch(conn);
        break;
      default:
        this.send(ws, { type: 'error', message: 'Unknown action.' });
    }
  }

  public updateClientPing(ws: WebSocket, pingMs: number): void {
    const conn = this.clients.get(ws);
    if (conn && Number.isFinite(pingMs) && pingMs >= 0 && pingMs < 5000) {
      conn.pingMs = Math.round(conn.pingMs * 0.5 + pingMs * 0.5);
    }
  }

  private generateRoomCode(): string {
    for (let i = 0; i < 100; i++) {
      const code = String(Math.floor(1000 + Math.random() * 9000));
      if (!this.rooms.has(code)) return code;
    }
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  private send(ws: WebSocket, payload: WsServerMessage): void {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  private broadcastState(room: OnlineRoom): void {
    const now = Date.now();
    room.lastActiveAt = now;
    for (const [seatIndex, client] of room.seatClients.entries()) {
      // STRICT PRIVACY: Each client receives ONLY its own sanitized view!
      const view = sanitizeStateForSeat(room.state, seatIndex, now);
      this.send(client.ws, { type: 'state_update', state: view });
    }
  }

  private clearPool(pool: Set<TimerHandle>): void {
    for (const t of pool) {
      clearTimeout(t);
    }
    pool.clear();
  }

  private clearRoomTimers(room: OnlineRoom): void {
    this.clearPool(room.passTimers);
    this.clearPool(room.lockTimers);
    this.clearPool(room.bluffTimers);
    room.pendingBotLockSeats.clear();
    room.panickedBluffKeys.clear();
    if (room.rushInterval) {
      clearInterval(room.rushInterval);
      room.rushInterval = null;
    }
  }

  private scheduleInPool(
    room: OnlineRoom,
    pool: Set<TimerHandle>,
    fn: () => void,
    ms: number
  ): void {
    const t = setTimeout(() => {
      pool.delete(t);
      if (!this.rooms.has(room.code)) return;
      fn();
    }, ms);
    pool.add(t);
  }

  private sanitizeTopic(topic?: Topic): Topic {
    // UGC policy: Online rooms strictly use the 8 curated built-in packs only.
    return resolveOnlineSafeTopic(topic);
  }

  private createRoom(conn: ClientConn, playerName: string, settings?: RoomSettingsUpdate): void {
    this.detachClientFromRoom(conn);

    const code = this.generateRoomCode();
    const cleanName = sanitizePlayerNickname(playerName || 'Backbencher').nickname;
    const topic = this.sanitizeTopic(settings?.topic);

    const state = createMatchState({
      mode: 'online',
      roomCode: code,
      topic,
      passingMode: settings?.passingMode === 'rush' ? 'rush' : 'classic',
      difficulty: settings?.difficulty ?? 'medium',
      totalRounds: settings?.totalRounds === 5 ? 5 : 3,
      playerName: cleanName,
      fillWithBots: settings?.fillWithBots ?? true,
      startImmediately: false,
    });

    // Mark seats 1..3 as open waiting seats in lobby
    for (let i = 1; i < 4; i++) {
      state.seats[i] = {
        ...state.seats[i],
        id: `open-${i}`,
        name: 'Open Seat',
        isBot: false,
        connected: false,
      };
    }

    const room: OnlineRoom = {
      code,
      hostClientId: conn.clientId,
      state,
      seatClients: new Map([[0, conn]]),
      passTimers: new Set(),
      lockTimers: new Set(),
      bluffTimers: new Set(),
      pendingBotLockSeats: new Set(),
      panickedBluffKeys: new Set(),
      rushInterval: null,
      lastActiveAt: Date.now(),
    };

    this.rooms.set(code, room);
    conn.roomCode = code;
    conn.seatIndex = 0;

    this.send(conn.ws, {
      type: 'room_joined',
      roomCode: code,
      seatIndex: 0,
      state: sanitizeStateForSeat(room.state, 0),
    });
  }

  private joinRoom(conn: ClientConn, rawCode: string, playerName: string): void {
    const code = (rawCode || '').trim().replace(/\D/g, '');
    if (code.length !== 4) {
      this.send(conn.ws, { type: 'error', message: 'Enter a valid 4-digit room code.' });
      return;
    }

    const room = this.rooms.get(code);
    if (!room) {
      this.send(conn.ws, { type: 'error', message: `Room ${code} not found. Check the code and try again.` });
      return;
    }

    if (room.state.phase !== 'lobby') {
      this.send(conn.ws, { type: 'error', message: `Room ${code} is already in progress.` });
      return;
    }

    // Find first open seat
    let openSeat: SeatIndex | null = null;
    for (const idx of [0, 1, 2, 3] as SeatIndex[]) {
      if (!room.seatClients.has(idx)) {
        openSeat = idx;
        break;
      }
    }

    if (openSeat === null) {
      this.send(conn.ws, { type: 'error', message: `Room ${code} is already full (4/4).` });
      return;
    }

    this.detachClientFromRoom(conn);

    const cleanName = sanitizePlayerNickname(playerName || `Player ${openSeat + 1}`).nickname;
    room.state.seats[openSeat] = {
      ...room.state.seats[openSeat],
      id: conn.clientId,
      name: cleanName,
      avatarKey: openSeat === 0 ? 'you' : GUEST_AVATARS[(openSeat - 1) % GUEST_AVATARS.length],
      isBot: false,
      isHost: false,
      connected: true,
    };

    room.seatClients.set(openSeat, conn);
    conn.roomCode = code;
    conn.seatIndex = openSeat;

    this.send(conn.ws, {
      type: 'room_joined',
      roomCode: code,
      seatIndex: openSeat,
      state: sanitizeStateForSeat(room.state, openSeat),
    });
    this.broadcastState(room);
  }

  private detachClientFromRoom(conn: ClientConn): void {
    if (!conn.roomCode || conn.seatIndex === null) return;
    const room = this.rooms.get(conn.roomCode);
    const oldSeat = conn.seatIndex;
    conn.roomCode = null;
    conn.seatIndex = null;

    if (!room) return;
    room.seatClients.delete(oldSeat);

    if (room.seatClients.size === 0) {
      this.clearRoomTimers(room);
      this.rooms.delete(room.code);
      return;
    }

    // Promote a new host if host left
    if (room.hostClientId === conn.clientId) {
      const nextHostEntry = Array.from(room.seatClients.entries())[0];
      if (nextHostEntry) {
        const [newHostSeat, newHostConn] = nextHostEntry;
        room.hostClientId = newHostConn.clientId;
        room.state.seats[oldSeat].isHost = false;
        room.state.seats[newHostSeat].isHost = true;
      }
    }

    if (room.state.phase === 'lobby') {
      room.state.seats[oldSeat] = {
        ...room.state.seats[oldSeat],
        id: `open-${oldSeat}`,
        name: 'Open Seat',
        isBot: false,
        isHost: false,
        connected: false,
      };
    } else {
      // Convert disconnected seat into a bot mid-match so game doesn't stall
      const preset = BOT_PRESETS[oldSeat % BOT_PRESETS.length];
      room.state.seats[oldSeat] = {
        ...room.state.seats[oldSeat],
        name: `${room.state.seats[oldSeat].name} (Bot)`,
        avatarKey: preset.avatarKey,
        botPersona: preset.botPersona,
        botTag: preset.botTag,
        isBot: true,
        connected: false,
      };
      if (room.state.phase === 'slap_open' && room.state.seats[oldSeat].slapTimeMs === null) {
        const slapRound = room.state.currentRound;
        const delay = getBotReactionDelayMs(room.state.difficulty, Math.random, preset.botPersona);
        this.scheduleInPool(
          room,
          room.lockTimers,
          () => {
            if (room.state.phase !== 'slap_open' || room.state.currentRound !== slapRound) return;
            const slapRes = recordSlap(room.state, oldSeat, delay, Date.now());
            if (slapRes.accepted) {
              room.state = slapRes.state;
              if (slapRes.allSlapped) {
                this.clearRoomTimers(room);
              }
              this.broadcastState(room);
            }
          },
          delay
        );
      } else {
        this.kickoffBotLoops(room);
      }
    }

    this.broadcastState(room);
  }

  private getRoomForConn(conn: ClientConn): { room: OnlineRoom; seatIndex: SeatIndex } | null {
    if (!conn.roomCode || conn.seatIndex === null) return null;
    const room = this.rooms.get(conn.roomCode);
    if (!room) return null;
    return { room, seatIndex: conn.seatIndex };
  }

  private updateSettings(conn: ClientConn, settings: RoomSettingsUpdate): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room } = ctx;
    if (room.hostClientId !== conn.clientId || room.state.phase !== 'lobby') {
      this.send(conn.ws, { type: 'action_rejected', reason: 'Only the host can change lobby settings.' });
      return;
    }

    if (settings.topic) {
      room.state.topic = this.sanitizeTopic(settings.topic);
    }
    if (settings.passingMode === 'classic' || settings.passingMode === 'rush') {
      room.state.passingMode = settings.passingMode;
    }
    if (settings.totalRounds === 3 || settings.totalRounds === 5) {
      room.state.totalRounds = settings.totalRounds;
    }
    if (typeof settings.fillWithBots === 'boolean') {
      room.state.fillWithBots = settings.fillWithBots;
    }
    if (settings.difficulty === 'easy' || settings.difficulty === 'medium' || settings.difficulty === 'hard') {
      room.state.difficulty = settings.difficulty;
    }

    this.broadcastState(room);
  }

  private startMatch(conn: ClientConn): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room } = ctx;
    if (room.state.phase !== 'lobby') {
      this.send(conn.ws, { type: 'action_rejected', reason: 'Match is already in progress.' });
      return;
    }
    if (room.hostClientId !== conn.clientId) {
      this.send(conn.ws, { type: 'action_rejected', reason: 'Only the host can start the match.' });
      return;
    }

    const humanCount = room.seatClients.size;
    if (humanCount < 4 && !room.state.fillWithBots) {
      this.send(conn.ws, {
        type: 'action_rejected',
        reason: `Waiting for ${4 - humanCount} more player(s), or toggle "Fill Empty Seats with Bots".`,
      });
      return;
    }

    // Fill empty seats with bots if needed and reset match analytics
    let botPresetIdx = 0;
    for (const idx of [0, 1, 2, 3] as SeatIndex[]) {
      if (!room.seatClients.has(idx)) {
        const preset = BOT_PRESETS[botPresetIdx % BOT_PRESETS.length];
        botPresetIdx += 1;
        room.state.seats[idx] = {
          ...room.state.seats[idx],
          id: `bot-${idx}`,
          name: preset.name,
          avatarKey: preset.avatarKey,
          botPersona: preset.botPersona,
          botTag: preset.botTag,
          isBot: true,
          isHost: false,
          connected: true,
          score: 0,
          roundsWon: 0,
          winStreak: 0,
          bluffsLanded: 0,
          fastestSlapMs: null,
        };
      } else {
        room.state.seats[idx].score = 0;
        room.state.seats[idx].roundsWon = 0;
        room.state.seats[idx].winStreak = 0;
        room.state.seats[idx].bluffsLanded = 0;
        room.state.seats[idx].fastestSlapMs = null;
      }
    }

    this.beginRound(room, 1);
  }

  private handleKickPlayer(conn: ClientConn, targetSeat: SeatIndex): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room, seatIndex: hostSeat } = ctx;
    if (room.hostClientId !== conn.clientId || room.state.phase !== 'lobby') {
      this.send(conn.ws, {
        type: 'action_rejected',
        reason: 'Only the host can kick players in the lobby.',
      });
      return;
    }
    if (targetSeat === hostSeat) {
      this.send(conn.ws, { type: 'action_rejected', reason: 'You cannot kick yourself.' });
      return;
    }
    const targetClient = room.seatClients.get(targetSeat);
    if (!targetClient) {
      this.send(conn.ws, { type: 'action_rejected', reason: 'That seat is already empty.' });
      return;
    }

    room.seatClients.delete(targetSeat);
    targetClient.roomCode = null;
    targetClient.seatIndex = null;

    room.state.seats[targetSeat] = {
      ...room.state.seats[targetSeat],
      id: `open-${targetSeat}`,
      name: 'Open Seat',
      isBot: false,
      isHost: false,
      connected: false,
    };

    this.send(targetClient.ws, {
      type: 'error',
      message: 'You were kicked from the room by the host.',
    });
    this.broadcastState(room);
  }

  private beginRound(room: OnlineRoom, roundNumber: number): void {
    this.clearRoomTimers(room);
    room.state = startNewRound(room.state, roundNumber, Date.now());
    this.broadcastState(room);
    this.kickoffBotLoops(room);
    this.startRushLoopIfNeeded(room);
  }

  private startRushLoopIfNeeded(room: OnlineRoom): void {
    if (room.state.phase !== 'playing' || room.state.passingMode !== 'rush') return;
    if (room.rushInterval) clearInterval(room.rushInterval);

    const loopRound = room.state.currentRound;
    room.rushInterval = setInterval(() => {
      if (
        !this.rooms.has(room.code) ||
        room.state.phase !== 'playing' ||
        room.state.currentRound !== loopRound
      ) {
        if (room.rushInterval) {
          clearInterval(room.rushInterval);
          room.rushInterval = null;
        }
        return;
      }
      const now = Date.now();
      if (now >= room.state.rushBeatEndsAt) {
        // Check if any bot already holds 4 of a kind before resolving beat
        for (const s of room.state.seats) {
          if (s.isBot && hasFourOfAKind(s.hand) !== null) {
            this.executeLockForSeat(room, s.seatIndex);
            return;
          }
        }
        room.state = resolveSimultaneousRushBeat(room.state, now);
        this.broadcastState(room);
        this.scheduleBotPostPassChecks(room);

        // Occasional autonomous bot bluff right after a Rush beat (Medium & Hard)
        if (!room.state.activeBluff) {
          const candidateBot = room.state.seats.find(
            (s) => s.isBot && shouldBotTriggerBluff(s, room.state.difficulty, now)
          );
          if (candidateBot) {
            this.scheduleInPool(
              room,
              room.bluffTimers,
              () => {
                if (
                  room.state.phase !== 'playing' ||
                  room.state.currentRound !== loopRound ||
                  room.state.activeBluff !== null
                ) {
                  return;
                }
                this.executeBluffForSeat(room, candidateBot.seatIndex);
              },
              Math.round(350 + Math.random() * 550)
            );
          }
        }
      }
    }, 120);
  }

  private kickoffBotLoops(room: OnlineRoom): void {
    if (room.state.phase !== 'playing') return;

    this.scheduleBotPostPassChecks(room);

    if (room.state.passingMode === 'classic') {
      // Clear only passTimers so pending lockTimers / bluffTimers are NEVER cancelled
      this.clearPool(room.passTimers);
      const activeSeat = room.state.seats[room.state.activeTurnSeat];
      if (activeSeat.isBot) {
        const scheduledRound = room.state.currentRound;
        const roundAgeMs = Math.max(0, Date.now() - room.state.roundStartedAt);
        const delay = getBotPassDelayMs(
          'online',
          room.state.difficulty,
          Math.random,
          activeSeat.botPersona,
          {
            hasThreeOfAKind: getMaxMatchCount(activeSeat.hand) === 3,
            suddenSpeedUp: roundAgeMs >= SUDDEN_SPEEDUP_THRESHOLD_MS,
          }
        );
        this.scheduleInPool(
          room,
          room.passTimers,
          () => {
            if (room.state.phase !== 'playing' || room.state.currentRound !== scheduledRound) return;
            if (room.state.activeTurnSeat !== activeSeat.seatIndex) return;

            const currentBot = room.state.seats[activeSeat.seatIndex];
            if (hasFourOfAKind(currentBot.hand) !== null) {
              this.executeLockForSeat(room, currentBot.seatIndex);
              return;
            }
            const now = Date.now();
            if (
              !room.state.activeBluff &&
              shouldBotTriggerBluff(currentBot, room.state.difficulty, now)
            ) {
              this.executeBluffForSeat(room, currentBot.seatIndex);
            }
            if (room.state.phase !== 'playing' || room.state.currentRound !== scheduledRound) return;
            const refreshedBot = room.state.seats[activeSeat.seatIndex];
            const pick = chooseBotChitToPass(
              refreshedBot.hand,
              refreshedBot.lastReceivedItemId,
              room.state.difficulty,
              Math.random,
              refreshedBot.recentPassedItemIds
            );
            const res = passChitClassic(room.state, refreshedBot.seatIndex, pick.id, Date.now());
            if (res.ok) {
              room.state = res.state;
              this.broadcastState(room);
              this.kickoffBotLoops(room);
            }
          },
          delay
        );
      }
    }
  }

  private scheduleBotPostPassChecks(room: OnlineRoom): void {
    if (room.state.phase !== 'playing') return;
    const scheduledRound = room.state.currentRound;
    for (const seat of room.state.seats) {
      if (seat.isBot && hasFourOfAKind(seat.hand) !== null) {
        if (room.pendingBotLockSeats.has(seat.seatIndex)) continue;
        room.pendingBotLockSeats.add(seat.seatIndex);
        const reactDelay = Math.round(350 + Math.random() * 350);
        this.scheduleInPool(
          room,
          room.lockTimers,
          () => {
            room.pendingBotLockSeats.delete(seat.seatIndex);
            if (room.state.phase !== 'playing' || room.state.currentRound !== scheduledRound) return;
            if (hasFourOfAKind(room.state.seats[seat.seatIndex].hand) !== null) {
              this.executeLockForSeat(room, seat.seatIndex);
            }
          },
          reactDelay
        );
      }
    }
  }

  private handlePassChit(conn: ClientConn, chitId: string): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room, seatIndex } = ctx;

    const res = passChitClassic(room.state, seatIndex, chitId, Date.now());
    if (!res.ok) {
      this.send(conn.ws, { type: 'action_rejected', reason: res.reason });
      return;
    }
    room.state = res.state;
    this.broadcastState(room);
    this.kickoffBotLoops(room);
  }

  private handleQueueChit(conn: ClientConn, chitId: string): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room, seatIndex } = ctx;

    const res = queueChitRush(room.state, seatIndex, chitId);
    if (!res.ok) {
      this.send(conn.ws, { type: 'action_rejected', reason: res.reason });
      return;
    }
    room.state = res.state;
    this.broadcastState(room);
  }

  private executeLockForSeat(room: OnlineRoom, seatIndex: SeatIndex): void {
    const now = Date.now();
    const res = pressLockButton(room.state, seatIndex, now);
    if (res.outcome === 'ignored') return;

    room.state = res.state;

    if (res.outcome === 'valid_lock') {
      this.clearRoomTimers(room);
      const lockedRound = room.state.currentRound;

      // Broadcast explicit LOCK_OPEN event for client-side latency-fair ms measurement
      const winnerName = room.state.seats[seatIndex].name;
      for (const client of room.seatClients.values()) {
        this.send(client.ws, {
          type: 'lock_open',
          winnerSeat: seatIndex,
          winnerName,
          serverOpenedAt: now,
        });
      }
      this.broadcastState(room);

      // Schedule bot slaps in lockTimers
      for (const s of room.state.seats) {
        if (s.isBot && s.seatIndex !== seatIndex) {
          const delay = getBotReactionDelayMs(room.state.difficulty, Math.random, s.botPersona);
          this.scheduleInPool(
            room,
            room.lockTimers,
            () => {
              if (room.state.phase !== 'slap_open' || room.state.currentRound !== lockedRound) return;
              const slapRes = recordSlap(room.state, s.seatIndex, delay, Date.now());
              room.state = slapRes.state;
              if (slapRes.allSlapped) {
                this.clearRoomTimers(room);
              }
              this.broadcastState(room);
            },
            delay
          );
        }
      }

      // Close Pile-On window after PILE_ON_WINDOW_MS (2.2s)
      this.scheduleInPool(
        room,
        room.lockTimers,
        () => {
          if (room.state.phase === 'slap_open' && room.state.currentRound === lockedRound) {
            this.clearRoomTimers(room);
            room.state = finalizeRoundFromSlaps(room.state, Date.now());
            this.broadcastState(room);
          }
        },
        PILE_ON_WINDOW_MS
      );
      return;
    }

    // False lock or baited — broadcast updated score & stamp
    this.broadcastState(room);
  }

  private handlePressLock(conn: ClientConn): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room, seatIndex } = ctx;
    if (room.state.phase === 'playing') {
      this.executeLockForSeat(room, seatIndex);
    }
  }

  private handlePressSlap(conn: ClientConn, reportedReactionMs: number): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room, seatIndex } = ctx;

    if (room.state.phase !== 'slap_open' || room.state.lockOpenedAt === null) {
      return;
    }
    const now = Date.now();
    const serverElapsedMs = now - room.state.lockOpenedAt;
    const validatedMs = validateLatencyFairReactionMs(
      reportedReactionMs,
      serverElapsedMs,
      conn.pingMs
    );

    const res = recordSlap(room.state, seatIndex, validatedMs, now);
    if (!res.accepted) return;

    room.state = res.state;
    if (res.allSlapped) {
      this.clearRoomTimers(room);
    }
    this.broadcastState(room);
  }

  private executeBluffForSeat(
    room: OnlineRoom,
    seatIndex: SeatIndex
  ): { ok: true } | { ok: false; reason: string } {
    const now = Date.now();
    const res = triggerFakeLock(room.state, seatIndex, now);
    if (!res.ok) return { ok: false, reason: res.reason };

    room.state = res.state;
    this.broadcastState(room);

    const bluffId = room.state.activeBluff?.triggeredAt;
    const bluffRound = room.state.currentRound;
    if (bluffId === undefined) return { ok: true };

    // Check if bots get baited within 550ms window
    for (const s of room.state.seats) {
      if (s.isBot && s.seatIndex !== seatIndex) {
        const panicKey = `${bluffRound}:${bluffId}:${s.seatIndex}`;
        if (room.panickedBluffKeys.has(panicKey)) continue;
        if (shouldBotFallForBluff(s.hand, room.state.difficulty, Math.random, s.botPersona)) {
          room.panickedBluffKeys.add(panicKey);
          const panicDelay = Math.round(160 + Math.random() * 340);
          this.scheduleInPool(
            room,
            room.bluffTimers,
            () => {
              if (
                room.state.phase !== 'playing' ||
                room.state.currentRound !== bluffRound ||
                room.state.activeBluff?.triggeredAt !== bluffId
              ) {
                return;
              }
              this.executeLockForSeat(room, s.seatIndex);
            },
            panicDelay
          );
        }
      }
    }

    // Resolve bluff expiration at 550ms -> BLUFF FAILED! -1 if nobody fell for it
    this.scheduleInPool(
      room,
      room.bluffTimers,
      () => {
        if (
          room.state.phase !== 'playing' ||
          room.state.currentRound !== bluffRound ||
          room.state.activeBluff?.triggeredAt !== bluffId
        ) {
          return;
        }
        const expired = resolveExpiredBluff(room.state, Date.now());
        if (expired.state !== room.state) {
          room.state = expired.state;
          this.broadcastState(room);
        }
      },
      BAIT_WINDOW_MS + 15
    );
    return { ok: true };
  }

  private handlePressFakeLock(conn: ClientConn): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room, seatIndex } = ctx;

    const result = this.executeBluffForSeat(room, seatIndex);
    if (!result.ok) {
      this.send(conn.ws, { type: 'action_rejected', reason: result.reason });
    }
  }

  private handleNextRound(conn: ClientConn): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room } = ctx;
    if (room.state.phase !== 'round_end') return;
    if (room.hostClientId !== conn.clientId) {
      this.send(conn.ws, { type: 'action_rejected', reason: 'Waiting for host to deal next round.' });
      return;
    }
    this.beginRound(room, room.state.currentRound + 1);
  }

  private handleRematch(conn: ClientConn): void {
    const ctx = this.getRoomForConn(conn);
    if (!ctx) return;
    const { room } = ctx;
    if (room.state.phase !== 'match_end') return;
    if (room.hostClientId !== conn.clientId) {
      this.send(conn.ws, { type: 'action_rejected', reason: 'Waiting for host to start rematch.' });
      return;
    }
    for (const s of room.state.seats) {
      s.score = 0;
      s.roundsWon = 0;
      s.winStreak = 0;
      s.bluffsLanded = 0;
      s.fastestSlapMs = null;
    }
    this.beginRound(room, 1);
  }
}
