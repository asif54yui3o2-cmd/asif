import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface HotelImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export const HotelImage: React.FC<HotelImageProps> = ({
  src,
  alt,
  className = '',
  aspectClass = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${aspectClass} bg-gradient-to-br from-[#101B2D] via-[#1C2A40] to-[#2B3749] flex flex-col items-center justify-center p-6 text-center text-[#F8F5EF] ${className}`}
      >
        <Compass className="w-7 h-7 text-[#C6A66B] mb-2" />
        <p className="font-display text-lg tracking-wide">{alt}</p>
        <p className="text-xs text-[#C6A66B]/90 mt-1">THE GRANDHAVEN · Big Sur, California</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClass} object-cover ${className}`}
    />
  );
};
