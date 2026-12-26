import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isImagePreloaded, markImageLoaded } from '../utils/imagePreloader';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackText?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackText,
  loading = 'eager',
  fetchPriority = 'auto',
}: ResilientImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(() => isImagePreloaded(src));

  useEffect(() => {
    setFailed(false);
    setLoaded(isImagePreloaded(src));
  }, [src]);

  useLayoutEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      markImageLoaded(src);
      setLoaded(true);
    }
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
      ref={imgRef}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onLoad={() => {
        markImageLoaded(src);
        setLoaded(true);
      }}
      onError={() => setFailed(true)}
      className={`bg-[#EADCC4]/60 transition-opacity duration-150 ${
        loaded ? 'opacity-100' : 'opacity-0'
      } ${className}`}
    />
  );
}
