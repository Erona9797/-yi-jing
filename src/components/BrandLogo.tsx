import { useEffect, useState } from 'react';
import defaultLogoImg from '../assets/images/yijing_brand_logo.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  customSrc?: string;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-10 h-10 rounded-xl',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-16 h-16 rounded-2xl',
  xl: 'w-20 h-20 rounded-2xl',
};

export function BrandLogo({ size = 'md', customSrc, className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const activeSrc = customSrc || defaultLogoImg;

  useEffect(() => {
    setFailed(false);
  }, [activeSrc]);

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-transparent flex items-center justify-center ${SIZE_MAP[size]} ${className}`}
    >
      {failed ? (
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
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
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      )}
    </div>
  );
}
