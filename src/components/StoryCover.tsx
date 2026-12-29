import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface StoryCoverProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  bleed?: boolean;
}

export function StoryCover({
  src,
  alt,
  className = '',
  imgClassName = '',
  bleed = true,
}: StoryCoverProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 text-indigo-100 p-4 text-center ${className}`}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-80" strokeWidth={1.5} />
        <span className="text-xs font-medium line-clamp-2 opacity-90">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-slate-200 dark:bg-slate-800 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
          bleed ? 'scale-[1.09]' : ''
        } ${imgClassName}`}
      />
    </div>
  );
}
