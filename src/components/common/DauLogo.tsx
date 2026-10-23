import React from 'react';

interface DauLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const DauLogo: React.FC<DauLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
    xl: 'text-2xl',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Cute Sprouting Bean Logo Icon */}
      <div className={`relative flex items-center justify-center shrink-0 ${iconSizes[size]}`}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_4px_12px_rgba(16,185,129,0.35)] transition-transform duration-300 hover:scale-105"
        >
          <defs>
            <linearGradient id="dauSeed" x1="15%" y1="15%" x2="85%" y2="85%">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>

            <linearGradient id="dauSproutRight" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="60%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#dcfce7" />
            </linearGradient>

            <linearGradient id="dauSproutLeft" x1="100%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#16a34a" />
              <stop offset="60%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#bbf7d0" />
            </linearGradient>

            <radialGradient id="dauGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ambient Glow behind sprout */}
          <circle cx="50" cy="55" r="45" fill="url(#dauGlow)" />

          {/* Sprout Stem & Twin Sprouting Leaves */}
          <path
            d="M 50 48 Q 50 25 66 18 Q 65 35 50 44"
            fill="url(#dauSproutRight)"
          />
          <path
            d="M 50 46 Q 48 29 34 24 Q 37 39 50 43"
            fill="url(#dauSproutLeft)"
          />
          {/* Dew drop */}
          <circle cx="66" cy="18" r="3.2" fill="#ffffff" opacity="0.9" />

          {/* Sprouting Bean Body (Organic curved bean seed) */}
          <path
            d="M 33 55
               C 25 40, 42 34, 57 39
               C 74 44, 78 61, 69 73
               C 60 84, 42 84, 34 75
               C 29 69, 30 62, 33 55 Z"
            fill="url(#dauSeed)"
            stroke="#15803d"
            strokeWidth="1.5"
          />

          {/* Bean Highlight Curve */}
          <path
            d="M 37 47 C 46 41, 58 44, 63 49"
            stroke="#bbf7d0"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Happy Eyes */}
          <ellipse cx="48" cy="60" rx="2" ry="2.8" fill="#064e3b" />
          <circle cx="47.5" cy="59" r="0.9" fill="#ffffff" />

          <ellipse cx="58" cy="62" rx="2" ry="2.8" fill="#064e3b" />
          <circle cx="57.5" cy="61" r="0.9" fill="#ffffff" />

          {/* Cute Smile */}
          <path
            d="M 51 66 Q 54 70 58 67"
            stroke="#064e3b"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Rosy Cheeks */}
          <circle cx="44" cy="63" r="2.2" fill="#f43f5e" opacity="0.45" />
          <circle cx="62" cy="65" r="2.2" fill="#f43f5e" opacity="0.45" />
        </svg>

        {/* Pulse Dot in corner */}
        <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-950 animate-pulse" />
      </div>

      {/* Brand Text */}
      {showText && (
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5 leading-none">
            <span
              className={`font-extrabold tracking-tight text-white transition group-hover:text-[#38D9F2] ${textSizes[size]}`}
            >
              Mr. Đậu <span className="bg-gradient-to-r from-[#21C995] to-[#38D9F2] bg-clip-text text-transparent">Language</span>
            </span>
            <span className="rounded-md bg-[#8057F5]/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#38D9F2] border border-[#8057F5]/40 font-mono">
              v1.2.0
            </span>
          </div>
          <span className="text-[11px] text-[#AAB6CC] font-medium tracking-tight mt-0.5 hidden sm:inline">
            Foundation • Spaced Repetition & AI Tutor
          </span>
        </div>
      )}
    </div>
  );
};
