import type { CSSProperties, ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useBackHandler } from '../utils/mobileBackNav';

export const OVERLAY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const BACKDROP_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.22, ease: OVERLAY_EASE } },
  exit: { opacity: 0, transition: { duration: 0.17, ease: OVERLAY_EASE } },
};

export const CENTER_CARD_MOTION = {
  initial: { opacity: 0, y: 12, scale: 0.965 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.24, ease: OVERLAY_EASE },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.97,
    transition: { duration: 0.165, ease: OVERLAY_EASE },
  },
};

export const SHEET_CARD_MOTION = {
  initial: { opacity: 0, y: 24, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.26, ease: OVERLAY_EASE },
  },
  exit: {
    opacity: 0,
    y: 18,
    scale: 0.985,
    transition: { duration: 0.175, ease: OVERLAY_EASE },
  },
};

export const POPOVER_TOP_MOTION = {
  initial: { opacity: 0, y: -8, scale: 0.96 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.17, ease: OVERLAY_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.96,
    transition: { duration: 0.13, ease: OVERLAY_EASE },
  },
};

export const POPOVER_BOTTOM_MOTION = {
  initial: { opacity: 0, y: 8, scale: 0.96 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.17, ease: OVERLAY_EASE },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.96,
    transition: { duration: 0.13, ease: OVERLAY_EASE },
  },
};

export const BANNER_TOP_MOTION = {
  initial: { opacity: 0, y: -18, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.26, ease: OVERLAY_EASE },
  },
  exit: {
    opacity: 0,
    y: -14,
    scale: 0.97,
    transition: { duration: 0.19, ease: OVERLAY_EASE },
  },
};

export const TOAST_BOTTOM_MOTION = {
  initial: { opacity: 0, y: 14, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: OVERLAY_EASE },
  },
  exit: {
    opacity: 0,
    y: 10,
    scale: 0.97,
    transition: { duration: 0.17, ease: OVERLAY_EASE },
  },
};

interface AnimatedModalProps {
  open: boolean;
  onBackdropClick?: () => void;
  backdropClassName: string;
  cardClassName: string;
  scrollWrapperClassName?: string;
  variant?: 'center' | 'sheet';
  role?: 'dialog' | 'alertdialog';
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  children: ReactNode;
}

/**
 * Reusable modal container with smooth fade-in and fade-out transitions for both
 * the backdrop scrim and the elevated dialog/bottom-sheet surface.
 */
export function AnimatedModal({
  open,
  onBackdropClick,
  backdropClassName,
  cardClassName,
  scrollWrapperClassName,
  variant = 'center',
  role = 'dialog',
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  children,
}: AnimatedModalProps) {
  useBackHandler(open && Boolean(onBackdropClick), onBackdropClick);
  const cardMotion = variant === 'sheet' ? SHEET_CARD_MOTION : CENTER_CARD_MOTION;

  const cardNode = (
    <motion.div
      initial={cardMotion.initial}
      animate={cardMotion.animate}
      exit={cardMotion.exit}
      className={cardClassName}
      onClick={onBackdropClick ? (e) => e.stopPropagation() : undefined}
    >
      {children}
    </motion.div>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="animated-modal-backdrop"
          initial={BACKDROP_MOTION.initial}
          animate={BACKDROP_MOTION.animate}
          exit={BACKDROP_MOTION.exit}
          className={backdropClassName}
          role={role}
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          onClick={onBackdropClick}
        >
          {scrollWrapperClassName ? (
            <div className={scrollWrapperClassName}>{cardNode}</div>
          ) : (
            cardNode
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface AnimatedPopoverProps {
  open: boolean;
  direction?: 'up' | 'down';
  className: string;
  role?: string;
  ariaLabel?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Smooth fade + subtle directional scale popover for floating menus & quick-chat palettes.
 */
export function AnimatedPopover({
  open,
  direction = 'down',
  className,
  role,
  ariaLabel,
  style,
  children,
}: AnimatedPopoverProps) {
  const motionSpec = direction === 'up' ? POPOVER_BOTTOM_MOTION : POPOVER_TOP_MOTION;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="animated-popover"
          initial={motionSpec.initial}
          animate={motionSpec.animate}
          exit={motionSpec.exit}
          role={role}
          aria-label={ariaLabel}
          className={className}
          style={style}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
