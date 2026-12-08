import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

/**
 * Sequential exit-then-enter timing inspired by ayushmaan.cv:
 * Outgoing view dissolves cleanly before incoming content settles upward,
 * keeping persistent header/side/bottom navigation pinned with GPU-only props.
 */
const EXIT_TRANSITION = { duration: 0.15, ease: [0.4, 0, 1, 1] };
const ENTER_TRANSITION = { duration: 0.26, ease: [0.22, 1, 0.36, 1] };
const REDUCED_TRANSITION = { duration: 0.01 };

export default function PageTransition({ routeKey, onExitComplete, children }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={onExitComplete}>
      <motion.div
        key={routeKey}
        className="page-transition-stage"
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: shouldReduceMotion ? REDUCED_TRANSITION : ENTER_TRANSITION
        }}
        exit={{
          ...(shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }),
          transition: shouldReduceMotion ? REDUCED_TRANSITION : EXIT_TRANSITION
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
