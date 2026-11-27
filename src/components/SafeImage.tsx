import { useState } from 'react';
import { getInitials } from '../utils/formatters';

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackText?: string;
  className?: string;
  fallbackBgClass?: string;
}

export function SafeImage({
  src,
  alt,
  fallbackText,
  className = 'w-full h-full object-cover',
  fallbackBgClass = 'bg-[#DCECE2] text-[#46534A]',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center font-bold select-none ${fallbackBgClass} ${className}`}
        aria-label={alt}
      >
        <span>{getInitials(fallbackText || alt)}</span>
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
