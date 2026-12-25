import React, { useState } from 'react';
import { Activity, Droplets, Dumbbell, Flame } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: 'strength' | 'cardio' | 'hydration' | 'mobility';
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackIcon = 'strength',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const Icon =
      fallbackIcon === 'hydration'
        ? Droplets
        : fallbackIcon === 'cardio'
        ? Flame
        : fallbackIcon === 'mobility'
        ? Activity
        : Dumbbell;

    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="w-7 h-7" />
        {fallbackLabel && <span className="text-xs font-medium text-slate-600">{fallbackLabel}</span>}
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
};
