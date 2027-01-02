import { useEffect, useState } from 'react';

const DEFAULT_LOGO_SRC = '/pwa-512x512.png?v=3';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'circle';
  customSrc?: string;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
};

export function BrandLogo({
  size = 'md',
  shape = 'rounded',
  customSrc,
  className = '',
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const activeSrc = customSrc || DEFAULT_LOGO_SRC;

  useEffect(() => {
    setFailed(false);
  }, [activeSrc]);

  const shapeClass = shape === 'circle' ? 'rounded-full overflow-hidden' : '';

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center ${SIZE_MAP[size]} ${shapeClass} ${className}`}
    >
      {failed ? (
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full rounded-[22%]"
          role="img"
          aria-label="弈境標誌"
        >
          <rect width="64" height="64" fill="#0B132B" />
          <circle cx="27" cy="28" r="5" fill="#181614" stroke="#A6854B" strokeWidth="1.5" />
          <circle cx="37" cy="36" r="5" fill="#C9A35E" stroke="#E5C88A" strokeWidth="1.4" />
        </svg>
      ) : (
        <img
          src={activeSrc}
          alt="弈境標誌"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      )}
    </div>
  );
}
