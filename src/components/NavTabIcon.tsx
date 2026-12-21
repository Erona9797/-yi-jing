import { useId } from 'react';

export type NavIconId = 'lobby' | 'academy' | 'social' | 'profile' | 'settings' | 'admin';

interface NavTabIconProps {
  id: NavIconId;
  active?: boolean;
  className?: string;
}

/**
 * Custom classical board-game SVG icon set for the Imperial Chess Hall navigation.
 * Replaces generic gaming/controller icons with cohesive, crisp 24x24 chess-pavilion emblems.
 */
export function NavTabIcon({ id, active = false, className = 'w-[22px] h-[22px]' }: NavTabIconProps) {
  const uid = useId().replace(/:/g, '');
  const goldId = `nav-gold-${id}-${uid}`;
  const goldSoftId = `nav-gold-soft-${id}-${uid}`;

  const strokeColor = active ? `url(#${goldId})` : 'currentColor';
  const fillAccent = active ? `url(#${goldSoftId})` : 'none';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={goldId} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0BC" />
          <stop offset="48%" stopColor="#F1C76B" />
          <stop offset="100%" stopColor="#C48A2D" />
        </linearGradient>
        <linearGradient id={goldSoftId} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBE095" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#B87E24" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      {id === 'lobby' && (
        /* Classical Chess King & Checkered Plinth — unmistakable board-game hall emblem */
        <>
          {/* Crown cross finial */}
          <path
            d="M12 2.5V6.2M10.2 4.15H13.8"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* King crown & tapered royal body */}
          <path
            d="M8.1 7.6C7.5 6.8 8.3 5.8 9.4 6.15L12 7.05L14.6 6.15C15.7 5.8 16.5 6.8 15.9 7.6L14.55 9.8C14.3 10.2 14.2 10.7 14.35 11.15L15.75 15.5H8.25L9.65 11.15C9.8 10.7 9.7 10.2 9.45 9.8L8.1 7.6Z"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Collar ring detail */}
          <path
            d="M9.4 10.2H14.6"
            stroke={active ? '#23160A' : strokeColor}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {/* Tiered pedestal & subtle board plinth */}
          <path
            d="M6.4 18.2C6.4 16.95 7.4 16 8.65 16H15.35C16.6 16 17.6 16.95 17.6 18.2V18.75H6.4V18.2Z"
            fill={active ? `url(#${goldId})` : fillAccent}
            stroke={strokeColor}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <path
            d="M4.6 20.9H19.4"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Subtle board corner accents */}
          <rect
            x="3.6"
            y="11.2"
            width="2.1"
            height="2.1"
            rx="0.4"
            transform="rotate(45 3.6 11.2)"
            fill={active ? '#F5CE75' : 'currentColor'}
            opacity={active ? '0.85' : '0.45'}
          />
          <rect
            x="20.4"
            y="11.2"
            width="2.1"
            height="2.1"
            rx="0.4"
            transform="rotate(45 20.4 11.2)"
            fill={active ? '#F5CE75' : 'currentColor'}
            opacity={active ? '0.85' : '0.45'}
          />
        </>
      )}

      {id === 'academy' && (
        /* Classical Open Chess Manual / Treatise with bookmark */
        <>
          <path
            d="M3.2 6.2C3.2 5.2 4.0 4.4 5.0 4.4H8.6C10.4 4.4 12 5.45 12 7.1V19.4C12 18.05 10.55 17.15 8.8 17.15H4.8C3.9 17.15 3.2 16.45 3.2 15.55V6.2Z"
            fill={active ? `url(#${goldSoftId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M20.8 6.2C20.8 5.2 20.0 4.4 19.0 4.4H15.4C13.6 4.4 12 5.45 12 7.1V19.4C12 18.05 13.45 17.15 15.2 17.15H19.2C20.1 17.15 20.8 16.45 20.8 15.55V6.2Z"
            fill={active ? `url(#${goldSoftId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Treatise diagram lines */}
          <path
            d="M6.1 8.4H9.1M6.1 11.2H9.1M6.1 14H8.3"
            stroke={strokeColor}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          {/* Right page silk bookmark ribbon */}
          <path
            d="M15.3 4.6V11.6L16.85 10.35L18.4 11.6V4.6"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M14.9 14H17.9"
            stroke={strokeColor}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </>
      )}

      {id === 'social' && (
        /* Classical Chess Fellowship & Dialogue Emblem */
        <>
          <path
            d="M4.2 6.8C4.2 5.05 5.65 3.6 7.45 3.6H16.55C18.35 3.6 19.8 5.05 19.8 6.8V13.4C19.8 15.15 18.35 16.6 16.55 16.6H11.5L7.6 19.85C7.18 20.2 6.55 19.9 6.55 19.35V16.6H7.45C5.65 16.6 4.2 15.15 4.2 13.4V6.8Z"
            fill={active ? `url(#${goldSoftId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Subtle chess dialogue stones / two friends pips */}
          <circle
            cx="9.1"
            cy="10.1"
            r="1.45"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.35"
          />
          <circle
            cx="14.9"
            cy="10.1"
            r="1.45"
            fill={active ? `url(#${goldId})` : 'currentColor'}
            stroke={strokeColor}
            strokeWidth="1.15"
            opacity={active ? '1' : '0.85'}
          />
          <path
            d="M11.25 10.1H12.75"
            stroke={strokeColor}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </>
      )}

      {id === 'profile' && (
        /* Imperial Player Seal / Medallion Crest */
        <>
          <circle
            cx="12"
            cy="12"
            r="9.2"
            fill={active ? `url(#${goldSoftId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.6"
          />
          <circle
            cx="12"
            cy="9.2"
            r="2.95"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.55"
          />
          <path
            d="M6.8 18.2C7.85 15.7 9.75 14.5 12 14.5C14.25 14.5 16.15 15.7 17.2 18.2"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle top crest pip */}
          <circle cx="12" cy="4.4" r="0.85" fill={active ? '#FFF0BC' : 'currentColor'} opacity={active ? '0.95' : '0.5'} />
        </>
      )}

      {id === 'settings' && (
        /* Refined Brass Precision Gear */
        <>
          <path
            d="M10.45 3.35C10.6 2.65 11.2 2.2 12 2.2C12.8 2.2 13.4 2.65 13.55 3.35L13.85 4.7C14.45 4.88 15 5.15 15.5 5.5L16.75 4.85C17.35 4.52 18.1 4.66 18.58 5.14C19.06 5.62 19.2 6.37 18.87 6.97L18.22 8.22C18.57 8.72 18.84 9.27 19.02 9.87L20.37 10.17C21.07 10.32 21.52 10.92 21.52 11.72C21.52 12.52 21.07 13.12 20.37 13.27L19.02 13.57C18.84 14.17 18.57 14.72 18.22 15.22L18.87 16.47C19.2 17.07 19.06 17.82 18.58 18.3C18.1 18.78 17.35 18.92 16.75 18.59L15.5 17.94C15 18.29 14.45 18.56 13.85 18.74L13.55 20.09C13.4 20.79 12.8 21.24 12 21.24C11.2 21.24 10.6 20.79 10.45 20.09L10.15 18.74C9.55 18.56 9 18.29 8.5 17.94L7.25 18.59C6.65 18.92 5.9 18.78 5.42 18.3C4.94 17.82 4.8 17.07 5.13 16.47L5.78 15.22C5.43 14.72 5.16 14.17 4.98 13.57L3.63 13.27C2.93 13.12 2.48 12.52 2.48 11.72C2.48 10.92 2.93 10.32 3.63 10.17L4.98 9.87C5.16 9.27 5.43 8.72 5.78 8.22L5.13 6.97C4.8 6.37 4.94 5.62 5.42 5.14C5.9 4.66 6.65 4.52 7.25 4.85L8.5 5.5C9 5.15 9.55 4.88 10.15 4.7L10.45 3.35Z"
            fill={active ? `url(#${goldSoftId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="11.72"
            r="3.2"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.55"
          />
          {active && <circle cx="12" cy="11.72" r="1.15" fill="#1F1308" />}
        </>
      )}

      {id === 'admin' && (
        /* Imperial Shield & Crown */
        <>
          <path
            d="M12 2.8L19.4 5.7V11.3C19.4 16.05 16.35 19.75 12 21.3C7.65 19.75 4.6 16.05 4.6 11.3V5.7L12 2.8Z"
            fill={active ? `url(#${goldSoftId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 13.9L7.9 9.7L10.3 11.2L12 8.7L13.7 11.2L16.1 9.7L15.5 13.9H8.5Z"
            fill={active ? `url(#${goldId})` : 'none'}
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/**
 * Crisp miniature header ornament icon for page headers (bell, gear, back arrow).
 */
export function HeaderActionIcon({
  kind,
  className = 'w-[19px] h-[19px]',
}: {
  kind: 'notifications' | 'settings' | 'back';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {kind === 'notifications' && (
        <>
          <path
            d="M12 3.2C8.7 3.2 6.3 5.7 6.3 9.05V13.1C6.3 14.05 5.9 14.95 5.2 15.6L4.3 16.45C3.95 16.78 4.18 17.35 4.66 17.35H19.34C19.82 17.35 20.05 16.78 19.7 16.45L18.8 15.6C18.1 14.95 17.7 14.05 17.7 13.1V9.05C17.7 5.7 15.3 3.2 12 3.2Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M9.6 18.8C10.1 20 11 20.7 12 20.7C13 20.7 13.9 20 14.4 18.8"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="12" cy="2.6" r="0.85" fill="currentColor" />
        </>
      )}
      {kind === 'settings' && (
        <>
          <path
            d="M10.55 3.65C10.7 3 11.25 2.55 12 2.55C12.75 2.55 13.3 3 13.45 3.65L13.73 4.9C14.3 5.08 14.82 5.34 15.3 5.66L16.47 5.05C17.04 4.74 17.75 4.88 18.2 5.33C18.65 5.78 18.79 6.49 18.48 7.06L17.87 8.23C18.2 8.71 18.46 9.23 18.63 9.8L19.88 10.08C20.53 10.23 20.98 10.78 20.98 11.53C20.98 12.28 20.53 12.83 19.88 12.98L18.63 13.26C18.46 13.83 18.2 14.35 17.87 14.83L18.48 16C18.79 16.57 18.65 17.28 18.2 17.73C17.75 18.18 17.04 18.32 16.47 18.01L15.3 17.4C14.82 17.72 14.3 17.98 13.73 18.16L13.45 19.41C13.3 20.06 12.75 20.51 12 20.51C11.25 20.51 10.7 20.06 10.55 19.41L10.27 18.16C9.7 17.98 9.18 17.72 8.7 17.4L7.53 18.01C6.96 18.32 6.25 18.18 5.8 17.73C5.35 17.28 5.21 16.57 5.52 16L6.13 14.83C5.8 14.35 5.54 13.83 5.37 13.26L4.12 12.98C3.47 12.83 3.02 12.28 3.02 11.53C3.02 10.78 3.47 10.23 4.12 10.08L5.37 9.8C5.54 9.23 5.8 8.71 6.13 8.23L5.52 7.06C5.21 6.49 5.35 5.78 5.8 5.33C6.25 4.88 6.96 4.74 7.53 5.05L8.7 5.66C9.18 5.34 9.7 5.08 10.27 4.9L10.55 3.65Z"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11.53" r="3" stroke="currentColor" strokeWidth="1.65" />
        </>
      )}
      {kind === 'back' && (
        <path
          d="M15.2 5.4L8.6 12L15.2 18.6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
