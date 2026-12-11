export type OnlineBackendProvider = 'supabase' | 'firebase' | 'custom_ws' | 'none';

export interface OnlineBackendStatus {
  isConfigured: boolean;
  provider: OnlineBackendProvider;
  wsUrl: string | null;
}

export const ONLINE_PREVIEW_LABEL =
  'Pass & Play / Local Room Preview (Online servers launching in v1.1)';

export const OFFLINE_PLAYABILITY_NOTICE =
  "You're offline — Vs. Bots & Solo Speed-Run are ready to play!";

/**
 * Checks whether a live remote real-time multiplayer backend (Supabase, Firebase,
 * or explicit WebSocket server URL) is configured via Vite environment variables.
 * When unconfigured (v1.0 default), Online Room stays in honest Local Preview mode
 * and never attempts broken remote network connections.
 */
export function getOnlineBackendStatus(
  env?: Record<string, string | boolean | undefined>
): OnlineBackendStatus {
  const source =
    env ??
    ((typeof import.meta !== 'undefined' &&
      (import.meta as { env?: Record<string, string | boolean | undefined> }).env) ||
      {});

  const supabaseUrl =
    typeof source.VITE_SUPABASE_URL === 'string' ? source.VITE_SUPABASE_URL.trim() : '';
  const supabaseKey =
    typeof source.VITE_SUPABASE_ANON_KEY === 'string'
      ? source.VITE_SUPABASE_ANON_KEY.trim()
      : '';
  if (supabaseUrl && supabaseKey) {
    return { isConfigured: true, provider: 'supabase', wsUrl: null };
  }

  const firebaseKey =
    typeof source.VITE_FIREBASE_API_KEY === 'string'
      ? source.VITE_FIREBASE_API_KEY.trim()
      : '';
  const firebaseProject =
    typeof source.VITE_FIREBASE_PROJECT_ID === 'string'
      ? source.VITE_FIREBASE_PROJECT_ID.trim()
      : '';
  if (firebaseKey && firebaseProject) {
    return { isConfigured: true, provider: 'firebase', wsUrl: null };
  }

  const customWs =
    typeof source.VITE_ONLINE_WS_URL === 'string' ? source.VITE_ONLINE_WS_URL.trim() : '';
  if (customWs && (customWs.startsWith('ws://') || customWs.startsWith('wss://'))) {
    return { isConfigured: true, provider: 'custom_ws', wsUrl: customWs };
  }

  return { isConfigured: false, provider: 'none', wsUrl: null };
}
