import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MaskingTapeSvg, PaperClipSvg } from './Doodles';

interface HowToPlayModalProps {
  open: boolean;
  reducedMotion?: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, reducedMotion = false, onClose }: HowToPlayModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="how-to-play-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.12 : 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={
              reducedMotion
                ? { duration: 0.12 }
                : { duration: 0.23, ease: [0.22, 1, 0.36, 1] }
            }
            className="sticky-note smooth-touch-scroll relative w-full max-w-lg p-5 sm:p-6 text-stone-900 max-h-[92dvh] overflow-y-auto"
          >
            <MaskingTapeSvg className="w-20 h-6 absolute -top-3 left-1/2 -translate-x-1/2" />
            <PaperClipSvg className="w-6 h-10 absolute -top-4 right-5 pointer-events-none" />

        <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-stone-800/30 pb-3">
          <div>
            <h2 id="how-to-play-title" className="font-ui font-bold tracking-tight text-xl sm:text-2xl text-stone-900">
              How to Play (30s)
            </h2>
            <p className="font-hand font-medium text-xs sm:text-sm text-stone-700 mt-0.5">
              Classic 16 Parchi Thap — collect 4 matching chits and slap first!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Play"
            className="pencil-btn font-ui font-bold tracking-tight px-3 py-1.5 text-sm min-h-[40px] min-w-[40px] whitespace-nowrap shrink-0"
          >
            Skip
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 font-ui text-sm sm:text-[15px] leading-snug text-stone-900 list-decimal pl-5">
          <li>
            <strong>Collect 4 of a kind:</strong> There are 16 folded chits total (4 copies of 4 items). Pass 1 unwanted chit clockwise each turn — or queue 1 before the <span className="font-mono font-semibold">2.0s</span> stopwatch hits zero in Rush mode.
          </li>
          <li>
            <strong>Smash LOCK! first:</strong> The moment you hold 4 matching chits, hit the big <strong>LOCK!</strong> button (or press <kbd className="rounded-lg font-mono border border-stone-800 bg-white px-1.5 text-xs">Space</kbd>). Everyone else races to hit <strong>SLAP NOW!</strong>
          </li>
          <li>
            <strong>Watch the bluff &amp; penalties:</strong> Hitting LOCK! without 4 matches stamps <strong>FALSE LOCK! -300</strong>. Use <strong>FAKE LOCK!</strong> (2 per round, 6s cooldown) to trick rivals into panicking for <strong>BAITED! -300</strong>.
          </li>
          <li>
            <strong>Anti-Stuck Rules:</strong> You can&apos;t pass back the exact item you just received unless you already hold 3 of another item. After 3 stalled rotations, <strong>TABLE SHAKE!</strong> swaps opposite seats automatically.
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-stone-800/30 pt-3">
          <div className="space-y-1">
            <div className="font-mono text-xs font-medium text-stone-700">
              1st +1,000 · 2nd +800 · 3rd +600 · 4th +400
            </div>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="rules-privacy-link"
              className="inline-block font-ui text-xs font-bold text-stone-700 underline decoration-stone-400 hover:text-stone-950"
            >
              Privacy Policy
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pencil-btn-ink font-ui font-bold uppercase tracking-tight px-5 py-2.5 text-sm sm:text-base min-h-[44px] whitespace-nowrap shrink-0"
          >
            Got It!
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
