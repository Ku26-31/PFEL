import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { KaggleTier } from '../types/kagglearn';

export interface TierTheme {
  label: KaggleTier;
  range: string;
  primary: string;
  secondary: string;
  surface: string;
  border: string;
  text: string;
  ring: string;
}

export const KAGGLE_TIER_THEMES: Record<KaggleTier, TierTheme> = {
  Grandmaster: {
    label: 'Grandmaster',
    range: '90–100%',
    primary: '#F59E0B',
    secondary: '#D97706',
    surface: '#FFFBEB',
    border: '#FCD34D',
    text: '#92400E',
    ring: '#FEF3C7',
  },
  Master: {
    label: 'Master',
    range: '75–89%',
    primary: '#7C3AED',
    secondary: '#8B5CF6',
    surface: '#F5F3FF',
    border: '#C4B5FD',
    text: '#5B21B6',
    ring: '#EDE9FE',
  },
  Expert: {
    label: 'Expert',
    range: '60–74%',
    primary: '#1D4ED8',
    secondary: '#3B82F6',
    surface: '#EFF6FF',
    border: '#93C5FD',
    text: '#1E40AF',
    ring: '#DBEAFE',
  },
  Contributor: {
    label: 'Contributor',
    range: '40–59%',
    primary: '#059669',
    secondary: '#10B981',
    surface: '#ECFDF5',
    border: '#6EE7B7',
    text: '#065F46',
    ring: '#D1FAE5',
  },
  Novice: {
    label: 'Novice',
    range: '0–39%',
    primary: '#64748B',
    secondary: '#94A3B8',
    surface: '#F8FAFC',
    border: '#CBD5E1',
    text: '#334155',
    ring: '#F1F5F9',
  },
};

function TierOctagonSvg({
  tier,
  sizePx,
}: {
  tier: KaggleTier;
  sizePx: number;
}) {
  const theme = KAGGLE_TIER_THEMES[tier];
  const gradId = `kaggle-tier-${tier.toLowerCase()}-${sizePx}`;
  const dotCount =
    tier === 'Grandmaster'
      ? 5
      : tier === 'Master'
        ? 4
        : tier === 'Expert'
          ? 3
          : tier === 'Contributor'
            ? 2
            : 1;

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.secondary} />
          <stop offset="100%" stopColor={theme.primary} />
        </linearGradient>
      </defs>
      {/* Metallic outer octagon */}
      <polygon
        points="13,3 27,3 37,13 37,27 27,37 13,37 3,27 3,13"
        fill={`url(#${gradId})`}
        stroke={theme.primary}
        strokeWidth="1.5"
      />
      {/* Inner faceted bezel */}
      <polygon
        points="14.5,6.5 25.5,6.5 33.5,14.5 33.5,25.5 25.5,33.5 14.5,33.5 6.5,25.5 6.5,14.5"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Tier insignia mark */}
      <circle cx="20" cy="18" r="5" fill="#FFFFFF" fillOpacity="0.92" />
      <circle cx="20" cy="18" r="2.2" fill={theme.primary} />
      {/* Rank pips */}
      {Array.from({ length: dotCount }).map((_, idx) => {
        const startX = 20 - ((dotCount - 1) * 4.2) / 2;
        return (
          <circle
            key={idx}
            cx={startX + idx * 4.2}
            cy="28"
            r="1.35"
            fill="#FFFFFF"
            fillOpacity="0.95"
          />
        );
      })}
    </svg>
  );
}

interface KaggleTierBadgeProps {
  tier: KaggleTier;
  scorePercent?: number | null;
  size?: 'xs' | 'sm' | 'lg';
  animateReveal?: boolean;
  subtitle?: string;
}

export function KaggleTierBadge({
  tier,
  scorePercent,
  size = 'sm',
  animateReveal = false,
  subtitle,
}: KaggleTierBadgeProps) {
  const theme = KAGGLE_TIER_THEMES[tier];

  if (size === 'xs') {
    return (
      <span
        title={`${tier}${scorePercent != null ? ` (${scorePercent}%)` : ''}`}
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-medium leading-none whitespace-nowrap"
      >
        <TierOctagonSvg tier={tier} sizePx={13} />
        <span>{tier}</span>
        {scorePercent != null && (
          <span className="font-mono text-[10px] opacity-80 tabular-nums">{scorePercent}%</span>
        )}
      </span>
    );
  }

  if (size === 'sm') {
    return (
      <span
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium whitespace-nowrap"
      >
        <TierOctagonSvg tier={tier} sizePx={16} />
        <span>{tier}</span>
        {scorePercent != null && (
          <span className="font-mono text-[11px] tabular-nums opacity-85">{scorePercent}%</span>
        )}
      </span>
    );
  }

  return (
    <motion.div
      initial={animateReveal ? { opacity: 0, scale: 0.86 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
      }}
      className="relative overflow-hidden inline-flex items-center gap-3.5 px-4 py-3 rounded-md border"
    >
      {animateReveal && (
        <span
          aria-hidden="true"
          className="badge-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />
      )}
      <TierOctagonSvg tier={tier} sizePx={42} />
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: theme.text }}>
          Kaggle Tier Earned
        </p>
        <p className="text-base font-semibold leading-tight" style={{ color: theme.text }}>
          {tier}
        </p>
        <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
          {subtitle || `${theme.range} proficiency band`}
        </p>
      </div>
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  suffix = '',
  durationMs = 550,
}: {
  value: number;
  suffix?: string;
  durationMs?: number;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplay(value);
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    let frameId = 0;
    const start = performance.now();
    const from = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value, durationMs]);

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}
