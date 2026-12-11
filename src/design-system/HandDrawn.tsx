import React from 'react';
import { motion } from 'motion/react';

/**
 * Hand-drawn wobbly SVG border path inside a 200x100 viewBox.
 * Uses vectorEffect="non-scaling-stroke" so strokes stay crisp at any size.
 */
const WOBBLY_BOX_PATH =
  'M 18 3.2 C 62 1.8, 138 3.9, 182 2.9 C 193.8 2.8, 197.4 8.2, 197.1 20 C 198.2 44, 196.4 64, 197.2 80 C 197.6 92.2, 192.4 97.1, 180 96.9 C 134 98.2, 64 96.1, 20 97.2 C 7.6 97.4, 2.5 91.5, 2.8 79 C 1.9 56, 3.6 38, 2.9 20 C 2.6 8.4, 7.8 3.5, 18 3.2 Z';

const WOBBLY_CARD_PATH =
  'M 14 2.2 C 64 1.2, 136 2.8, 186 2.1 C 195.2 2.0, 198.1 5.6, 198.0 15 C 198.8 42, 197.4 64, 198.1 85 C 198.3 94.6, 194.6 98.0, 185 97.9 C 132 98.9, 68 97.2, 15 98.1 C 5.4 98.2, 1.9 94.2, 2.0 84 C 1.3 56, 2.6 38, 2.1 15 C 1.9 5.8, 5.4 2.4, 14 2.2 Z';

const WOBBLY_PILL_PATH =
  'M 22 3.5 C 68 1.6, 132 4.2, 178 3.0 C 192.8 2.7, 197.2 12.0, 197.0 49 C 197.6 86.0, 192.5 96.6, 178 96.8 C 130 98.5, 68 95.8, 22 97.0 C 7.4 97.4, 2.6 86.2, 2.9 50 C 2.4 13.8, 7.6 4.0, 22 3.5 Z';

interface WobblySurfaceProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'card' | 'soft-primary' | 'soft-secondary' | 'neutral';
  strokeWidth?: number;
  shape?: 'box' | 'card' | 'pill';
}

export function WobblySurface({
  children,
  className = '',
  variant = 'neutral',
  strokeWidth = 2.5,
  shape = 'card',
}: WobblySurfaceProps) {
  const path =
    shape === 'pill'
      ? WOBBLY_PILL_PATH
      : shape === 'box'
        ? WOBBLY_BOX_PATH
        : WOBBLY_CARD_PATH;

  const fillVar =
    variant === 'soft-primary'
      ? 'var(--nn-primary-soft)'
      : variant === 'soft-secondary'
        ? 'var(--nn-secondary-soft)'
        : 'var(--nn-surface)';

  const strokeVar =
    variant === 'soft-primary'
      ? 'var(--nn-primary-border)'
      : variant === 'soft-secondary'
        ? 'var(--nn-secondary-border)'
        : 'var(--nn-border)';

  return (
    <div className={`relative ${className}`}>
      <svg
        viewBox="0 0 200 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d={path}
          fill={fillVar}
          stroke={strokeVar}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

interface WobblyButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDragStart' | 'onDragEnd' | 'onDrag'
  > {
  tone?: 'primary' | 'secondary' | 'neutral';
  shape?: 'pill' | 'box';
  strokeWidth?: number;
}

export function WobblyButton({
  children,
  className = '',
  tone = 'primary',
  shape = 'pill',
  strokeWidth = 2.4,
  type = 'button',
  ...rest
}: WobblyButtonProps) {
  const fillVar =
    tone === 'primary'
      ? 'var(--nn-primary-bg)'
      : tone === 'secondary'
        ? 'var(--nn-secondary-bg)'
        : 'var(--nn-surface)';

  const strokeVar =
    tone === 'primary'
      ? 'var(--nn-primary-border)'
      : tone === 'secondary'
        ? 'var(--nn-secondary-border)'
        : 'var(--nn-border)';

  const inkVar =
    tone === 'primary'
      ? 'var(--nn-primary-ink)'
      : tone === 'secondary'
        ? 'var(--nn-secondary-ink)'
        : 'var(--nn-ink)';

  const path = shape === 'pill' ? WOBBLY_PILL_PATH : WOBBLY_BOX_PATH;

  return (
    <motion.button
      type={type}
      whileHover={{ scale: 1.03, rotate: -0.6 }}
      whileTap={{ scale: 0.95, rotate: 0.6 }}
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      style={{ color: inkVar }}
      className={`relative inline-flex items-center justify-center font-semibold select-none cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      <svg
        viewBox="0 0 200 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
      >
        <path
          d={path}
          fill={fillVar}
          stroke={strokeVar}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {children}
      </span>
    </motion.button>
  );
}

const STRIKE_PATHS = [
  'M 2 11 C 34 7.5, 68 12.2, 102 8.4 C 138 4.8, 172 6.8, 198 5.2',
  'M 1 9.5 C 40 12.4, 82 6.8, 124 8.6 C 156 10.1, 180 5.4, 199 6.8',
  'M 2 7.2 C 36 10.8, 76 9.8, 118 7.0 C 152 4.8, 176 8.2, 198 7.5',
];

/**
 * Hand-drawn wobbly strikethrough stroke that alternates between
 * the theme's two strike colors (e.g. pink & green).
 */
export function WobblyStrikethrough({
  colorIndex,
  variantIndex,
}: {
  colorIndex: number;
  variantIndex: number;
}) {
  const strokeColor =
    colorIndex % 2 === 0 ? 'var(--nn-strike-a)' : 'var(--nn-strike-b)';
  const path = STRIKE_PATHS[Math.abs(variantIndex) % STRIKE_PATHS.length];

  return (
    <svg
      viewBox="0 0 200 16"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-2 top-1/2 h-4 w-[calc(100%+16px)] -translate-y-1/2 overflow-visible"
    >
      <motion.path
        d={path}
        fill="none"
        stroke={strokeColor}
        strokeWidth="3.2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      />
    </svg>
  );
}

const WAVE_BARS = [
  { h: 36, path: 'M 6 4 C 4.5 22, 7.5 40, 6 60', dur: 0.9 },
  { h: 68, path: 'M 6 3 C 8.2 32, 4.0 66, 6.5 96', dur: 1.05 },
  { h: 46, path: 'M 6 4 C 4.0 24, 8.0 52, 5.5 76', dur: 0.85 },
  { h: 78, path: 'M 6 2 C 3.8 34, 8.5 68, 5.8 98', dur: 1.15 },
  { h: 42, path: 'M 6 4 C 7.8 24, 4.4 48, 6.2 72', dur: 0.95 },
  { h: 74, path: 'M 6 3 C 4.4 30, 7.6 64, 5.6 97', dur: 1.08 },
  { h: 50, path: 'M 6 4 C 8.0 26, 4.2 54, 6.4 80', dur: 0.88 },
  { h: 62, path: 'M 6 3 C 4.2 28, 7.8 58, 5.8 92', dur: 1.02 },
  { h: 38, path: 'M 6 4 C 7.4 20, 4.8 44, 6.0 64', dur: 0.92 },
];

/**
 * Hand-drawn wobbly voice waveform bars alternating theme strike colors.
 */
export function WobblyVoiceWave({ active = true }: { active?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-36 items-center justify-center gap-3 px-4"
    >
      {WAVE_BARS.map((bar, idx) => {
        const color =
          idx % 2 === 0 ? 'var(--nn-strike-a)' : 'var(--nn-strike-b)';
        return (
          <motion.svg
            key={idx}
            viewBox="0 0 12 100"
            style={{ height: `${bar.h * 1.45}px` }}
            className="w-3 overflow-visible"
            animate={
              active
                ? {
                    scaleY: [0.82, 1.18, 0.88, 1.1, 0.82],
                    rotate: [idx % 2 === 0 ? -1.5 : 1.5, idx % 2 === 0 ? 1.5 : -1.5],
                  }
                : { scaleY: 0.7 }
            }
            transition={{
              duration: bar.dur,
              repeat: active ? Infinity : 0,
              ease: 'easeInOut',
              delay: idx * 0.08,
            }}
          >
            <path
              d={bar.path}
              fill="none"
              stroke={color}
              strokeWidth="2.8"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </motion.svg>
        );
      })}
    </div>
  );
}
