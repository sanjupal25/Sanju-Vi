import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'Showreel', href: '#showreel' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#484848]/40 bg-[#111111]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#home"
          className="font-serif text-xl font-semibold tracking-[0.16em] text-[#F5F1E8] whitespace-nowrap shrink-0 transition-colors hover:text-[#C6A66B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A66B]"
        >
          SANJU VISUALS
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="relative py-1 text-sm font-medium text-[#F5F1E8]/85 whitespace-nowrap shrink-0 transition-colors duration-200 hover:text-[#C6A66B] after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#C6A66B] after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A66B]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#contact"
            className="hidden sm:inline-flex min-h-[40px] items-center justify-center bg-[#C6A66B] px-5 py-2 text-xs font-semibold tracking-wider text-[#111111] uppercase whitespace-nowrap shrink-0 transition-colors duration-200 hover:bg-[#d6b981] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A66B]"
          >
            Book a Shoot
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F5F1E8] transition-colors hover:text-[#C6A66B] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A66B]"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#484848]/40 bg-[#111111] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center border-b border-[#484848]/25 px-2 text-base font-medium text-[#F5F1E8] transition-colors hover:text-[#C6A66B]"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-3 inline-flex min-h-[44px] items-center justify-center bg-[#C6A66B] px-6 py-3 text-sm font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:bg-[#d6b981]"
            >
              Book a Shoot
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
