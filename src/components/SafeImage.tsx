import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackGradient = 'from-slate-700 to-slate-900',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br ${fallbackGradient} flex flex-col items-center justify-center text-white/90 p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 opacity-80 mb-1.5" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-center line-clamp-1">{fallbackLabel}</span>
        )}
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
