import React from 'react';

interface ProcessingAnimationProps {
  variant?: 'splash' | 'page' | 'inline' | 'cards' | 'grid';
  label?: string;
  count?: number;
  className?: string;
}

export const ProcessingAnimation: React.FC<ProcessingAnimationProps> = ({
  variant = 'inline',
  label = 'Processing...',
  count = 3,
  className = ''
}) => {
  if (variant === 'splash') {
    return (
      <div className={`flex flex-col items-center space-y-2.5 w-48 ${className}`} role="status" aria-live="polite">
        <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-200 via-white to-amber-300 animate-processing-bar" />
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-processing-dot-1" />
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-processing-dot-2" />
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-processing-dot-3" />
          </div>
          <span className="text-[11px] text-teal-100/95 font-medium tracking-wide">
            {label}
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'page') {
    return (
      <div className={`flex-1 flex flex-col items-center justify-center bg-slate-50 px-6 ${className}`} role="status" aria-live="polite">
        <div className="w-40 flex flex-col items-center space-y-3">
          <div className="w-full h-1.5 bg-teal-100 rounded-full overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-[#0F766E] animate-processing-bar" />
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-1" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-2" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-3" />
            </div>
            <span className="text-xs font-semibold text-slate-600">{label}</span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className={`flex flex-col space-y-1.5 py-2 ${className}`} role="status" aria-live="polite">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-1" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-2" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-3" />
          </div>
          <span className="text-[11px] font-semibold text-teal-800">{label}</span>
        </div>
        <div className="w-full h-1 bg-teal-100/80 rounded-full overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-[#0F766E] animate-processing-bar" />
        </div>
      </div>
    );
  }

  if (variant === 'grid') {
    return (
      <div className={`space-y-2.5 ${className}`} role="status" aria-live="polite">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-1" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-2" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-3" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">{label}</span>
          </div>
        </div>
        <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-[#0F766E] animate-processing-bar" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {Array.from({ length: count }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 bg-slate-200/80 rounded-2xl border border-slate-200/60 processing-shimmer"
            />
          ))}
        </div>
      </div>
    );
  }

  // 'cards' variant
  return (
    <div className={`space-y-2.5 ${className}`} role="status" aria-live="polite">
      <div className="flex items-center space-x-2 px-0.5">
        <div className="flex items-center space-x-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-1" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-2" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-processing-dot-3" />
        </div>
        <span className="text-[11px] font-semibold text-slate-500">{label}</span>
      </div>
      <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-[#0F766E] animate-processing-bar" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 bg-slate-200/80 rounded-2xl border border-slate-200/60 processing-shimmer"
          />
        ))}
      </div>
    </div>
  );
};
