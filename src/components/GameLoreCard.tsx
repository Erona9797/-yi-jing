import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  localizeLoreText,
  pickGameLoreEntry,
  type GameLoreEntry,
  type LoreContext,
} from '../data/gameLore';
import type { GameType } from '../types';

interface GameLoreBannerProps {
  gameType?: GameType;
  context?: LoreContext;
  /** Change this key whenever a modal re-opens to pick a fresh one-liner for the new session. */
  refreshKey?: string | number | boolean;
  /** Visual surface matching light parchment modals or dark obsidian splash. */
  variant?: 'parchment' | 'obsidian' | 'inline';
  className?: string;
}

/**
 * Passive, non-interactive single-sentence lore/motto banner strictly matched to the user's
 * current moment (origin & rule trivia while waiting; comeback/victory/draw sayings post-match).
 */
export function GameLoreCard({
  gameType,
  context = 'waiting',
  refreshKey,
  variant = 'parchment',
  className = '',
}: GameLoreBannerProps) {
  const { i18n } = useTranslation();
  const [entry, setEntry] = useState<GameLoreEntry>(() =>
    pickGameLoreEntry({ gameType, context })
  );

  useEffect(() => {
    setEntry((prev) =>
      pickGameLoreEntry({
        gameType,
        context,
        excludeId: prev?.id,
      })
    );
  }, [gameType, context, refreshKey]);

  const text = localizeLoreText(entry, i18n.language);

  if (variant === 'inline') {
    return (
      <p
        className={`font-serif italic text-ink-2 leading-relaxed text-center ${className}`}
        style={{ fontSize: 'clamp(0.78rem, 2.8vw, 0.88rem)' }}
      >
        {text}
      </p>
    );
  }

  const isObsidian = variant === 'obsidian';

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2 text-left ${
        isObsidian
          ? 'bg-white/[0.06] border-[#DFB662]/28 text-[#F2E3C4]'
          : 'bg-[#FBF4E4]/90 border-[#D4AE6A]/60 text-[#4B3620]'
      } ${className}`}
    >
      <span
        className={`material-symbols-outlined text-[16px] leading-snug shrink-0 mt-[1px] ${
          isObsidian ? 'text-[#E9C479]' : 'text-[#9A6820]'
        }`}
        aria-hidden="true"
      >
        {context === 'waiting' ? 'auto_stories' : 'format_quote'}
      </span>
      <p
        className="font-body leading-relaxed min-w-0"
        style={{ fontSize: 'clamp(0.74rem, 2.6vw, 0.82rem)' }}
      >
        {text}
      </p>
    </div>
  );
}
