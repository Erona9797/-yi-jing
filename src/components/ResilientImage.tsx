import { useEffect, useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackText?: string;
}

export function ResilientImage({ src, alt, className = '', fallbackText }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    const label = (fallbackText || alt || '棋').slice(0, 1);
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-primary-soft text-primary font-headline font-bold select-none ${className}`}
      >
        <span>{label}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
