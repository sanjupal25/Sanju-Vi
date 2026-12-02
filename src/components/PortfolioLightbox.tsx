import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { PortfolioItem } from '../types';
import { ResilientImage } from './ResilientImage';

interface PortfolioLightboxProps {
  items: PortfolioItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function PortfolioLightbox({ items, activeIndex, onClose, onNavigate }: PortfolioLightboxProps) {
  const item = activeIndex !== null ? items[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft' && items.length > 1) {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      } else if (event.key === 'ArrowRight' && items.length > 1) {
        onNavigate((activeIndex + 1) % items.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/95 p-4 backdrop-blur-md sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden border border-[#484848]/60 bg-[#161616]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#484848]/40 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#F5F1E8]/70">
            <span className="font-medium text-[#C6A66B]">{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{item.year}</span>
            {item.isSample && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sample Showcase</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F5F1E8] transition-colors hover:text-[#C6A66B] focus-visible:outline-2 focus-visible:outline-[#C6A66B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#0B0B0B] p-2 sm:p-6">
          <div className="max-h-[60vh] w-full overflow-hidden">
            <ResilientImage
              src={item.imageUrl}
              alt={item.title}
              eager
              className="mx-auto max-h-[60vh] w-auto max-w-full object-contain"
            />
          </div>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
                aria-label="Previous project"
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#484848]/70 bg-[#111111]/85 text-[#F5F1E8] transition-colors hover:border-[#C6A66B] hover:text-[#C6A66B]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate((activeIndex + 1) % items.length)}
                aria-label="Next project"
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#484848]/70 bg-[#111111]/85 text-[#F5F1E8] transition-colors hover:border-[#C6A66B] hover:text-[#C6A66B]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        <div className="border-t border-[#484848]/40 px-4 py-4 sm:px-6 sm:py-5">
          <h3 className="font-serif text-2xl font-medium text-[#F5F1E8] sm:text-3xl">{item.title}</h3>
          {item.client && !item.isSample && (
            <p className="mt-1 text-xs tracking-wide text-[#C6A66B]">Client: {item.client}</p>
          )}
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F5F1E8]/80">{item.description}</p>
        </div>
      </div>
    </div>
  );
}
