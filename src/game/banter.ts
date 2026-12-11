import type { BotPersona } from './types';

export type BanterContext =
  | 'baited'
  | 'bluffing'
  | 'bluff_success'
  | 'bluff_failed'
  | 'close_loss'
  | 'win_streak'
  | 'locked'
  | 'speed_up'
  | 'idle_pass';

export type BotBanterPools = Record<BanterContext, readonly string[]>;

/**
 * Rich Indian-classroom contextual banter pools for each classmate bot.
 * Every bot has 18+ distinct short speech-bubble lines across game contexts.
 */
export const CLASSMATE_BANTER_POOLS: Record<BotPersona, BotBanterPools> = {
  speedy: {
    baited: ['Oye cheating!', 'Arre yaar, baited!', 'Kya trap tha!'],
    bluffing: ['THAP?! 😏', 'Haath hatao!', 'Pakka lock?'],
    bluff_success: ['Haha gotcha!', 'Too slow!'],
    bluff_failed: ['Oops, fake tha!', 'Slip ho gaya!'],
    close_loss: ['Almost had it!', 'Ek second bas!', 'Next round mera!'],
    win_streak: ['Full speed mode!', 'Backbench power!'],
    locked: ['THAP! First!', 'Lightning fast!'],
    speed_up: ['Bell bajne wali hai!', 'Tez pass karo!'],
    idle_pass: ['Jaldi jaldi!', 'Sus! 👀', 'Chit udhao!'],
  },
  bluffer: {
    baited: ['Nice try! 😤', 'Wait — really?!', 'Not fair!'],
    bluffing: ['THAP?! 😏', 'Watch closely...', 'Ready or not!'],
    bluff_success: ['Gotcha! 😜', 'Fell right in!', 'Mind games!'],
    bluff_failed: ['Okay okay, bluff!', 'Busted! 😅'],
    close_loss: ['So close!', 'Almost had it!', 'Oye cheating!'],
    win_streak: ['Queen of bluffs!', 'Backbench power!'],
    locked: ['THAP! Easy!', 'Locked & loaded!'],
    speed_up: ['Bell bajne wali hai!', 'Time kam hai!'],
    idle_pass: ['Sus! 👀', 'Hmm... interesting', 'Teacher dekh rahi hai!'],
  },
  calm: {
    baited: ['Wait, what?!', 'Nice try!', 'Okay, good bait.'],
    bluffing: ['Maybe THAP?', 'Just checking...'],
    bluff_success: ['Calculated. 😌', 'Too jumpy!'],
    bluff_failed: ['Worth a shot.', 'Back to focus.'],
    close_loss: ['Almost had it!', 'Too slow!', 'Good hand.'],
    win_streak: ['Steady wins.', 'Backbench power!'],
    locked: ['THAP! Clean.', 'Four of a kind.'],
    speed_up: ['Bell bajne wali hai!', 'Pace up!'],
    idle_pass: ['Stay cool.', 'Sus!', 'Nice try!', 'Reading the desk...'],
  },
};

/** Returns all unique banter lines available for a given bot persona. */
export function getAllBanterLinesForPersona(persona: BotPersona): string[] {
  const pool = CLASSMATE_BANTER_POOLS[persona];
  const unique = new Set<string>();
  for (const lines of Object.values(pool)) {
    for (const line of lines) {
      unique.add(line);
    }
  }
  return Array.from(unique);
}

/**
 * Stateful non-repeating banter rotator per (persona, context) so speech bubbles
 * never repeat the exact same phrase back-to-back.
 */
export class BanterRotator {
  private readonly queues = new Map<string, string[]>();
  private readonly lastPicked = new Map<string, string>();

  public next(
    persona: BotPersona | undefined,
    context: BanterContext,
    rng: () => number = Math.random
  ): string {
    const resolvedPersona: BotPersona = persona ?? 'speedy';
    const lines = CLASSMATE_BANTER_POOLS[resolvedPersona][context];
    if (!lines || lines.length === 0) return 'Sus!';
    if (lines.length === 1) return lines[0];

    const key = `${resolvedPersona}:${context}`;
    let queue = this.queues.get(key);
    if (!queue || queue.length === 0) {
      queue = [...lines];
      // Fisher-Yates shuffle
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = queue[i];
        queue[i] = queue[j];
        queue[j] = tmp;
      }
      // Guarantee first element of new cycle doesn't repeat the previous cycle's last line
      const prev = this.lastPicked.get(key);
      if (prev && queue.length > 1 && queue[0] === prev) {
        const swapIdx = 1 + Math.floor(rng() * (queue.length - 1));
        const tmp = queue[0];
        queue[0] = queue[swapIdx];
        queue[swapIdx] = tmp;
      }
      this.queues.set(key, queue);
    }

    const picked = queue.shift()!;
    this.lastPicked.set(key, picked);
    return picked;
  }

  public pick(
    persona: BotPersona | 'cautious' | undefined,
    contextOrAlias:
      | BanterContext
      | 'bluff_lunge'
      | 'baited_rival'
      | 'false_lock'
      | 'lock_called'
      | 'table_shake'
      | 'passing',
    rng: () => number = Math.random
  ): string {
    const resolvedPersona: BotPersona =
      persona === 'cautious' ? 'calm' : persona ?? 'speedy';
    const contextMap: Record<string, BanterContext> = {
      bluff_lunge: 'bluffing',
      baited_rival: 'bluff_success',
      false_lock: 'close_loss',
      lock_called: 'locked',
      table_shake: 'speed_up',
      passing: 'idle_pass',
    };
    const resolvedContext: BanterContext =
      (contextMap[contextOrAlias] as BanterContext | undefined) ??
      (contextOrAlias as BanterContext);
    return this.next(resolvedPersona, resolvedContext, rng);
  }

  public reset(): void {
    this.queues.clear();
    this.lastPicked.clear();
  }
}
