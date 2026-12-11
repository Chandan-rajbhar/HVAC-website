import React, { useEffect, useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Bell,
  Moon,
  Sun,
  ShieldCheck,
  Save,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AccountSettingsTab({ user }) {
  const { isDark, toggleTheme } = useTheme();
  const { changePassword } = useAuth();
  const { showToast } = useToast();
  const prefsKey = `notech_account_prefs_${user?.id || user?.email || 'guest'}`;

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');

  // Preferences State
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [marketingUpdates, setMarketingUpdates] = useState(false);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(prefsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.emailAlerts === 'boolean') setEmailAlerts(parsed.emailAlerts);
        if (typeof parsed.smsAlerts === 'boolean') setSmsAlerts(parsed.smsAlerts);
        if (typeof parsed.marketingUpdates === 'boolean') setMarketingUpdates(parsed.marketingUpdates);
      }
    } catch {
      // ignore storage errors
    }
  }, [prefsKey]);

  const getStrength = (pwd) => {
    if (!pwd) return { label: '', pct: 0, color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    if (score <= 1) return { label: 'Weak', pct: 30, color: 'bg-red-500' };
    if (score === 2) return { label: 'Fair', pct: 60, color: 'bg-amber-500' };
    if (score === 3) return { label: 'Good', pct: 80, color: 'bg-[#7E8056]' };
    return { label: 'Strong', pct: 100, color: 'bg-emerald-500' };
  };

  const strength = getStrength(newPassword);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdSuccess('');
    setPwdError('');

    if (!currentPassword.trim()) {
      setPwdError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPwdError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    setPwdSaving(true);
    try {
      const res = await changePassword({
        currentPassword,
        newPassword,
      });
      if (!res?.ok) {
        setPwdError(res?.error || 'Unable to update password right now.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdSuccess('');
      showToast('Password updated', 'success');
    } catch (err) {
      setPwdError(err?.message || 'Unable to update password right now. Please sign in again and retry.');
    } finally {
      setPwdSaving(false);
    }
  };

  const handleSavePrefs = () => {
    try {
      localStorage.setItem(
        prefsKey,
        JSON.stringify({ emailAlerts, smsAlerts, marketingUpdates })
      );
      setPrefsSavedMsg('');
      showToast('Preferences saved', 'success');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
            Account Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage your password security, notification preferences, and portal appearance.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          Account Protected
        </span>
      </div>

      {/* Change Password Card */}
      <form
        onSubmit={handleChangePassword}
        className="p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Change Password
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Use at least 6 characters with a mix of letters, numbers, and symbols.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrentPwd ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPwd((v) => !v)}
                aria-label={showCurrentPwd ? 'Hide current password' : 'Show current password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20"
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((v) => !v)}
                aria-label={showNewPwd ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {newPassword && (
              <div className="space-y-1 pt-0.5">
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strength.color}`}
                    style={{ width: `${strength.pct}%` }}
                  />
                </div>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  Password strength: <span className="font-semibold">{strength.label}</span>
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPwd ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border bg-white dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  confirmPassword && newPassword !== confirmPassword
                    ? 'border-red-400 dark:border-red-500/60 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-[#7E8056]/20'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPwd((v) => !v)}
                aria-label={showConfirmPwd ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {confirmPassword && (
              <p
                className={`text-[11px] font-medium flex items-center gap-1 pt-0.5 ${
                  newPassword === confirmPassword
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {newPassword === confirmPassword ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 flex-shrink-0" />
                    <span>Passwords match</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                    <span>Passwords do not match</span>
                  </>
                )}
              </p>
            )}
          </div>
        </div>

        {pwdError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300 font-medium">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{pwdError}</span>
          </div>
        )}
        {pwdSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{pwdSuccess}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pwdSaving || !currentPassword || !newPassword || !confirmPassword}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{pwdSaving ? 'Updating...' : 'Update Password'}</span>
          </button>
        </div>
      </form>

      {/* Notification & Appearance Preferences Card */}
      <div className="p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/[0.02] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Notifications &amp; Appearance
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Choose how you receive order, dispatch, and warranty alerts.
              </p>
            </div>
          </div>
          {prefsSavedMsg && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {prefsSavedMsg}
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/10 text-xs">
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-100">
                Email Notifications
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Receive reservation receipts, build stage updates, and invoices.
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="w-4 h-4 accent-[#7E8056] rounded cursor-pointer"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-100">
                SMS Dispatch Alerts
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Get text reminders for installation windows and technician arrival.
              </p>
            </div>
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="w-4 h-4 accent-[#7E8056] rounded cursor-pointer"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-100">
                Product &amp; Maintenance Reminders
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Seasonal filter reminders and modular compartment swap notices.
              </p>
            </div>
            <input
              type="checkbox"
              checked={marketingUpdates}
              onChange={(e) => setMarketingUpdates(e.target.checked)}
              className="w-4 h-4 accent-[#7E8056] rounded cursor-pointer"
            />
          </label>

          <div className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {isDark ? (
                <Moon className="w-4 h-4 text-[#C2B59B]" />
              ) : (
                <Sun className="w-4 h-4 text-[#7E8056]" />
              )}
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Portal Theme
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Currently using {isDark ? 'Dark' : 'Light'} mode.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Switch to {isDark ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleSavePrefs}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-900 dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Preferences</span>
          </button>
        </div>
      </div>
    </div>
  );
}
