import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, CheckCircle2, ArrowRight, ArrowLeft, User, Wrench, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth, ROLE_CONFIG } from '../context/AuthContext';
import { HERO_BACKGROUNDS } from '../config/assets';

const ROLE_OPTIONS = [
  { id: 'customer', label: 'Customer', icon: User },
  { id: 'contractor', label: 'Contractor', icon: Wrench },
  { id: 'investor', label: 'Investor', icon: TrendingUp },
];

export default function SignupPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from;
  const { signup } = useAuth();
  const [signupStep, setSignupStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [accountRole, setAccountRole] = useState('customer');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [created, setCreated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [verificationMessage, setVerificationMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password.trim() || isSubmitting) return;
    if (signupStep === 1) {
      setErrorMessage('');
      setSignupStep(2);
      return;
    }
    setErrorMessage('');
    setVerificationMessage('');
    setIsSubmitting(true);

    const res = await signup({
      name: fullName,
      email,
      password,
      role: accountRole,
    });

    setIsSubmitting(false);

    if (!res?.ok) {
      setErrorMessage(res?.error || 'Unable to create account. Please try again.');
      return;
    }

    if (res.requiresEmailVerification) {
      setVerificationMessage(
        res.message || 'Account created! Please check your email to confirm your account.'
      );
      return;
    }

    setCreated(true);
    const activeRole = res.user?.role || accountRole;
    const targetRoute = ROLE_CONFIG[activeRole]?.homeRoute || '/buyers';
    setTimeout(() => {
      navigate(targetRoute);
    }, 800);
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
          {/* Left Side: Current Visual (desktop only) */}
          <div className="hidden lg:block lg:col-span-6 relative lg:min-h-[520px] bg-[#141619] overflow-hidden">
            <img
              src={HERO_BACKGROUNDS.authSignupSide}
              alt="Modern Clean Climate Modular Architecture"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

            <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end">
              <div className="space-y-2.5">
                <h2 className="text-2xl sm:text-3xl font-bold font-sans text-white leading-tight">
                  Built for Buyers, Contractors &amp;{' '}
                  <span className="text-[#A4A77E]">Partners.</span>
                </h2>
                <p className="text-xs text-slate-200 leading-relaxed max-w-xs">
                  Reserve modular HVAC units, complete EPA 608 &amp; RFID certification onboarding, or track No-Tech HVAC quality compliance.
                </p>
              </div>
            </div>
          </div>

          {/* Right Side: Clean Form */}
          <div className="lg:col-span-6 p-7 sm:p-10 lg:px-10 lg:py-10 flex flex-col justify-start text-slate-900 dark:text-white">
            <div
              key={signupStep}
              className="w-full max-w-[380px] mx-auto space-y-5 animate-in fade-in duration-200"
            >
              <div className="space-y-1 text-center">
                <h1 className="text-2xl sm:text-3xl font-bold font-sans text-slate-900 dark:text-white tracking-tight">
                  Sign Up
                </h1>
                <p className="text-[13px] text-slate-500 dark:text-slate-300 leading-relaxed">
                  Choose your account role to unlock tailored portal access.
                </p>
              </div>

              {created ? (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-xs text-emerald-700 dark:text-emerald-200">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                  <span>
                    Account created as <strong>{ROLE_CONFIG[accountRole]?.label}</strong>. Redirecting to your portal...
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5">
                  {signupStep === 1 ? (
                    <>
                      <div className="space-y-1">
                        <Label htmlFor="signup-name" className="text-slate-700 dark:text-slate-200 text-xs">Full Name</Label>
                        <Input
                          id="signup-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="David Vance"
                          className="h-9 rounded-full px-4 bg-slate-50 dark:bg-black/35 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs focus-visible:ring-[#7E8056] dark:focus-visible:ring-[#A4A77E]"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="signup-email" className="text-slate-700 dark:text-slate-200 text-xs">Email Address</Label>
                        <Input
                          id="signup-email"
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
                        <Label htmlFor="signup-password" className="text-slate-700 dark:text-slate-200 text-xs">Password</Label>
                        <div className="relative">
                          <Input
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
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
                      </div>

                      <Button
                        type="submit"
                        size="sm"
                        className="w-full h-9 rounded-full bg-[#7E8056] hover:bg-[#8E9167] text-white font-semibold text-xs shadow-md cursor-pointer"
                      >
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </>
                  ) : (
                    <>
                      {/* Step 2: Select Account Role */}
                      <div className="space-y-2">
                        <Label className="text-slate-700 dark:text-slate-200 text-xs block text-center">
                          How would you like to get started?
                        </Label>
                        <div className="space-y-2">
                          {ROLE_OPTIONS.map((role) => {
                            const Icon = role.icon;
                            const isActive = accountRole === role.id;
                            return (
                              <button
                                key={role.id}
                                type="button"
                                onClick={() => setAccountRole(role.id)}
                                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${isActive
                                  ? 'bg-[#7E8056]/10 border-[#7E8056] text-slate-900 dark:text-white shadow-xs'
                                  : 'bg-slate-50 dark:bg-black/35 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#7E8056]/50'
                                  }`}
                              >
                                <span className="flex items-center gap-2.5">
                                  <span
                                    className={`w-7 h-7 rounded-full flex items-center justify-center ${isActive
                                      ? 'bg-[#7E8056] text-white'
                                      : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                                      }`}
                                  >
                                    <Icon className="w-3.5 h-3.5" />
                                  </span>
                                  <span>{role.label}</span>
                                </span>
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${isActive
                                    ? 'border-[#7E8056] bg-[#7E8056]'
                                    : 'border-slate-300 dark:border-white/25'
                                    }`}
                                >
                                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {errorMessage && (
                        <div
                          role="alert"
                          className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-200"
                        >
                          {errorMessage}
                        </div>
                      )}

                      {verificationMessage && (
                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-200">
                          {verificationMessage}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSubmitting}
                          onClick={() => setSignupStep(1)}
                          className="h-9 rounded-full px-4 text-xs font-semibold cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                          <span>Back</span>
                        </Button>

                        <Button
                          type="submit"
                          size="sm"
                          disabled={isSubmitting}
                          className="flex-1 h-9 rounded-full bg-[#7E8056] hover:bg-[#8E9167] text-white font-semibold text-xs shadow-md cursor-pointer disabled:opacity-60"
                        >
                          <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                          <span>
                            {isSubmitting ? 'Creating Account...' : 'Create Account'}
                          </span>
                        </Button>
                      </div>
                    </>
                  )}
                </form>
              )}

              <div className="flex items-center justify-center gap-1.5 text-xs pt-1 whitespace-nowrap">
                <span className="text-slate-500 dark:text-slate-300">Already have an account?</span>
                <Link
                  to="/login"
                  state={fromPath ? { from: fromPath } : undefined}
                  className="inline-flex items-center gap-1 font-semibold text-[#7E8056] dark:text-[#C2B59B] underline hover:text-slate-900 dark:hover:text-white"
                >
                  <span>Sign in</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
