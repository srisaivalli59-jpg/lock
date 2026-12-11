import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type {
  ClientGameView,
  RoomSettingsUpdate,
  SeatIndex,
  WsClientMessage,
  WsServerMessage,
} from '../game/types';
import {
  OFFLINE_PLAYABILITY_NOTICE,
  ONLINE_PREVIEW_LABEL,
  getOnlineBackendStatus,
} from '../utils/onlineBackend';
import { resolveOnlineSafeTopic, sanitizePlayerNickname } from '../utils/ugcSafety';

export type OnlineStatus = 'idle' | 'connecting' | 'connected' | 'error';

export function useOnlineGame() {
  const backendStatus = getOnlineBackendStatus();
  const [status, setStatus] = useState<OnlineStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [tooltipMsg, setTooltipMsg] = useState<string | null>(null);
  const [view, setView] = useState<ClientGameView | null>(null);
  const [pingMs, setPingMs] = useState<number>(0);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const connectingPromiseRef = useRef<Promise<WebSocket> | null>(null);
  const isUnmountedRef = useRef<boolean>(false);
  const clockOffsetRef = useRef<number | null>(null);
  const lockOpenedPerfRef = useRef<number>(0);
  const prevViewRef = useRef<ClientGameView | null>(null);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const showTooltip = useCallback((msg: string) => {
    if (isUnmountedRef.current) return;
    setTooltipMsg(msg);
    if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    tooltipTimerRef.current = setTimeout(() => {
      tooltipTimerRef.current = null;
      if (!isUnmountedRef.current) setTooltipMsg(null);
    }, 2600);
  }, []);

  const disconnect = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    connectingPromiseRef.current = null;
    const activeWs = wsRef.current;
    wsRef.current = null;
    if (activeWs) {
      try {
        if (activeWs.readyState === WebSocket.OPEN) {
          activeWs.send(JSON.stringify({ type: 'leave_room' } satisfies WsClientMessage));
        }
        activeWs.close();
      } catch {
        // Ignore
      }
    }
    clockOffsetRef.current = null;
    lockOpenedPerfRef.current = 0;
    prevViewRef.current = null;
    if (!isUnmountedRef.current) {
      setView(null);
      setStatus('idle');
      setError(null);
      setTooltipMsg(null);
      setPingMs(0);
      setClockOffsetMs(0);
    }
  }, []);

  const ensureSocket = useCallback((): Promise<WebSocket> => {
    if (!backendStatus.isConfigured) {
      return Promise.reject(new Error(ONLINE_PREVIEW_LABEL));
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.reject(new Error(OFFLINE_PLAYABILITY_NOTICE));
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return Promise.resolve(wsRef.current);
    }
    // Reuse in-flight CONNECTING promise so rapid clicks never trigger a close/reconnect loop
    if (connectingPromiseRef.current) {
      return connectingPromiseRef.current;
    }

    const promise = new Promise<WebSocket>((resolve, reject) => {
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // Ignore
        }
      }

      if (!isUnmountedRef.current) {
        setStatus('connecting');
        setError(null);
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = backendStatus.wsUrl ?? `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      const onOpen = () => {
        if (connectingPromiseRef.current === promise) {
          connectingPromiseRef.current = null;
        }
        if (isUnmountedRef.current || wsRef.current !== ws) {
          try {
            ws.close();
          } catch {
            // Ignore
          }
          reject(new Error('Socket superseded.'));
          return;
        }
        setStatus('connected');
        // Start periodic RTT pings for latency-fair slap validation & clock sync
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        const sendPing = () => {
          if (wsRef.current === ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', sentAt: Date.now() } satisfies WsClientMessage));
          }
        };
        sendPing();
        pingIntervalRef.current = setInterval(sendPing, 3000);
        resolve(ws);
      };

      ws.addEventListener('open', onOpen, { once: true });

      ws.addEventListener('error', () => {
        if (connectingPromiseRef.current === promise) {
          connectingPromiseRef.current = null;
        }
        if (isUnmountedRef.current || wsRef.current !== ws) return;
        setStatus('error');
        const msg = 'Could not reach multiplayer room server. Please retry.';
        setError(msg);
        reject(new Error(msg));
      });

      ws.addEventListener('close', () => {
        if (connectingPromiseRef.current === promise) {
          connectingPromiseRef.current = null;
        }
        if (wsRef.current === ws) {
          if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
          }
          wsRef.current = null;
          if (!isUnmountedRef.current) {
            setStatus('idle');
          }
        }
      });

      ws.addEventListener('message', (evt) => {
        if (isUnmountedRef.current || wsRef.current !== ws) return;

        let msg: WsServerMessage;
        try {
          msg = JSON.parse(String(evt.data)) as WsServerMessage;
        } catch {
          return;
        }

        if (msg.type === 'pong') {
          const localNow = Date.now();
          const rtt = Math.max(1, localNow - msg.sentAt);
          // Ignore extreme RTT outliers (e.g. backgrounded tab sleep) so Rush timers never skew
          if (rtt > 5000) return;

          setPingMs(rtt);
          // Compute server-client clockOffsetMs using half-RTT midpoint
          const sampleOffset = msg.serverTime + rtt / 2 - localNow;
          const smoothed =
            clockOffsetRef.current === null
              ? sampleOffset
              : clockOffsetRef.current * 0.65 + sampleOffset * 0.35;
          clockOffsetRef.current = smoothed;
          setClockOffsetMs(Math.round(smoothed));

          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'rtt_report', rttMs: rtt }));
          }
          return;
        }

        if (msg.type === 'lock_open') {
          // Measure local elapsed ms strictly from rendering LOCK_OPEN
          lockOpenedPerfRef.current = performance.now();
          soundEngine.playDeskSlap();
          return;
        }

        if (msg.type === 'room_joined' || msg.type === 'state_update') {
          const prev = prevViewRef.current;
          const next = msg.state;

          if (clockOffsetRef.current === null && typeof next.serverNow === 'number') {
            const initOffset = next.serverNow - Date.now();
            clockOffsetRef.current = initOffset;
            setClockOffsetMs(Math.round(initOffset));
          }

          // Trigger tactile audio cues on meaningful transitions
          if (prev) {
            if (next.lastPassAnimation?.id && next.lastPassAnimation.id !== prev.lastPassAnimation?.id) {
              soundEngine.playPaperFlip();
            }
            if (next.lastStamp?.id && next.lastStamp.id !== prev.lastStamp?.id) {
              if (next.lastStamp.type === 'false_lock' || next.lastStamp.type === 'baited') {
                soundEngine.playPenaltyBuzz();
              } else if (next.lastStamp.type === 'bluff_lunge' || next.lastStamp.type === 'table_shake') {
                soundEngine.playBluffSwoosh();
              }
            }
            if (next.phase === 'slap_open' && prev.phase !== 'slap_open') {
              if (lockOpenedPerfRef.current === 0) {
                lockOpenedPerfRef.current = performance.now();
              }
            }
            if ((next.phase === 'round_end' || next.phase === 'match_end') && prev.phase === 'slap_open') {
              soundEngine.playWinFanfare();
              lockOpenedPerfRef.current = 0;
            }
            if (next.phase !== 'slap_open') {
              lockOpenedPerfRef.current = 0;
            }
          }

          prevViewRef.current = next;
          setView(next);
          setError(null);
          return;
        }

        if (msg.type === 'action_rejected') {
          soundEngine.playPencilTap();
          showTooltip(msg.reason);
          return;
        }

        if (msg.type === 'error') {
          soundEngine.playPenaltyBuzz();
          if (
            msg.message.toLowerCase().includes('kicked') ||
            msg.message.toLowerCase().includes('expired')
          ) {
            prevViewRef.current = null;
            setView(null);
          }
          setError(msg.message);
        }
      });
    });

    connectingPromiseRef.current = promise;
    return promise;
  }, [showTooltip]);

  const sendMsg = useCallback(async (payload: WsClientMessage) => {
    try {
      const ws = await ensureSocket();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    } catch {
      // Error already surfaced via state
    }
  }, [ensureSocket]);

  const createRoom = useCallback(
    async (playerName: string, settings?: RoomSettingsUpdate) => {
      if (!backendStatus.isConfigured) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      setError(null);
      const safeName = sanitizePlayerNickname(playerName).nickname;
      const safeSettings: RoomSettingsUpdate | undefined = settings
        ? {
            ...settings,
            topic: settings.topic ? resolveOnlineSafeTopic(settings.topic) : undefined,
          }
        : undefined;
      await sendMsg({ type: 'create_room', playerName: safeName, settings: safeSettings });
    },
    [backendStatus.isConfigured, sendMsg]
  );

  const joinRoom = useCallback(
    async (roomCode: string, playerName: string) => {
      if (!backendStatus.isConfigured) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      setError(null);
      const safeName = sanitizePlayerNickname(playerName).nickname;
      await sendMsg({ type: 'join_room', roomCode, playerName: safeName });
    },
    [backendStatus.isConfigured, sendMsg]
  );

  const updateSettings = useCallback(
    (settings: RoomSettingsUpdate) => {
      if (!backendStatus.isConfigured) return;
      const safeSettings: RoomSettingsUpdate = {
        ...settings,
        topic: settings.topic ? resolveOnlineSafeTopic(settings.topic) : undefined,
      };
      void sendMsg({ type: 'update_settings', settings: safeSettings });
    },
    [backendStatus.isConfigured, sendMsg]
  );

  const startMatch = useCallback(() => {
    void sendMsg({ type: 'start_match' });
  }, [sendMsg]);

  const selectChit = useCallback(
    (chitId: string) => {
      const current = prevViewRef.current;
      if (!current || current.phase !== 'playing') return;
      if (current.passingMode === 'classic') {
        void sendMsg({ type: 'pass_chit', chitId });
      } else {
        soundEngine.playPencilTap();
        void sendMsg({ type: 'queue_chit', chitId });
      }
    },
    [sendMsg]
  );

  const pressLockOrSlap = useCallback(() => {
    const current = prevViewRef.current;
    if (!current) return;
    const mySeat = current.seats[current.viewerSeat];
    if (current.phase === 'playing') {
      void sendMsg({ type: 'press_lock' });
    } else if (current.phase === 'slap_open') {
      if (mySeat?.slapTimeMs !== null) return;
      const elapsed =
        lockOpenedPerfRef.current > 0
          ? Math.round(performance.now() - lockOpenedPerfRef.current)
          : 450;
      soundEngine.playDeskSlap();
      void sendMsg({ type: 'press_slap', reactionMs: Math.max(60, elapsed) });
    }
  }, [sendMsg]);

  const pressFakeLock = useCallback(() => {
    const current = prevViewRef.current;
    if (!current || current.phase !== 'playing') return;
    void sendMsg({ type: 'press_fake_lock' });
  }, [sendMsg]);

  const nextRound = useCallback(() => {
    void sendMsg({ type: 'next_round' });
  }, [sendMsg]);

  const kickPlayer = useCallback(
    (seatIndex: SeatIndex) => {
      void sendMsg({ type: 'kick_player', seatIndex });
    },
    [sendMsg]
  );

  const rematch = useCallback(() => {
    void sendMsg({ type: 'rematch' });
  }, [sendMsg]);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      disconnect();
    };
  }, [disconnect]);

  return {
    backendStatus,
    status,
    error,
    setError,
    tooltipMsg,
    view,
    pingMs,
    clockOffsetMs,
    createRoom,
    joinRoom,
    kickPlayer,
    updateSettings,
    startMatch,
    selectChit,
    pressLockOrSlap,
    pressFakeLock,
    nextRound,
    rematch,
    disconnect,
  };
}
