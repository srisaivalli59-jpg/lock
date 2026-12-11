import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MAX_CUSTOM_ITEM_LENGTH, MAX_CUSTOM_TITLE_LENGTH, validateCustomTopic } from '../game/topics';
import type { Topic } from '../game/types';
import { MaskingTapeSvg, TopicIconSvg } from './Doodles';

interface CustomTopicModalProps {
  open: boolean;
  initialTopic?: Topic;
  reducedMotion?: boolean;
  onClose: () => void;
  onSave: (topic: Topic) => void;
}

export function CustomTopicModal({
  open,
  initialTopic,
  reducedMotion = false,
  onClose,
  onSave,
}: CustomTopicModalProps) {
  const [title, setTitle] = useState<string>(
    initialTopic?.isCustom ? initialTopic.title : ''
  );
  const [items, setItems] = useState<[string, string, string, string]>(
    initialTopic?.isCustom
      ? (initialTopic.items.map((it) => it.label) as [string, string, string, string])
      : ['', '', '', '']
  );
  const [titleError, setTitleError] = useState<string | undefined>();
  const [itemErrors, setItemErrors] = useState<[string | null, string | null, string | null, string | null]>([
    null,
    null,
    null,
    null,
  ]);

  useEffect(() => {
    if (!open) return;
    if (initialTopic?.isCustom) {
      setTitle(initialTopic.title);
      setItems(initialTopic.items.map((it) => it.label) as [string, string, string, string]);
    } else {
      setTitle('');
      setItems(['', '', '', '']);
    }
    setTitleError(undefined);
    setItemErrors([null, null, null, null]);
  }, [open, initialTopic]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleItemChange = (index: number, value: string) => {
    const next = [...items] as [string, string, string, string];
    next[index] = value;
    setItems(next);
    setItemErrors([null, null, null, null]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCustomTopic(title, items);
    setTitleError(res.titleError);
    setItemErrors(res.itemErrors);
    if (res.ok && res.topic) {
      onSave(res.topic);
      onClose();
    }
  };

  const previewAccents = ['#2563EB', '#DC2626', '#059669', '#D97706'];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="custom-topic-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.12 : 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-topic-heading"
          onClick={onClose}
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
            onClick={(e) => e.stopPropagation()}
            className="notebook-paper rounded-2xl smooth-touch-scroll relative w-full max-w-lg border-[3px] border-stone-900 shadow-[6px_6px_0_#1C1917] p-5 sm:p-6 pl-10 sm:pl-14 max-h-[92dvh] overflow-y-auto"
          >
            <MaskingTapeSvg className="w-20 h-6 absolute -top-3 left-1/2 -translate-x-1/2" />

        <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-stone-800/30 pb-2.5">
          <div>
            <h2 id="custom-topic-heading" className="font-ui font-bold tracking-tight text-xl sm:text-2xl text-stone-900">
              Custom Topic Builder
            </h2>
            <p className="font-hand text-xs text-stone-600">
              Saved on your device only for Vs. Bots &amp; Solo Speed-Run.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Custom Topic Builder"
            className="pencil-btn font-ui font-bold tracking-tight px-3 py-1 text-sm min-h-[40px] whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="custom-topic-title" className="font-ui text-sm sm:text-base font-bold tracking-tight text-stone-900">
                Topic Title
              </label>
              <span className="font-mono text-xs text-stone-500">
                {title.trim().length}/{MAX_CUSTOM_TITLE_LENGTH}
              </span>
            </div>
            <input
              id="custom-topic-title"
              type="text"
              value={title}
              maxLength={MAX_CUSTOM_TITLE_LENGTH + 4}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleError(undefined);
              }}
              placeholder="e.g. Bollywood Classics, Chai Snacks"
              className={`mt-1 w-full rounded-xl bg-white border-2 px-3 py-2 text-base text-stone-900 min-h-[44px] ${
                titleError ? 'border-red-600 bg-red-50/40' : 'border-stone-900'
              }`}
            />
            {titleError && (
              <p className="mt-1 text-sm font-bold text-red-700" role="alert">
                {titleError}
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="text-base font-bold text-stone-900">
              4 Chit Items <span className="font-normal text-sm text-stone-600">(max {MAX_CUSTOM_ITEM_LENGTH} chars each, unique)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map((val, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`custom-item-${idx}`}
                      className="text-sm font-bold text-stone-700"
                    >
                      Chit {idx + 1}
                    </label>
                    <span
                      className={`font-mono text-xs ${
                        val.trim().length > MAX_CUSTOM_ITEM_LENGTH ? 'text-red-700 font-bold' : 'text-stone-500'
                      }`}
                    >
                      {val.trim().length}/{MAX_CUSTOM_ITEM_LENGTH}
                    </span>
                  </div>
                  <input
                    id={`custom-item-${idx}`}
                    type="text"
                    value={val}
                    onChange={(e) => handleItemChange(idx, e.target.value)}
                    placeholder={`Item ${idx + 1}`}
                    className={`mt-1 w-full rounded-xl bg-white border-2 px-3 py-2 font-hand font-medium text-sm sm:text-base text-stone-900 min-h-[44px] ${
                      itemErrors[idx] ? 'border-red-600 bg-red-50/40' : 'border-stone-900'
                    }`}
                  />
                  {itemErrors[idx] && (
                    <p className="mt-0.5 text-xs font-bold text-red-700" role="alert">
                      {itemErrors[idx]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Live Folded Chit Preview */}
          <div className="pt-1">
            <div className="font-ui text-xs font-bold uppercase tracking-tight text-stone-600 mb-2">
              Folded Chit Preview
            </div>
            <div className="grid grid-cols-4 gap-2">
              {items.map((val, idx) => (
                <div
                  key={idx}
                  className="chit-paper chit-dog-ear rounded-xl flex flex-col items-center justify-between p-1.5 text-center h-[92px]"
                >
                  <TopicIconSvg
                    iconKey="custom-star"
                    color={previewAccents[idx]}
                    label={val.trim() || `Chit ${idx + 1}`}
                    className="w-12 h-12"
                  />
                  <span className="font-hand font-semibold text-[11px] sm:text-xs text-stone-900 truncate w-full">
                    {val.trim() || `Chit ${idx + 1}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t-2 border-dashed border-stone-800/25">
            <button
              type="button"
              onClick={onClose}
              className="pencil-btn font-ui font-bold tracking-tight px-4 py-2 text-sm sm:text-base min-h-[44px] whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="pencil-btn-ink font-ui font-bold uppercase tracking-tight px-5 py-2 text-sm sm:text-base min-h-[44px] whitespace-nowrap"
            >
              Use Custom Pack
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
