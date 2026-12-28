import React, { useEffect, useState } from 'react';
import { Bell, Calendar, Heart, LogOut, RefreshCw, X } from 'lucide-react';
import {
  AvailabilityBlock,
  canCustomerModifyStatus,
  generateAvailableSlots,
  getResourceKeyForTreatment,
} from '../lib/bookingEngine';
import {
  AppointmentRecord,
  cancelAppointmentAtomic,
  fetchAvailabilityForDate,
  fetchUserAppointments,
  fetchUserVouchers,
  rescheduleAppointmentAtomic,
  updateUserProfileFields,
  VoucherRecord,
} from '../lib/store';
import { useApp } from '../context/AppContext';

export const CustomerDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    profile,
    treatments,
    wishlistIds,
    toggleWishlist,
    logout,
    signInWithGoogle,
    notify,
    navigate,
  } = useApp();

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [remindersEnabled, setRemindersEnabled] = useState(profile?.remindersEnabled ?? true);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentRecord | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState('');
  const [slotPool, setSlotPool] = useState<Set<string>>(new Set());
  const [slotBlocks, setSlotBlocks] = useState<AvailabilityBlock[]>([]);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  useEffect(() => {
    setRemindersEnabled(profile?.remindersEnabled ?? true);
  }, [profile]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [apts, vchs] = await Promise.all([
        fetchUserAppointments(user.uid),
        fetchUserVouchers(user.uid),
      ]);
      setAppointments(apts);
      setVouchers(vchs);
    } catch {
      notify('Could not load your dashboard records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      loadData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    if (!rescheduleTarget || !newDate) return;
    fetchAvailabilityForDate(newDate).then(({ bookedSlotIds, blocks }) => {
      setSlotPool(bookedSlotIds);
      setSlotBlocks(blocks);
    });
  }, [rescheduleTarget, newDate]);

  if (!authReady) {
    return <div className="max-w-5xl mx-auto px-6 py-24 text-sm text-[#6E665C]">Loading account…</div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="font-serif text-4xl">Guest Dashboard</h1>
        <p className="text-sm text-[#6E665C]">
          Sign in with Google to view your booking history, reschedule upcoming sessions, and access your saved rituals.
        </p>
        <button
          type="button"
          onClick={() => signInWithGoogle()}
          className="px-6 py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const savedTreatments = treatments.filter((t) => wishlistIds.includes(t.id));

  const handleCancel = async (apt: AppointmentRecord) => {
    setBusyActionId(apt.id);
    try {
      await cancelAppointmentAtomic(apt);
      setAppointments((prev) =>
        prev.map((a) => (a.id === apt.id ? { ...a, status: 'cancelled' } : a))
      );
      notify(`Reservation ${apt.referenceCode} cancelled and time slot released.`, 'info');
    } catch {
      notify('Unable to cancel this reservation.', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  const openReschedule = (apt: AppointmentRecord) => {
    setRescheduleTarget(apt);
    setNewDate(apt.date);
    setNewSlot('');
  };

  const confirmReschedule = async () => {
    if (!rescheduleTarget || !newDate || !newSlot) return;
    const treatment = treatments.find((t) => t.id === rescheduleTarget.treatmentId);
    setBusyActionId(rescheduleTarget.id);
    try {
      const updated = await rescheduleAppointmentAtomic({
        appointment: rescheduleTarget,
        newDate,
        newTimeSlot: newSlot,
        treatmentCategory: treatment?.category || 'Thermal Baths',
      });
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setRescheduleTarget(null);
      notify(`Reservation ${updated.referenceCode} moved to ${newDate} at ${newSlot}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reschedule.';
      notify(msg.replace('SLOT_CONFLICT:', '').trim(), 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  const toggleReminders = async () => {
    const next = !remindersEnabled;
    setRemindersEnabled(next);
    try {
      await updateUserProfileFields(user.uid, { remindersEnabled: next });
      notify(next ? 'Appointment reminders enabled.' : 'Appointment reminders paused.', 'info');
    } catch {
      setRemindersEnabled(!next);
    }
  };

  const rescheduleSlots = rescheduleTarget
    ? generateAvailableSlots({
        date: newDate,
        durationMinutes:
          treatments.find((t) => t.id === rescheduleTarget.treatmentId)?.durationMinutes || 90,
        resourceKey: getResourceKeyForTreatment(
          treatments.find((t) => t.id === rescheduleTarget.treatmentId)?.category || 'Thermal Baths',
          rescheduleTarget.therapistId
        ),
        bookedSlotIds: slotPool,
        blocks: slotBlocks,
      })
    : [];

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-14">
      <div className="max-w-7xl mx-auto px-6 md:px-10 space-y-12">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[#D9CEBC] pb-8">
          <div className="space-y-1">
            <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Guest Dashboard</p>
            <h1 className="font-serif text-4xl font-normal">
              Welcome, {user.displayName || 'Guest'}
            </h1>
            <p className="text-xs text-[#6E665C]">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleReminders}
              aria-pressed={remindersEnabled}
              className="px-4 py-2 border border-[#D9CEBC] bg-[#FAF7F2] text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-[#8E6E4E]" />
              <span>Reminders: {remindersEnabled ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium cursor-pointer"
            >
              New Reservation
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="px-4 py-2 text-xs text-[#6E665C] hover:text-[#1C1A17] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Appointments Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl">Your Reservations</h2>
            <span className="text-xs text-[#6E665C] tabular-nums">{appointments.length} total</span>
          </div>

          {loading ? (
            <p className="text-sm text-[#6E665C]">Loading reservations…</p>
          ) : appointments.length === 0 ? (
            <div className="border border-[#D9CEBC] bg-[#FAF7F2] p-8 space-y-3">
              <p className="font-serif text-xl">No reservations yet</p>
              <p className="text-sm text-[#6E665C]">
                Reserve your candlelit thermal bath circuit or signature ritual at 88 Franklin Street.
              </p>
              <button
                type="button"
                onClick={() => navigate('/booking')}
                className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium cursor-pointer"
              >
                Explore Available Times
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="border border-[#D9CEBC] bg-[#FAF7F2] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-[#6E665C] flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="font-mono text-[#1C1A17]">{apt.referenceCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize font-medium text-[#1F3028]">{apt.status.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{apt.date} at {apt.timeSlot}</span>
                    </div>
                    <h3 className="font-serif text-2xl text-[#1C1A17]">{apt.treatmentName}</h3>
                    <p className="text-xs text-[#6E665C] tabular-nums">
                      {apt.guests} {apt.guests === 1 ? 'guest' : 'guests'} · {apt.therapistName} · Estimated ${apt.totalPriceUsd}
                    </p>
                  </div>

                  {canCustomerModifyStatus(apt.status) && (
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={busyActionId === apt.id}
                        onClick={() => openReschedule(apt)}
                        className="px-4 py-2 border border-[#1C1A17]/30 text-xs text-[#1C1A17] hover:border-[#1C1A17] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reschedule</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === apt.id}
                        onClick={() => handleCancel(apt)}
                        className="px-4 py-2 border border-[#B05C52] text-xs text-[#8E2B2B] hover:bg-[#F8ECEA] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Saved Wishlist & Vouchers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-4 border-t border-[#D9CEBC]">
          <section className="space-y-4">
            <h2 className="font-serif text-2xl">Saved Experiences</h2>
            {savedTreatments.length === 0 ? (
              <p className="text-sm text-[#6E665C]">You haven’t saved any experiences yet.</p>
            ) : (
              <div className="space-y-3">
                {savedTreatments.map((item) => (
                  <div
                    key={item.id}
                    className="border border-[#D9CEBC] bg-[#FAF7F2] p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-serif text-xl">{item.name}</p>
                      <p className="text-xs text-[#6E665C] tabular-nums">
                        {item.durationMinutes} min · {item.isPricePublished ? `$${item.priceUsd}` : `From $${item.priceUsd}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/booking?treatment=${item.id}`)}
                        className="px-3.5 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs cursor-pointer"
                      >
                        Book
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-2 text-[#6E665C] hover:text-[#1C1A17] cursor-pointer"
                      >
                        <Heart className="w-4 h-4 fill-[#8E6E4E] text-[#8E6E4E]" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl">Gift Vouchers</h2>
            {vouchers.length === 0 ? (
              <p className="text-sm text-[#6E665C]">No gift voucher requests yet.</p>
            ) : (
              <div className="space-y-3">
                {vouchers.map((v) => (
                  <div key={v.id} className="border border-[#D9CEBC] bg-[#FAF7F2] p-4 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#6E665C]">
                      <span className="font-mono text-[#1C1A17]">{v.code}</span>
                      <span className="capitalize">{v.status.replace('_', ' ')}</span>
                    </div>
                    <p className="font-serif text-lg">{v.treatmentName}</p>
                    <p className="text-xs text-[#6E665C] tabular-nums">
                      For {v.recipientName} · ${v.amountUsd}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reschedule appointment"
          className="fixed inset-0 z-50 bg-[#141210]/75 flex items-center justify-center p-4"
        >
          <div className="bg-[#F6F2EA] border border-[#D9CEBC] max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#D9CEBC] pb-3">
              <div>
                <h2 className="font-serif text-2xl">Reschedule {rescheduleTarget.referenceCode}</h2>
                <p className="text-xs text-[#6E665C]">{rescheduleTarget.treatmentName}</p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                aria-label="Close reschedule modal"
                className="p-2 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="reschedule-date" className="block text-xs font-medium mb-1.5">
                New Date
              </label>
              <input
                id="reschedule-date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={newDate}
                onChange={(e) => {
                  setNewDate(e.target.value);
                  setNewSlot('');
                }}
                className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Select New Time
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                {rescheduleSlots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setNewSlot(slot.time)}
                    className={`py-2 text-xs border tabular-nums ${
                      !slot.available
                        ? 'bg-[#EAE3D6] text-[#9A9185] line-through cursor-not-allowed'
                        : newSlot === slot.time
                          ? 'bg-[#1F3028] text-[#F6F2EA] border-[#1F3028] cursor-pointer'
                          : 'bg-[#FAF7F2] border-[#D9CEBC] cursor-pointer'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 border border-[#D9CEBC] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newSlot || busyActionId === rescheduleTarget.id}
                onClick={confirmReschedule}
                className="px-5 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                Confirm New Time
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
