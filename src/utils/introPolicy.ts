export const INTRO_SEEN_STORAGE_KEY = 'lock_intro_seen_v1';
export const INTRO_REPEAT_SKIP_DELAY_MS = 600;

export interface IntroLaunchPolicy {
  shouldShowIntro: boolean;
  allowSkipAfterMs: number | null;
  inviteRoomCode: string | null;
  autostart: boolean;
}

export function hasIntroBeenSeen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(INTRO_SEEN_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

/**
 * Resolves whether the 3.0s opening intro should play and whether tap/key skipping is allowed:
 * - Deep links (?room=XXXX or ?autostart=1) bypass the intro immediately.
 * - First launch plays the full 3.0s unskippable intro.
 * - Repeat launches auto-play the 3.0s intro while unlocking tap/Space/Enter skip after 600ms.
 */
export function resolveIntroLaunchPolicy(
  search: string,
  introSeen: boolean
): IntroLaunchPolicy {
  let autostart = false;
  let inviteRoomCode: string | null = null;

  try {
    const params = new URLSearchParams(search);
    autostart = params.get('autostart') === '1';
    const room = params.get('room')?.trim();
    if (room) {
      inviteRoomCode = room;
    }
  } catch {
    // Ignore malformed query strings
  }

  if (autostart || inviteRoomCode !== null) {
    return {
      shouldShowIntro: false,
      allowSkipAfterMs: null,
      inviteRoomCode,
      autostart,
    };
  }

  return {
    shouldShowIntro: true,
    allowSkipAfterMs: introSeen ? INTRO_REPEAT_SKIP_DELAY_MS : null,
    inviteRoomCode: null,
    autostart: false,
  };
}
