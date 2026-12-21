interface MatchVsTitleProps {
  matchTitle: string;
  playerName?: string;
  opponentName?: string;
  className?: string;
}

/**
 * Splits a match title like "鳳栖對戰RongViet_88" into distinct left/right names
 * separated by a high-contrast crimson "VS" emblem so both names read clearly at a glance.
 */
export function MatchVsTitle({
  matchTitle,
  playerName,
  opponentName,
  className = 'text-[14.5px]',
}: MatchVsTitleProps) {
  let left = '';
  let right = '';

  const splitMatch = matchTitle.match(/^(.+?)\s*(?:對戰|对战|vs\.?|VS)\s*(.+)$/);
  if (splitMatch) {
    left = splitMatch[1].trim();
    right = splitMatch[2].trim();
  } else if (playerName && opponentName) {
    left = playerName.trim();
    right = opponentName.trim();
  }

  if (!left || !right) {
    return (
      <span className={`font-title font-bold text-ink truncate ${className}`}>
        {matchTitle}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-baseline gap-1.5 min-w-0 max-w-full font-title leading-snug ${className}`}>
      <span className="font-bold text-[#221406] truncate">{left}</span>
      <span
        className="font-serif italic font-extrabold text-[#C42B25] tracking-[0.06em] text-[0.86em] shrink-0 drop-shadow-[0_1px_0_rgba(255,248,236,0.9)]"
        aria-label="VS"
      >
        VS
      </span>
      <span className="font-bold text-[#7A4E16] truncate">{right}</span>
    </span>
  );
}
