import { useAuth } from '../context/AuthContext';
import { CAMPUS_INFO } from '../data/campusData';
import type { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { user, profile, logout } = useAuth();

  return (
    <footer className="bg-[#F2EAE0] border-t border-[#E5DACD] mt-20">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-2xl font-semibold text-[#261C15] hover:text-[#B8502F] transition-colors cursor-pointer"
          >
            {CAMPUS_INFO.brandName}
          </button>
          <p className="text-sm text-[#6B5B4E] leading-relaxed max-w-sm">
            {CAMPUS_INFO.university}. {CAMPUS_INFO.addressLine1}, {CAMPUS_INFO.addressLine2},{' '}
            {CAMPUS_INFO.regionPin}.
          </p>
          <p className="text-xs text-[#6B5B4E]">{CAMPUS_INFO.hoursWeekday}</p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="font-sans text-xs font-semibold text-[#261C15] tracking-wide">
            Campus Dining
          </h3>
          <ul className="space-y-2 text-sm text-[#6B5B4E]">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-[#261C15] transition-colors cursor-pointer"
              >
                Daily Menu
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="hover:text-[#261C15] transition-colors cursor-pointer"
              >
                Track Orders
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-[#261C15] transition-colors cursor-pointer"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-[#261C15] transition-colors cursor-pointer"
              >
                Contact Us
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="font-sans text-xs font-semibold text-[#261C15] tracking-wide">Account</h3>
          <ul className="space-y-2 text-sm text-[#6B5B4E]">
            {user ? (
              <>
                <li className="text-[#261C15] font-medium truncate">
                  {profile?.displayName || user.displayName || user.email}
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="hover:text-[#261C15] transition-colors cursor-pointer"
                  >
                    Edit Profile
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="hover:text-[#B33A3A] transition-colors cursor-pointer"
                  >
                    Sign Out
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="hover:text-[#261C15] transition-colors cursor-pointer"
                  >
                    Login
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="hover:text-[#261C15] transition-colors cursor-pointer"
                  >
                    Sign Up
                  </button>
                </li>
              </>
            )}
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="font-sans text-xs font-semibold text-[#261C15] tracking-wide">
            Policies & Help
          </h3>
          <ul className="space-y-2 text-sm text-[#6B5B4E]">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('terms')}
                className="hover:text-[#261C15] transition-colors cursor-pointer"
              >
                Terms & Conditions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="hover:text-[#261C15] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li className="pt-1 text-xs text-[#6B5B4E] tabular-nums">{CAMPUS_INFO.phone}</li>
            <li className="text-xs text-[#6B5B4E] break-all">{CAMPUS_INFO.email}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5DACD]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B5B4E]">
          <span>
            © {new Date().getFullYear()} {CAMPUS_INFO.university} Canteen Management System
          </span>
          <span>
            Capstone Project by {CAMPUS_INFO.creatorName} ({CAMPUS_INFO.creatorProgram})
          </span>
        </div>
      </div>
    </footer>
  );
}
