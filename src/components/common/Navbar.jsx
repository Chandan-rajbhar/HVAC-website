import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sun,
  Moon,
  UserCheck,
  Menu,
  X,
  Home,
  ShoppingCart,
  TrendingUp,
  HardHat,
  ShieldCheck,
  Headphones,
  User,
  Calendar,
  Cpu,
  LogOut
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth, ROLE_CONFIG } from '../../context/AuthContext';
import { BRAND_ASSETS } from '../../config/assets';

export default function Navbar() {
  const { isDark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

  const allNavItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Buyer', path: '/buyers', icon: ShoppingCart },
    { name: 'Investor Hub', path: '/investor', icon: TrendingUp },
    { name: 'Contractor Onboarding', path: '/contractor', icon: HardHat },
    {
      name: user?.role === 'customer' ? 'Assigned Contractor' : 'View Contractors',
      path: '/manage-contractor',
      icon: UserCheck,
    },
    { name: 'Contractor Authorization Team', path: '/authorization', icon: ShieldCheck },
    { name: 'Help & AI', path: '/help', icon: Headphones },
  ];

  // Keep navigation identical across all roles and signed-out state
  const navItems = allNavItems;

  return (
    <header className="sticky top-0 z-50 w-full bg-white dark:bg-[#212428] border-b border-slate-200 dark:border-[#A4A77E]/20 shadow-[0_2px_12px_rgba(0,0,0,0.02)] dark:shadow-xl transition-colors">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Left: Brand Logo - No-Tech HVAC */}
          <Link to="/" className="flex items-center group transition-transform hover:scale-[1.01] flex-shrink-0" title="No-Tech HVAC">
            <img
              src={BRAND_ASSETS.wordmarkLogo}
              alt="No-Tech HVAC"
              className={`h-9 sm:h-10 w-auto object-contain transition-all duration-200 group-hover:scale-[1.02] ${isDark ? 'invert hue-rotate-180 brightness-110' : ''}`}
            />
          </Link>

          {/* Center: Desktop Clean Text-Only Navigation Links with Underline Indicator */}
          <nav className="hidden xl:flex items-center space-x-1 lg:space-x-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;

              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  className={`relative px-3 py-2 text-xs sm:text-[13px] tracking-wide transition-colors duration-150 whitespace-nowrap group ${isActive
                    ? 'text-[#7E8056] dark:text-[#A4A77E] font-bold'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white font-medium'
                    }`}
                >
                  <span>{item.name}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#7E8056] dark:bg-[#A4A77E] dark:shadow-[0_0_8px_rgba(164,167,126,0.5)] transition-all" />
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Theme Toggle Switch, Profile Avatar, Mobile Menu */}
          <div className="flex items-center space-x-3 flex-shrink-0">

            {/* Single Icon Theme Button */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle Dark and Light Mode"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-[#25282D] dark:hover:bg-[#32363D] border border-slate-300 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-all hover:scale-105 shadow-sm cursor-pointer"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[#C2B59B]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            {/* Auth Button: Opens Profile Popup Menu when signed in */}
            {user ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  className="w-9 h-9 rounded-full overflow-hidden border border-[#7E8056]/40 hover:border-[#7E8056]/70 flex items-center justify-center bg-[#7E8056] text-white transition-all hover:scale-105 shadow-sm flex-shrink-0 cursor-pointer"
                  title={`${user.name} (${ROLE_CONFIG[user.role]?.label || user.role})`}
                  aria-label="Open Account Menu"
                  aria-expanded={profileMenuOpen}
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-bold uppercase">
                      {user.name?.charAt(0) || <User className="w-4 h-4" />}
                    </span>
                  )}
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-white dark:bg-[#1A1C20] border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden z-50">
                    {/* User Header */}
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03]">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {user.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/account?tab=profile');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-left"
                      >
                        <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>My Profile</span>
                      </button>

                      {(user.role === 'customer' || user.role === 'contractor') && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/account?tab=reservations');
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-left"
                        >
                          <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          <span>My Reservations</span>
                        </button>
                      )}

                      {user.role === 'customer' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              navigate('/account?tab=system');
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-left"
                          >
                            <Cpu className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            <span>My System</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              navigate('/account?tab=configure');
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-left"
                          >
                            <ShoppingCart className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            <span>Configure &amp; Reserve</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              navigate('/account?tab=contractor');
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-left"
                          >
                            <HardHat className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            <span>Assigned Contractor</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/account?tab=support');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-left"
                      >
                        <Headphones className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>24x7 Customer Care</span>
                      </button>

                      <div className="my-1 border-t border-slate-100 dark:border-white/10" />

                      <button
                        type="button"
                        onClick={async () => {
                          setProfileMenuOpen(false);
                          await logout();
                          navigate('/');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-colors cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                state={
                  location.pathname !== '/login' && location.pathname !== '/signup'
                    ? { from: `${location.pathname}${location.search}` }
                    : undefined
                }
                className="inline-flex items-center px-3.5 h-7 rounded-lg bg-[#7E8056] hover:bg-[#6c6e49] text-white text-xs font-semibold transition-colors shadow-xs"
              >
                Login
              </Link>
            )}

            {/* Mobile Hamburger Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-xl bg-slate-100 dark:bg-[#25282D] text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white hover:bg-slate-200 dark:hover:bg-[#2F3238] border border-slate-300 dark:border-white/10 transition-colors"
              aria-label="Open Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>

        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-white dark:bg-[#212428] border-b border-slate-200 dark:border-[#A4A77E]/20 px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top-4 duration-200 shadow-xl">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#7E8056] dark:text-[#A4A77E] px-3 py-1">
            Navigation Portals
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between gap-3 px-4 py-3 min-h-[48px] rounded-xl text-sm font-medium transition-all ${isActive
                    ? 'bg-[#7E8056]/15 text-[#7E8056] dark:text-[#A4A77E] font-bold border-l-4 border-[#7E8056] dark:border-[#A4A77E]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-black dark:hover:text-white border-l-4 border-transparent'
                    }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#7E8056] dark:text-[#A4A77E]' : 'text-slate-400'}`} />
                    <span>{item.name}</span>
                  </span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-[#7E8056] dark:bg-[#A4A77E]" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="pt-2 px-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-white/10">
            <span>Theme Mode</span>
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white border border-slate-200 dark:border-transparent"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
              <span>{isDark ? 'Switch to Light' : 'Switch to Dark'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
