import { memo, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ColorThemeConfig } from '../utils/themes';

interface PWAInstallButtonProps {
  className: string;
  theme: ColorThemeConfig;
}

export const PWAInstallButton = memo(function PWAInstallButton({
  className,
  theme,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install app"
        title="Install app"
        className={className}
      >
        <Download size={15} strokeWidth={2} aria-hidden="true" />
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install app"
          title="Install app"
          className={className}
        >
          <Download size={15} strokeWidth={2} aria-hidden="true" />
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install app instructions"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setShowIOSGuide(false);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className={`w-full max-w-sm rounded-xl border p-6 shadow-xl ${theme.modalBox}`}>
              <h2 className={`text-base font-semibold ${theme.modalTitle}`}>
                Install App
              </h2>
              <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className={`mt-4 w-full min-h-[38px] rounded-lg text-white text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] transition-colors cursor-pointer ${theme.modalButton}`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
});
