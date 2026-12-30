import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const INTRO_SESSION_KEY = 'ecocycle_intro_seen_v1';

/**
 * Cinematic Intro Overlay (< 1.4s) for first-time visitors per session.
 * Rotating electronic components (chip, battery cell, circuit arc) assemble into
 * the EcoCycle recycling emblem before revealing the landing page with a smooth mask wipe.
 */
export default function CinematicIntro({ onComplete }) {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return false;
    return !sessionStorage.getItem(INTRO_SESSION_KEY);
  });

  const finish = () => {
    sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    setVisible(false);
    onComplete?.();
  };

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(finish, 1350);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="ecocycle-intro"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{
            clipPath: 'inset(0% 0% 100% 0%)',
            transition: { duration: 0.55, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#07130E] text-[#F1F5EB]"
        >
          <div className="bg-grain pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#B6F36B]/10 blur-[100px]" />

          <div className="relative flex flex-col items-center">
            {/* Assembling Electronic Components -> Recycling Emblem */}
            <div className="relative h-28 w-28 flex items-center justify-center">
              {/* Outer PCB Ring */}
              <motion.svg
                viewBox="0 0 120 120"
                className="absolute inset-0 h-full w-full"
                initial={{ rotate: -90, scale: 0.7, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="1.5"
                  strokeDasharray="10 6"
                />
                <circle cx="60" cy="8" r="3" fill="#B6F36B" />
                <circle cx="112" cy="60" r="3" fill="#B6F36B" />
                <circle cx="60" cy="112" r="3" fill="#B6F36B" />
                <circle cx="8" cy="60" r="3" fill="#B6F36B" />
              </motion.svg>

              {/* Top-left microchip fragment */}
              <motion.div
                initial={{ x: -34, y: -28, rotate: -35, opacity: 0 }}
                animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute"
              >
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <path
                    d="M40 12 L53 26 L45 26 L45 36 L35 36 L35 26 L27 26 Z"
                    fill="#B6F36B"
                  />
                </svg>
              </motion.div>

              {/* Bottom-left battery / node fragment */}
              <motion.div
                initial={{ x: -36, y: 30, rotate: 40, opacity: 0 }}
                animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="absolute"
              >
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <path
                    d="M16 54 L22 36 L29 41 L37 32 L42 39 L34 48 L41 53 Z"
                    fill="#16A34A"
                  />
                </svg>
              </motion.div>

              {/* Bottom-right circuit arc fragment */}
              <motion.div
                initial={{ x: 36, y: 30, rotate: -40, opacity: 0 }}
                animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="absolute"
              >
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <path
                    d="M64 54 L44 58 L47 50 L38 45 L44 37 L53 42 L56 35 Z"
                    fill="#F1F5EB"
                  />
                </svg>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.35 }}
              className="mt-5 text-center"
            >
              <span className="font-display text-2xl font-bold tracking-tight text-[#F1F5EB]">
                Eco<span className="text-[#B6F36B]">Cycle</span>
              </span>
              <p className="mt-1 text-[11px] uppercase tracking-[0.28em] text-[#F1F5EB]/60">
                Circular E-Waste Intelligence
              </p>
            </motion.div>
          </div>

          <button
            type="button"
            onClick={finish}
            className="absolute bottom-8 right-8 rounded-full border border-[#F1F5EB]/20 bg-[#10291D]/70 px-4 py-1.5 text-xs font-medium text-[#F1F5EB]/80 backdrop-blur-md transition-colors hover:border-[#B6F36B] hover:text-[#B6F36B]"
          >
            Skip Intro →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
