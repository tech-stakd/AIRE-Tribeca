import React, { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';

const PRIMARY_NAV = [
  { label: 'Experiences', path: '/treatments' },
  { label: 'Thermal Baths', path: '/experience' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentPath,
    navigate,
    user,
    isAdmin,
    siteSettings,
    reducedMotion,
    toasts,
    dismissToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);

  const isHome = currentPath === '/';

  // Close mobile nav whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentPath]);

  // Subtle custom desktop cursor retaining native pointer accessibility
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const ring = cursorRef.current;
    if (!ring) return;

    let rafId = 0;
    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let activeHover = false;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const el = e.target as HTMLElement | null;
      activeHover = Boolean(el?.closest('a, button, input, select, textarea, [role="tab"]'));
    };

    const onLeave = () => {
      targetX = -100;
      targetY = -100;
    };

    const loop = () => {
      curX += (targetX - curX) * 0.22;
      curY += (targetY - curY) * 0.22;
      const scale = activeHover ? 1.45 : 1;
      ring.style.transform = `translate3d(${curX - 13}px, ${curY - 13}px, 0) scale(${scale})`;
      ring.style.opacity = targetX > 0 ? '0.65' : '0';
      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [reducedMotion]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F2EA] text-[#1C1A17]">
      {/* Accessible Desktop Custom Cursor Ring (preserves native OS cursor) */}
      {!reducedMotion && (
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="hidden lg:block fixed top-0 left-0 w-[26px] h-[26px] rounded-full border border-[#B89763] pointer-events-none z-50 opacity-0 transition-[border-color] duration-150"
        />
      )}

      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 ${
          isHome
            ? 'bg-[#141210]/90 text-[#F6F2EA] border-b border-[#D9CEBC]/15'
            : 'bg-[#F6F2EA]/96 text-[#1C1A17] border-b border-[#D9CEBC]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => handleNavClick(e, '/')}
            className="font-serif text-xl sm:text-2xl tracking-[0.06em] font-medium whitespace-nowrap shrink-0"
          >
            {VERIFIED_BUSINESS.shortName}
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7 text-sm">
            {PRIMARY_NAV.map((item) => {
              const active = currentPath === item.path || (item.path === '/treatments' && currentPath.startsWith('/treatments/'));
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleNavClick(e, item.path)}
                  className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    active
                      ? isHome
                        ? 'text-[#F6F2EA] border-[#B89763]'
                        : 'text-[#1C1A17] border-[#1F3028]'
                      : isHome
                        ? 'text-[#D9CEBC] border-transparent hover:text-[#F6F2EA] hover:border-[#D9CEBC]/50'
                        : 'text-[#6E665C] border-transparent hover:text-[#1C1A17] hover:border-[#8E6E4E]/60'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isHome
                  ? 'bg-[#F6F2EA] text-[#1C1A17] hover:bg-[#EAE3D6]'
                  : 'bg-[#1F3028] text-[#F6F2EA] hover:bg-[#15221C]'
              }`}
            >
              Book Now
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`md:hidden p-2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer ${
                isHome ? 'text-[#F6F2EA]' : 'text-[#1C1A17]'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="md:hidden bg-[#F6F2EA] text-[#1C1A17] border-t border-[#D9CEBC] px-6 py-6 space-y-4 max-h-[82vh] overflow-y-auto"
          >
            <div className="space-y-2">
              {[
                { label: 'Home', path: '/' },
                ...PRIMARY_NAV,
                { label: 'Gift Vouchers', path: '/vouchers' },
                { label: 'FAQs', path: '/faqs' },
                { label: user ? 'Guest Dashboard' : 'Guest Sign In', path: user ? '/dashboard' : '/account/login' },
                { label: 'Admin Portal', path: '/admin' },
              ].map((link) => (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleNavClick(e, link.path)}
                  className="block py-2.5 text-base font-serif border-b border-[#EAE3D6] hover:text-[#8E6E4E]"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="pt-2 text-xs text-[#6E665C] space-y-1">
              <p>{VERIFIED_BUSINESS.fullAddress}</p>
              <p className="tabular-nums">{siteSettings.phone}</p>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${isHome ? '' : 'pt-16'}`}>{children}</main>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`px-4 py-3 text-xs flex items-center justify-between gap-4 border ${
                toast.tone === 'error'
                  ? 'bg-[#2C1816] text-[#F6F2EA] border-[#8E4B43]'
                  : toast.tone === 'success'
                    ? 'bg-[#1F3028] text-[#F6F2EA] border-[#4B6B5B]'
                    : 'bg-[#1C1A17] text-[#F6F2EA] border-[#6E665C]'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#D9CEBC] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Quiet Architectural Luxury Footer */}
      <footer className="bg-[#181613] text-[#D9CEBC] border-t border-[#2D2924]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => handleNavClick(e, '/')}
              className="font-serif text-2xl text-[#F6F2EA] tracking-[0.05em] block"
            >
              {VERIFIED_BUSINESS.name}
            </a>
            <p className="text-xs text-[#B4AA9B] leading-relaxed max-w-sm">
              {VERIFIED_BUSINESS.buildingHistory}
            </p>
            <div className="text-xs text-[#D9CEBC] space-y-1 pt-2">
              <p>{VERIFIED_BUSINESS.fullAddress}</p>
              <p className="tabular-nums">{siteSettings.phone}</p>
              <p>{siteSettings.email}</p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3 text-xs">
            <h2 className="font-sans font-medium text-[#F6F2EA] tracking-wide">Sanctuary</h2>
            <ul className="space-y-2 text-[#B4AA9B]">
              <li><a href="/treatments" onClick={(e) => handleNavClick(e, '/treatments')} className="hover:text-[#F6F2EA]">Experiences &amp; Treatments</a></li>
              <li><a href="/experience" onClick={(e) => handleNavClick(e, '/experience')} className="hover:text-[#F6F2EA]">Thermal Circuit &amp; Facilities</a></li>
              <li><a href="/gallery" onClick={(e) => handleNavClick(e, '/gallery')} className="hover:text-[#F6F2EA]">Architectural Gallery</a></li>
              <li><a href="/vouchers" onClick={(e) => handleNavClick(e, '/vouchers')} className="hover:text-[#F6F2EA]">Gift Vouchers</a></li>
              <li><a href="/about" onClick={(e) => handleNavClick(e, '/about')} className="hover:text-[#F6F2EA]">Our 1883 Heritage</a></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3 text-xs">
            <h2 className="font-sans font-medium text-[#F6F2EA] tracking-wide">Guest Care</h2>
            <ul className="space-y-2 text-[#B4AA9B]">
              <li><a href="/booking" onClick={(e) => handleNavClick(e, '/booking')} className="hover:text-[#F6F2EA]">Book Appointment</a></li>
              <li><a href="/contact" onClick={(e) => handleNavClick(e, '/contact')} className="hover:text-[#F6F2EA]">Contact &amp; Directions</a></li>
              <li><a href="/faqs" onClick={(e) => handleNavClick(e, '/faqs')} className="hover:text-[#F6F2EA]">FAQs &amp; Etiquette</a></li>
              <li>
                <a
                  href={user ? '/dashboard' : '/account/login'}
                  onClick={(e) => handleNavClick(e, user ? '/dashboard' : '/account/login')}
                  className="hover:text-[#F6F2EA]"
                >
                  {user ? 'Guest Dashboard' : 'Guest Sign In'}
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => handleNavClick(e, '/admin')}
                  className="hover:text-[#F6F2EA]"
                >
                  {isAdmin ? 'Admin Portal (Authorized)' : 'Admin Portal'}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3 text-xs">
            <h2 className="font-sans font-medium text-[#F6F2EA] tracking-wide">Opening Hours</h2>
            <div className="space-y-1.5 text-[#B4AA9B]">
              <p>{siteSettings.weekdayHours}</p>
              <p>{siteSettings.weekendHours}</p>
              <p className="pt-2 text-[#8E8579]">{VERIFIED_BUSINESS.phoneHours}</p>
            </div>
            <div className="pt-2">
              <a
                href={VERIFIED_BUSINESS.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#F6F2EA] underline underline-offset-4 hover:text-[#B89763]"
              >
                Open in Google Maps
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[#2D2924]">
          <div className="max-w-7xl mx-auto px-6 md:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E8579]">
            <p>© {new Date().getFullYear()} {VERIFIED_BUSINESS.name}. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <a href="/privacy" onClick={(e) => handleNavClick(e, '/privacy')} className="hover:text-[#D9CEBC]">
                Privacy Policy
              </a>
              <a href="/terms" onClick={(e) => handleNavClick(e, '/terms')} className="hover:text-[#D9CEBC]">
                Terms &amp; Conditions
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
