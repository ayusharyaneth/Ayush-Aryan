import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

/**
 * Sequential blur-dissolve transition inspired by ayushmaan.cv:
 * Outgoing view softens and recedes cleanly into the canvas before incoming
 * content sharpens into view, freeing compositor layers cleanly once settled.
 */
const EXIT_TRANSITION = { duration: 0.16, ease: [0.4, 0, 1, 1] };
const ENTER_TRANSITION = { duration: 0.28, ease: [0.22, 1, 0.36, 1] };
const REDUCED_TRANSITION = { duration: 0.01 };

export default function PageTransition({ routeKey, onExitComplete, children }) {
  const shouldReduceMotion = useReducedMotion();

  const initialVariant = shouldReduceMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 6, scale: 0.994, filter: 'blur(5px)' };

  const animateVariant = shouldReduceMotion
    ? { opacity: 1, transition: REDUCED_TRANSITION }
    : {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        transition: ENTER_TRANSITION,
        transitionEnd: { filter: 'none' }
      };

  const exitVariant = shouldReduceMotion
    ? { opacity: 0, transition: REDUCED_TRANSITION }
    : {
        opacity: 0,
        y: -4,
        scale: 0.994,
        filter: 'blur(4px)',
        transition: EXIT_TRANSITION
      };

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={onExitComplete}>
      <motion.div
        key={routeKey}
        className="page-transition-stage"
        initial={initialVariant}
        animate={animateVariant}
        exit={exitVariant}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
