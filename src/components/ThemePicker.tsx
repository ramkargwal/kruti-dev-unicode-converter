import { memo, useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { COLOR_THEME_LIST, type ColorThemeId } from '../utils/themes';

interface ThemePickerProps {
  value: ColorThemeId;
  onChange: (theme: ColorThemeId) => void;
  buttonClassName: string;
  activeButtonClassName: string;
}

export const ThemePicker = memo(function ThemePicker({
  value,
  onChange,
  buttonClassName,
  activeButtonClassName,
}: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Color theme"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Color theme"
        className={open ? activeButtonClassName : buttonClassName}
      >
        <Palette size={15} strokeWidth={2} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose color theme"
          className="absolute right-0 mt-1.5 z-40 w-48 max-h-[70vh] overflow-y-auto rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] shadow-lg p-1.5"
        >
          {COLOR_THEME_LIST.map((option) => {
            const isSelected = option.id === value;
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange(option.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0F172A] dark:text-white font-semibold'
                    : 'font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/70 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-flex flex-col w-4 h-4 rounded-sm overflow-hidden shrink-0 border border-black/10 dark:border-white/15"
                    aria-hidden="true"
                  >
                    <span className={`w-full h-1/2 ${option.swatchTop}`} />
                    <span className={`w-full h-1/2 ${option.swatchBottom}`} />
                  </span>
                  <span className="truncate">{option.label}</span>
                </span>
                {isSelected && (
                  <Check
                    size={13}
                    strokeWidth={2.5}
                    className="text-[#0F172A] dark:text-white shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
