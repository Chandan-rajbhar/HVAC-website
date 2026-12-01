import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  Bell,
  Edit3,
  X,
  ShieldCheck,
} from 'lucide-react';
import LocalMechanicalLogo from '../components/common/LocalMechanicalLogo';
import { TIME_SLOTS } from '../data/mockData';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

export default function ReservationConfirmedPage() {
  const { user } = useAuth();
  const location = useLocation();
  const state = location.state || {};

  const appointmentId = state.appointmentId || null;
  const [selectedDate, setSelectedDate] = useState(state.selectedDate || '2026-12-15');
  const [selectedSlot, setSelectedSlot] = useState(state.selectedSlot || TIME_SLOTS[0]);
  const [selectedRegion, setSelectedRegion] = useState(
    state.selectedRegion || 'Dallas-Fort Worth Metro'
  );
  const [smsAlerts, setSmsAlerts] = useState(
    state.smsAlerts !== undefined ? state.smsAlerts : true
  );
  const [emailAlerts, setEmailAlerts] = useState(
    state.emailAlerts !== undefined ? state.emailAlerts : true
  );

  const [modifyModalOpen, setModifyModalOpen] = useState(false);
  const [draftDate, setDraftDate] = useState(selectedDate);
  const [draftSlot, setDraftSlot] = useState(selectedSlot);
  const [draftRegion, setDraftRegion] = useState(selectedRegion);
  const [draftSmsAlerts, setDraftSmsAlerts] = useState(smsAlerts);
  const [draftEmailAlerts, setDraftEmailAlerts] = useState(emailAlerts);

  const openModifyModal = () => {
    setDraftDate(selectedDate);
    setDraftSlot(selectedSlot);
    setDraftRegion(selectedRegion);
    setDraftSmsAlerts(smsAlerts);
    setDraftEmailAlerts(emailAlerts);
    setModifyModalOpen(true);
  };

  const handleSaveModification = (e) => {
    e.preventDefault();
    setSelectedDate(draftDate);
    setSelectedSlot(draftSlot);
    setSelectedRegion(draftRegion);
    setSmsAlerts(draftSmsAlerts);
    setEmailAlerts(draftEmailAlerts);

    try {
      const formattedDate = new Date(`${draftDate}T12:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
      const storageKey = `notech_customer_reservations_${user?.email || 'guest'}`;
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(existing) && existing.length > 0) {
        const targetIndex = appointmentId
          ? existing.findIndex((item) => item.id === appointmentId)
          : 0;
        const idx = targetIndex >= 0 ? targetIndex : 0;
        const updated = existing.map((item, i) =>
          i === idx ? { ...item, date: formattedDate, time: draftSlot } : item
        );
        localStorage.setItem(storageKey, JSON.stringify(updated));
      }
    } catch {
      // ignore storage errors
    }

    setModifyModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#121315] text-slate-900 dark:text-slate-100 py-10 lg:py-16 transition-colors duration-200">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-300">

          {/* Top Action Bar: Modify & Close */}
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openModifyModal}
              className="rounded-lg border-slate-300 dark:border-white/15 bg-white dark:bg-[#181A1D] text-slate-700 dark:text-slate-200 hover:border-[#7E8056] hover:text-[#7E8056] dark:hover:text-[#A4A77E] text-xs font-semibold cursor-pointer shadow-xs"
            >
              <Edit3 className="w-3.5 h-3.5 mr-1.5" />
              <span>Modify Reservation</span>
            </Button>

            <Button
              asChild
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg border-slate-300 dark:border-white/15 bg-white dark:bg-[#181A1D] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-white/30 shadow-xs"
            >
              <Link to="/reservations" aria-label="Close confirmation">
                <X className="w-4 h-4" />
              </Link>
            </Button>
          </div>

          {/* Main Confirmation Card */}
          <Card className="overflow-hidden border-emerald-200 dark:border-emerald-500/40 bg-white dark:bg-[#181A1D] shadow-lg">
            <div className="p-6 sm:p-10 bg-gradient-to-r from-emerald-50 via-white to-emerald-50 dark:from-[#16221B] dark:via-[#18241D] dark:to-[#16221B] border-b border-emerald-200/80 dark:border-emerald-500/20 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-2 border-emerald-500/40 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold font-serif text-slate-900 dark:text-white tracking-tight">
                Installation Appointment Locked!
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                Scheduled for <strong className="text-emerald-700 dark:text-emerald-400">{selectedDate}</strong> during{' '}
                <strong className="text-slate-900 dark:text-white">{selectedSlot}</strong> in{' '}
                <strong className="text-slate-900 dark:text-white">{selectedRegion}</strong>.
              </p>
            </div>

            <CardContent className="p-6 sm:p-8 space-y-6">
              {/* Appointment Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#7E8056] dark:text-[#A4A77E]" /> Installation Date
                  </span>
                  <p className="text-sm sm:text-base font-bold font-mono text-slate-900 dark:text-white">
                    {selectedDate}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#7E8056] dark:text-[#A4A77E]" /> Arrival Window
                  </span>
                  <p className="text-sm sm:text-base font-bold font-mono text-slate-900 dark:text-white">
                    {selectedSlot}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#7E8056] dark:text-[#A4A77E]" /> Service Territory
                  </span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedRegion}
                  </p>
                </div>
              </div>

              {/* Notification & Compliance Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Bell className="w-4 h-4 text-[#7E8056] dark:text-[#C2B59B]" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Dispatch Notifications</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        SMS: {smsAlerts ? 'Enabled' : 'Off'} • Email: {emailAlerts ? 'Enabled' : 'Off'}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
                    Active
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#7E8056] dark:text-[#A4A77E]" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">No-Tech Contractor Authorized</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        4-Bay RFID Commissioning Included
                      </p>
                    </div>
                  </div>
                  <LocalMechanicalLogo className="h-7" showText={false} />
                </div>
              </div>

              {/* Card Footer */}
            </CardContent>
          </Card>

        </div>
      </div>

      {/* Modify Reservation Modal */}
      {modifyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modify-reservation-title"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-[#181A1D] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50/70 dark:bg-black/30">
              <div>
                <h2
                  id="modify-reservation-title"
                  className="text-lg font-bold font-serif text-slate-900 dark:text-white"
                >
                  Modify Installation Reservation
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update your territory, installation date, arrival window, or notification preferences.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModifyModalOpen(false)}
                aria-label="Close modify reservation dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModification} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                    Service Territory
                  </label>
                  <Select value={draftRegion} onValueChange={setDraftRegion}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select territory" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Dallas-Fort Worth Metro">Dallas-Fort Worth Metro</SelectItem>
                      <SelectItem value="Austin / Round Rock Metro">Austin / Round Rock Metro</SelectItem>
                      <SelectItem value="Houston Greater Metro">Houston Greater Metro</SelectItem>
                      <SelectItem value="San Antonio Metro">San Antonio Metro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                    Installation Date
                  </label>
                  <input
                    type="date"
                    required
                    value={draftDate}
                    min="2026-11-25"
                    max="2027-04-30"
                    onChange={(e) => setDraftDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-black/60 border border-slate-300 dark:border-white/15 focus:border-[#7E8056] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Available 3-Hour Arrival Windows
                  </label>
                  <span className="text-xs text-[#7E8056] dark:text-[#A4A77E] font-medium">8 Official Slots</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setDraftSlot(slot)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        draftSlot === slot
                          ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-sm'
                          : 'bg-slate-50 dark:bg-black/40 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#7E8056]/60'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={draftSmsAlerts}
                    onChange={(e) => setDraftSmsAlerts(e.target.checked)}
                    className="rounded accent-[#7E8056]"
                  />
                  <span>Receive real-time technician GPS arrival & dispatch SMS updates</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={draftEmailAlerts}
                    onChange={(e) => setDraftEmailAlerts(e.target.checked)}
                    className="rounded accent-[#7E8056]"
                  />
                  <span>Receive production milestone alerts & No-Tech Compliance Team inspection logs</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModifyModalOpen(false)}
                  className="rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-xl bg-[#7E8056] hover:bg-[#6D6F49] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
