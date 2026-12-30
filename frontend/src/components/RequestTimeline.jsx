import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Clock, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';

const LIFECYCLE_STEPS = [
  'SUBMITTED',
  'ASSIGNED',
  'ACCEPTED',
  'SCHEDULED',
  'COLLECTED',
  'PROCESSING',
  'COMPLETED',
];

export default function RequestTimeline({ currentStatus, history = [] }) {
  const [expanded, setExpanded] = useState(true);
  const isTerminalAlt = currentStatus === 'CANCELLED' || currentStatus === 'REJECTED';
  const currentIndex = LIFECYCLE_STEPS.indexOf(currentStatus);
  const progressPct =
    currentStatus === 'COMPLETED'
      ? 100
      : currentIndex >= 0
      ? (currentIndex / (LIFECYCLE_STEPS.length - 1)) * 100
      : 0;

  return (
    <div className="space-y-6">
      {/* Animated Lifecycle Stepper */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900">Collection Lifecycle</h4>
          <StatusBadge status={currentStatus} />
        </div>

        {isTerminalAlt ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-sm text-red-800"
          >
            <XCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>
              This request is currently marked as <strong>{currentStatus}</strong>. See the activity log below.
            </span>
          </motion.div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="relative min-w-[560px] pt-2">
              {/* Background Line + Animated Progress Line */}
              <div className="absolute left-6 right-6 top-6 h-1 rounded-full bg-slate-200">
                <motion.div
                  className="h-full rounded-full bg-forest-700"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>

              <div className="relative flex items-center justify-between">
                {LIFECYCLE_STEPS.map((step, idx) => {
                  const isDone =
                    currentIndex > idx ||
                    (currentStatus === 'COMPLETED' && idx === LIFECYCLE_STEPS.length - 1);
                  const isCurrent = currentIndex === idx && currentStatus !== 'COMPLETED';

                  return (
                    <div key={step} className="flex flex-col items-center text-center">
                      <div className="relative flex items-center justify-center">
                        {isCurrent && (
                          <span className="animate-pulse-ring absolute inset-[-4px] rounded-full border-2 border-emerald-500 bg-emerald-400/20" />
                        )}
                        <motion.div
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.3, delay: idx * 0.05 }}
                          className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                            isDone
                              ? 'border-forest-700 bg-forest-700 text-white'
                              : isCurrent
                              ? 'border-emerald-500 bg-white text-forest-700 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          {isDone ? (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                            >
                              <Check className="h-4 w-4" />
                            </motion.div>
                          ) : (
                            idx + 1
                          )}
                        </motion.div>
                      </div>
                      <span
                        className={`mt-2 text-[11px] font-semibold ${
                          isDone || isCurrent ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Activity Updates */}
      {history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/50">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-slate-800"
          >
            <span>Request Activity Updates ({history.length})</span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden border-t border-slate-200 px-4 py-4"
              >
                <ol className="relative ml-2.5 space-y-4 border-l border-slate-300 pl-5">
                  {history.map((entry, idx) => (
                    <motion.li
                      key={entry.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.04 }}
                      className="relative"
                    >
                      <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 ring-4 ring-white">
                        <Clock className="h-2.5 w-2.5 text-forest-700" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {entry.previous_status && (
                          <>
                            <StatusBadge status={entry.previous_status} />
                            <span className="text-xs text-slate-400">→</span>
                          </>
                        )}
                        <StatusBadge status={entry.new_status} />
                        <span className="text-xs text-slate-500">
                          {new Date(entry.created_at).toLocaleString()}
                        </span>
                      </div>
                      {entry.remarks && <p className="mt-1 text-sm text-slate-700">{entry.remarks}</p>}
                      <p className="mt-0.5 text-xs text-slate-400">
                        Updated by {entry.updated_by_name} ({entry.updated_by_role})
                      </p>
                    </motion.li>
                  ))}
                </ol>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
