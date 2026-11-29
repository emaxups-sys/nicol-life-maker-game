import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { audioService } from '../services/audioService';

interface GameWindowProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Scalable Nine-Slice Window System inside the fixed landscape viewport.
 * Supports X close, Volver button, Escape key close, and internal bounded scrolling.
 */
export function GameWindow({
  title,
  subtitle,
  onClose,
  onBack,
  backLabel = 'Volver',
  headerExtra,
  footer,
  maxWidthClass = 'max-w-5xl',
  children,
}: GameWindowProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        audioService.playSfx('cancel');
        if (onBack) {
          onBack();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 bg-[#0A0814]/82 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        className={`nine-slice-ornate w-full ${maxWidthClass} max-h-[92dvh] [@media(max-height:520px)]:max-h-[97dvh] flex flex-col overflow-hidden text-[#F4EFE6]`}
      >
        {/* Window Title Bar */}
        <header className="shrink-0 flex items-center justify-between gap-2 pb-2.5 mb-2.5 [@media(max-height:520px)]:pb-1.5 [@media(max-height:520px)]:mb-1.5 border-b border-[#D9A959]/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioService.playSfx('cancel');
                if (onBack) {
                  onBack();
                } else {
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#272042] border border-[#443A6E] text-xs font-medium text-[#EFEAF7] hover:border-[#D9A959] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
              <span>{backLabel}</span>
            </button>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg [@media(max-height:520px)]:text-sm font-semibold text-[#F5D996] truncate leading-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="text-[11px] sm:text-xs text-[#C2B9D6] truncate [@media(max-height:520px)]:hidden">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerExtra}
            <button
              type="button"
              onClick={() => {
                audioService.playSfx('cancel');
                onClose();
              }}
              aria-label={`Cerrar ventana ${title}`}
              className="w-8 h-8 rounded-lg bg-[#272042] border border-[#443A6E] text-[#E6DFEF] hover:bg-[#3A2D5C] hover:border-[#D9A959] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Bounded Window Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          {children}
        </div>

        {/* Optional Fixed Window Footer */}
        {footer && (
          <footer className="shrink-0 pt-2.5 mt-2.5 border-t border-[#D9A959]/25">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
