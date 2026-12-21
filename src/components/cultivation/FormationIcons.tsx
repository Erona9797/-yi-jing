import type { FormationId } from './puzzlesData';

interface FormationIconProps {
  id: FormationId;
  className?: string;
}

/**
 * Minimalist geometric Gold & Royal Blue SVG emblems for the 6 formations
 * in the Cultivation Pavilion (潛修閣) lobby cards.
 */
export function FormationIcon({ id, className = 'w-11 h-11' }: FormationIconProps) {
  switch (id) {
    case 'sudoku':
      // 佈陣 — Geometric 3×2 tactical grid with golden focal quadrants
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="6" stroke="#E5BC64" strokeWidth="2" />
          <line x1="18" y1="6" x2="18" y2="42" stroke="#5A7BB0" strokeWidth="1.4" />
          <line x1="30" y1="6" x2="30" y2="42" stroke="#5A7BB0" strokeWidth="1.4" />
          <line x1="6" y1="24" x2="42" y2="24" stroke="#E5BC64" strokeWidth="1.8" />
          <rect x="9" y="9" width="6" height="12" rx="1.5" fill="#E5BC64" opacity="0.9" />
          <rect x="33" y="27" width="6" height="12" rx="1.5" fill="#E5BC64" opacity="0.9" />
          <circle cx="24" cy="15" r="2.2" fill="#8FB3EA" />
          <circle cx="12" cy="33" r="2.2" fill="#8FB3EA" />
        </svg>
      );

    case 'lightsOut':
      // 孔明燈 — 4-quadrant luminous lantern diamond
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="8" width="13" height="13" rx="3" fill="#E5BC64" />
          <rect x="27" y="8" width="13" height="13" rx="3" stroke="#5A7BB0" strokeWidth="1.8" fill="#14294D" />
          <rect x="8" y="27" width="13" height="13" rx="3" stroke="#5A7BB0" strokeWidth="1.8" fill="#14294D" />
          <rect x="27" y="27" width="13" height="13" rx="3" fill="#E5BC64" />
          <path d="M24 14 L27 24 L24 34 L21 24 Z" fill="#FFF2C6" opacity="0.85" />
        </svg>
      );

    case 'nonogram':
      // 河圖推演 — Star-pixel constellation matrix
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <line x1="14" y1="8" x2="14" y2="11" stroke="#8FB3EA" strokeWidth="2" strokeLinecap="round" />
          <line x1="24" y1="8" x2="24" y2="11" stroke="#E5BC64" strokeWidth="2" strokeLinecap="round" />
          <line x1="34" y1="8" x2="34" y2="11" stroke="#8FB3EA" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="19" x2="11" y2="19" stroke="#8FB3EA" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="29" x2="11" y2="29" stroke="#E5BC64" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="38" x2="11" y2="38" stroke="#8FB3EA" strokeWidth="2" strokeLinecap="round" />
          <rect x="14" y="15" width="7" height="7" rx="1.5" fill="#18325C" stroke="#5A7BB0" strokeWidth="1.2" />
          <rect x="23" y="15" width="7" height="7" rx="1.5" fill="#E5BC64" />
          <rect x="32" y="15" width="7" height="7" rx="1.5" fill="#18325C" stroke="#5A7BB0" strokeWidth="1.2" />
          <rect x="14" y="24" width="7" height="7" rx="1.5" fill="#E5BC64" />
          <rect x="23" y="24" width="7" height="7" rx="1.5" fill="#FFF0BF" />
          <rect x="32" y="24" width="7" height="7" rx="1.5" fill="#E5BC64" />
          <rect x="14" y="33" width="7" height="7" rx="1.5" fill="#18325C" stroke="#5A7BB0" strokeWidth="1.2" />
          <rect x="23" y="33" width="7" height="7" rx="1.5" fill="#E5BC64" />
          <rect x="32" y="33" width="7" height="7" rx="1.5" fill="#18325C" stroke="#5A7BB0" strokeWidth="1.2" />
        </svg>
      );

    case 'hashi':
      // 八卦連星 — Connected celestial star nodes with single & double bridges
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <line x1="13" y1="12" x2="35" y2="12" stroke="#E5BC64" strokeWidth="1.6" />
          <line x1="13" y1="16" x2="35" y2="16" stroke="#E5BC64" strokeWidth="1.6" />
          <line x1="13" y1="14" x2="13" y2="35" stroke="#8FB3EA" strokeWidth="2" />
          <line x1="35" y1="14" x2="35" y2="35" stroke="#E5BC64" strokeWidth="2" />
          <line x1="13" y1="35" x2="35" y2="35" stroke="#8FB3EA" strokeWidth="1.6" />
          <circle cx="13" cy="14" r="5.5" fill="#0F2142" stroke="#E5BC64" strokeWidth="2" />
          <circle cx="35" cy="14" r="5.5" fill="#E5BC64" />
          <circle cx="13" cy="35" r="5.5" fill="#0F2142" stroke="#8FB3EA" strokeWidth="2" />
          <circle cx="35" cy="35" r="5.5" fill="#0F2142" stroke="#E5BC64" strokeWidth="2" />
        </svg>
      );

    case 'futoshiki':
      // 五行歸位 — Balanced squares joined by golden inequality chevrons
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="8" width="13" height="13" rx="3" fill="#14294D" stroke="#6E92C9" strokeWidth="1.8" />
          <rect x="29" y="8" width="13" height="13" rx="3" fill="#E5BC64" />
          <rect x="6" y="29" width="13" height="13" rx="3" fill="#E5BC64" />
          <rect x="29" y="29" width="13" height="13" rx="3" fill="#14294D" stroke="#6E92C9" strokeWidth="1.8" />
          <path d="M22.5 11.5 L26 14.5 L22.5 17.5" stroke="#F4D58D" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.5 23 L12.5 26.5 L15.5 23" stroke="#F4D58D" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25.5 32.5 L22 35.5 L25.5 38.5" stroke="#8FB3EA" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'klotski':
      // 乾坤挪移 — Sliding imperial commander block toward bottom exit gate
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="7" y="6" width="34" height="36" rx="5" stroke="#5A7BB0" strokeWidth="1.8" />
          <rect x="11" y="10" width="15" height="15" rx="3" fill="#E5BC64" />
          <path d="M18.5 14 L22 17.5 L18.5 21 L15 17.5 Z" fill="#102140" />
          <rect x="29" y="10" width="8" height="15" rx="2.5" fill="#1B3868" stroke="#7B9ED4" strokeWidth="1.4" />
          <rect x="11" y="28" width="15" height="7" rx="2.5" fill="#1B3868" stroke="#7B9ED4" strokeWidth="1.4" />
          <rect x="29" y="28" width="8" height="7" rx="2.5" fill="#14294D" stroke="#5A7BB0" strokeWidth="1.4" />
          <line x1="17" y1="42" x2="31" y2="42" stroke="#F4D58D" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}
