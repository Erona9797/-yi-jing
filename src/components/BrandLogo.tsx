import { useEffect, useState } from 'react';
import defaultLogoImg from '../assets/images/yijing_brand_logo.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'circle';
  customSrc?: string;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-10 h-10 p-[1.5px]',
  md: 'w-12 h-12 p-[1.5px]',
  lg: 'w-16 h-16 p-[2px]',
  xl: 'w-20 h-20 p-[2.5px]',
};

const SHAPE_MAP: Record<
  NonNullable<BrandLogoProps['shape']>,
  Record<NonNullable<BrandLogoProps['size']>, string>
> = {
  rounded: {
    sm: 'rounded-[10px]',
    md: 'rounded-[12px]',
    lg: 'rounded-[16px]',
    xl: 'rounded-[20px]',
  },
  circle: {
    sm: 'rounded-full',
    md: 'rounded-full',
    lg: 'rounded-full',
    xl: 'rounded-full',
  },
};

export function BrandLogo({
  size = 'md',
  shape = 'rounded',
  customSrc,
  className = '',
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const activeSrc = customSrc || defaultLogoImg;
  const isCustom = Boolean(customSrc);

  useEffect(() => {
    setFailed(false);
  }, [activeSrc]);

  const shapeRadius = SHAPE_MAP[shape][size];

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center bg-gradient-to-br from-[#FFF1BE] via-[#D6A347] to-[#8A5B16] shadow-[0_3px_10px_rgba(12,20,38,0.28),inset_0_1px_0_rgba(255,250,224,0.65)] ${SIZE_MAP[size]} ${shapeRadius} ${className}`}
    >
      <div className="relative w-full h-full overflow-hidden rounded-[inherit] bg-[#0A1934] flex items-center justify-center">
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
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full ${
              isCustom ? 'object-contain' : 'object-cover scale-[1.03]'
            }`}
          />
        )}
      </div>
    </div>
  );
}
