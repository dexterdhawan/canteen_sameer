import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatInr } from '../data/campusData';
import type { PageRoute } from '../types';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user, isAdmin } = useAuth();
  const { totalCount, subtotalInr, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { label: string; route: PageRoute }[] = [
    { label: 'Menu', route: 'home' },
    { label: '3D Studio', route: 'studio' },
    { label: 'My Orders', route: 'orders' },
    { label: 'About', route: 'about' },
    { label: 'Contact', route: 'contact' },
  ];

  if (isAdmin) {
    navLinks.push({ label: 'Admin', route: 'admin' });
  }

  const handleLinkClick = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (totalCount > 0 || user) {
      openDrawer();
    } else {
      onNavigate('login');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur-sm border-b border-[#E5DACD]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-xl font-semibold tracking-tight text-[#261C15] hover:text-[#B8502F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          SSU Canteen
        </button>

        {/* Zone 2: 4–5 single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B5B4E]"
        >
          {navLinks.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLinkClick(item.route)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#261C15] after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-px after:bg-[#B8502F]'
                    : 'hover:text-[#261C15]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {totalCount > 0 || user ? (
              <>
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">
                  {totalCount > 0 ? `Cart (${totalCount}) · ${formatInr(subtotalInr)}` : 'Cart'}
                </span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E5DACD] text-[#261C15] hover:bg-[#F2EAE0] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#FFFDF9] border-t border-[#E5DACD] px-5 py-4 flex flex-col gap-1"
        >
          {navLinks.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleLinkClick(item.route)}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                currentRoute === item.route
                  ? 'bg-[#F2EAE0] text-[#261C15]'
                  : 'text-[#6B5B4E] hover:bg-[#FAF6F0] hover:text-[#261C15]'
              }`}
            >
              {item.label}
            </button>
          ))}
          {!user && (
            <div className="pt-2 mt-2 border-t border-[#E5DACD] flex gap-2">
              <button
                type="button"
                onClick={() => handleLinkClick('login')}
                className="flex-1 py-2.5 text-sm font-medium border border-[#E5DACD] rounded-lg text-[#261C15] hover:bg-[#F2EAE0] transition-colors cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('signup')}
                className="flex-1 py-2.5 text-sm font-medium bg-[#261C15] text-[#FFFDF9] rounded-lg hover:bg-[#3A2C22] transition-colors cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
