import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, LogIn, CheckCircle2, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth, ROLE_CONFIG } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { HERO_BACKGROUNDS } from '../config/assets';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from;
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signedInRole, setSignedInRole] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const handleForgotPassword = async () => {
    setErrorMessage('');
    setResetMessage('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      const msg = 'Please enter your email address above to reset your password.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }
    if (isResetting) return;
    setIsResetting(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/login`,
        });
        if (error) {
          setErrorMessage(error.message || 'Unable to send password reset email.');
        } else {
          setResetMessage(`Password reset link sent to ${cleanEmail}. Please check your inbox.`);
        }
      } else {
        setResetMessage(`If an account exists for ${cleanEmail}, a password reset link has been sent.`);
      }
    } catch {
      setErrorMessage('Unable to send password reset email. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim() || isSubmitting) return;
    setErrorMessage('');
    setIsSubmitting(true);

    const res = await login({
      email,
      password,
    });

    setIsSubmitting(false);

    if (!res?.ok) {
      const msg = res?.error || 'Unable to sign in. Please check your credentials.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    const activeRole = res.user?.role || 'customer';
    setSignedInRole(activeRole);
    const targetRoute = '/';
    setTimeout(() => {
      navigate(targetRoute);
    }, 700);
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-white dark:bg-[#212428] text-slate-900 dark:text-slate-100 flex items-center justify-center px-4 py-8 sm:py-12 transition-colors duration-200">
      <div className="relative z-10 w-full max-w-md lg:max-w-5xl space-y-3">
        <button
          type="button"
          onClick={() => (fromPath ? navigate(fromPath) : window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <div className="w-full rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#141619] border border-slate-200/90 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        {/* Left Side: Current Architectural Visual (desktop only) */}
        <div className="hidden lg:block lg:col-span-6 relative lg:min-h-[520px] bg-[#141619] overflow-hidden">
          <img
            src={HERO_BACKGROUNDS.authSignupSide}
            alt="Modular HVAC Mechanical System"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

          <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end">
            <div className="space-y-2.5">
              <h2 className="text-2xl sm:text-3xl font-bold font-sans text-white leading-tight">
                Precision Climate Control, Verified at{' '}
                <span className="text-[#A4A77E]">Every Step.</span>
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed max-w-xs">
                Manage your modular HVAC reservations, certified contractor assignments, and No-Tech HVAC compliance logs in one unified portal.
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Clean Form */}
        <div className="lg:col-span-6 p-7 sm:p-10 lg:px-10 lg:py-10 flex flex-col justify-start text-slate-900 dark:text-white">
          <div className="w-full max-w-[380px] mx-auto space-y-5 animate-in fade-in duration-200">
            <div className="space-y-1 text-center">
              <h1 className="text-2xl sm:text-3xl font-bold font-sans text-slate-900 dark:text-white tracking-tight">
                Sign In
              </h1>
              <p className="text-[13px] text-slate-500 dark:text-slate-300 leading-relaxed">
                Enter your email and password to access your portal.
              </p>
            </div>

            {signedInRole ? (
              <div className="p-6 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex flex-col items-center text-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#7E8056]/12 text-[#7E8056] dark:text-[#C2B59B] flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Signing you in...
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Opening your {ROLE_CONFIG[signedInRole]?.label || signedInRole} portal
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5">

                <div className="space-y-1">
                  <Label htmlFor="login-email" className="text-slate-700 dark:text-slate-200 text-xs">Email Address</Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-9 rounded-full px-4 bg-slate-50 dark:bg-black/35 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs focus-visible:ring-[#7E8056] dark:focus-visible:ring-[#A4A77E]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="login-password" className="text-slate-700 dark:text-slate-200 text-xs">Password</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-9 rounded-full px-4 pr-10 bg-slate-50 dark:bg-black/35 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs focus-visible:ring-[#7E8056] dark:focus-visible:ring-[#A4A77E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex justify-end pt-0.5">
                    {/* <Link
                      to="/help"
                      className="text-[11px] font-medium text-[#7E8056] dark:text-[#C2B59B] hover:underline"
                    >
                      Need help?
                    </Link> */}
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={isResetting}
                      className="text-[11px] font-medium text-[#7E8056] dark:text-[#C2B59B] hover:underline cursor-pointer disabled:opacity-60"
                    >
                      {isResetting ? 'Sending reset link...' : 'Forgot password?'}
                    </button>
                  </div>
                </div>

                {resetMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-200">
                    {resetMessage}
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-200"
                  >
                    {errorMessage}
                  </div>
                )}

                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="w-full h-9 rounded-full bg-[#7E8056] hover:bg-[#8E9167] text-white font-semibold text-xs shadow-md cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-3.5 h-3.5 mr-1.5" />
                  <span>
                    {isSubmitting ? 'Signing In...' : 'Sign In'}
                  </span>
                </Button>
              </form>
            )}

            <div className="flex items-center justify-center gap-1.5 text-xs pt-1 whitespace-nowrap">
              <span className="text-slate-500 dark:text-slate-300">New to Local Industries?</span>
              <Link
                to="/signup"
                state={fromPath ? { from: fromPath } : undefined}
                className="inline-flex items-center gap-1 font-semibold text-[#7E8056] dark:text-[#C2B59B] underline hover:text-slate-900 dark:hover:text-white"
              >
                <span>Create an account</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-2">
              <p className="text-[11px] font-medium text-center text-slate-500 dark:text-slate-400">
                Quick Fill Demo Credentials
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {[
                  { label: 'Customer', email: 'testcustomer@gmail.com', pass: 'Test@123' },
                  { label: 'Contractor', email: 'testcontractor@gmail.com', pass: 'Test@123' },
                  { label: 'Investor', email: 'testinvestor@gmail.com', pass: 'Test@123' },
                ].map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    onClick={() => {
                      setEmail(demo.email);
                      setPassword(demo.pass);
                      setErrorMessage('');
                    }}
                    className="py-1 px-3 rounded-full border border-[#7E8056]/45 bg-[#7E8056]/10 hover:bg-[#7E8056] hover:text-white hover:border-[#7E8056] dark:bg-[#7E8056]/15 dark:border-[#A4A77E]/40 dark:hover:bg-[#7E8056] text-[11px] font-semibold text-[#4E5034] dark:text-[#D5D8BA] transition-all cursor-pointer"
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
