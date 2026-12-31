import React, { useEffect, useState } from 'react';
import { DoorblyLogo } from './DoorblyLogo';
import { ProcessingAnimation } from './ProcessingAnimation';

interface Props {
  onComplete: () => void;
  statusText?: string;
}

export const SplashScreen: React.FC<Props> = ({
  onComplete,
  statusText = 'Ready'
}) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    let doneTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      setFading(true);
      doneTimer = setTimeout(onComplete, 50);
    }, 45);

    return () => {
      clearTimeout(timer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F766E] text-white transition-opacity duration-75 select-none ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center space-y-4">
        {/* Doorbly Official Logo Lockup with 3D Flip on Entrance */}
        <div className="px-7 py-3.5 rounded-3xl bg-white flex items-center justify-center shadow-xl relative transform animate-logo-flip">
          <DoorblyLogo size="lg" variant="full" flipOnEntrance={true} interactiveFlip={true} />
        </div>

        <div className="text-center pt-1">
          <p className="text-xs text-teal-100 font-bold tracking-widest uppercase">
            Odisha Doorstep Services
          </p>
        </div>

        <div className="pt-4">
          <ProcessingAnimation variant="splash" label={statusText} />
        </div>
      </div>

      <div className="absolute bottom-6 text-[10px] text-teal-200/80 font-medium">
        Fast • Trusted • Pay After Service
      </div>
    </div>
  );
};
