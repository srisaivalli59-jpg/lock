export const RESUME_COUNTDOWN_STEP_MS = 400;
export const RESUME_COUNTDOWN_TOTAL_MS = RESUME_COUNTDOWN_STEP_MS * 3;

export type ResumeCountdownValue = 3 | 2 | 1 | null;

export function getResumeCountdownValue(elapsedMs: number): ResumeCountdownValue {
  if (elapsedMs < 0 || elapsedMs >= RESUME_COUNTDOWN_TOTAL_MS) {
    return null;
  }
  if (elapsedMs < RESUME_COUNTDOWN_STEP_MS) {
    return 3;
  }
  if (elapsedMs < RESUME_COUNTDOWN_STEP_MS * 2) {
    return 2;
  }
  return 1;
}

export type ShellScreen = 'title' | 'local_playing' | 'online_lobby' | 'online_playing';

export type HardwareBackAction =
  | 'close_custom_topic'
  | 'close_how_to_play'
  | 'close_stamp_book'
  | 'close_setup_sheet'
  | 'pause_local_match'
  | 'leave_online_lobby'
  | 'leave_online_match'
  | 'noop';

export interface HardwareBackContext {
  howToPlayOpen: boolean;
  stampBookOpen: boolean;
  customTopicOpen: boolean;
  setupSheetOpen: boolean;
  screen: ShellScreen;
  localPaused: boolean;
  isRevealModalOpen: boolean;
}

/**
 * Resolves hardware / browser Back button behavior in priority order so overlays,
 * sheets, and active matches intercept Back instead of exiting the shell abruptly.
 */
export function resolveHardwareBackAction(ctx: HardwareBackContext): HardwareBackAction {
  if (ctx.customTopicOpen) return 'close_custom_topic';
  if (ctx.howToPlayOpen) return 'close_how_to_play';
  if (ctx.stampBookOpen) return 'close_stamp_book';
  if (ctx.setupSheetOpen) return 'close_setup_sheet';

  if (ctx.screen === 'local_playing') {
    if (!ctx.localPaused && !ctx.isRevealModalOpen) {
      return 'pause_local_match';
    }
    return 'noop';
  }

  if (ctx.screen === 'online_lobby') {
    return 'leave_online_lobby';
  }

  if (ctx.screen === 'online_playing') {
    if (!ctx.isRevealModalOpen) {
      return 'leave_online_match';
    }
    return 'noop';
  }

  return 'noop';
}
