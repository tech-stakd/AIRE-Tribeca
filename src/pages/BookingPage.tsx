import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, ShieldCheck, Users } from 'lucide-react';
import {
  AvailabilityBlock,
  bookingFormSchema,
  generateAvailableSlots,
  getOperatingHoursForDate,
  getResourceKeyForTreatment,
} from '../lib/bookingEngine';
import {
  AppointmentRecord,
  createAppointmentAtomic,
  fetchAvailabilityForDate,
} from '../lib/store';
import { VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const BookingPage: React.FC = () => {
  const {
    treatments,
    therapists,
    user,
    authReady,
    signInWithGoogle,
    searchParams,
    notify,
    navigate,
  } = useApp();

  const activeTreatments = useMemo(() => treatments.filter((t) => t.active), [treatments]);
  const activeTherapists = useMemo(() => therapists.filter((t) => t.active), [therapists]);

  const initialTreatmentId = searchParams.get('treatment') || activeTreatments[0]?.id || '';
  const initialGuests = Number(searchParams.get('guests')) === 2 ? 2 : 1;

  const [treatmentId, setTreatmentId] = useState(initialTreatmentId);
  const [therapistId, setTherapistId] = useState(activeTherapists[0]?.id || 'aire-assigned');
  const [guests, setGuests] = useState<1 | 2>(initialGuests);
  const [date, setDate] = useState(getTomorrowIso);
  const [timeSlot, setTimeSlot] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [bookedSlotIds, setBookedSlotIds] = useState<Set<string>>(new Set());
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState<AppointmentRecord | null>(null);

  // Sync user email/name on sign-in
  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (!treatmentId && activeTreatments.length > 0) {
      setTreatmentId(activeTreatments[0].id);
    }
  }, [activeTreatments, treatmentId]);

  const selectedTreatment = useMemo(
    () => activeTreatments.find((t) => t.id === treatmentId) || activeTreatments[0],
    [activeTreatments, treatmentId]
  );

  const selectedTherapist = useMemo(
    () => activeTherapists.find((t) => t.id === therapistId) || activeTherapists[0],
    [activeTherapists, therapistId]
  );

  // Fetch real-time availability from Firestore whenever date changes
  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setTimeSlot('');
    fetchAvailabilityForDate(date)
      .then(({ bookedSlotIds: booked, blocks: dayBlocks }) => {
        if (!active) return;
        setBookedSlotIds(booked);
        setBlocks(dayBlocks);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [date]);

  const availableSlots = useMemo(() => {
    if (!selectedTreatment) return [];
    const resourceKey = getResourceKeyForTreatment(selectedTreatment.category, therapistId);
    return generateAvailableSlots({
      date,
      durationMinutes: selectedTreatment.durationMinutes,
      resourceKey,
      bookedSlotIds,
      blocks,
    });
  }, [date, selectedTreatment, therapistId, bookedSlotIds, blocks]);

  const operatingHours = useMemo(() => getOperatingHoursForDate(date), [date]);

  const estimatedTotal = useMemo(() => {
    if (!selectedTreatment) return 0;
    if (guests === 2 && selectedTreatment.couplePriceUsd) return selectedTreatment.couplePriceUsd;
    return selectedTreatment.priceUsd * guests;
  }, [selectedTreatment, guests]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setSubmitError('');

    const parsed = bookingFormSchema.safeParse({
      treatmentId: selectedTreatment?.id || '',
      therapistId: selectedTherapist?.id || 'aire-assigned',
      date,
      timeSlot,
      guests,
      customerName,
      customerEmail,
      customerPhone,
      notes,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] || 'form');
        nextErrors[key] = issue.message;
      });
      setFormErrors(nextErrors);
      return;
    }

    if (!user) {
      setSubmitError('Please sign in with Google below so we can securely save and manage your reservation.');
      return;
    }

    if (!selectedTreatment) return;

    setSubmitting(true);
    try {
      const created = await createAppointmentAtomic({
        userId: user.uid,
        treatment: selectedTreatment,
        therapistId: selectedTherapist?.id || 'aire-assigned',
        therapistName: selectedTherapist?.name || 'Assigned by AIRE Tribeca',
        date: parsed.data.date,
        timeSlot: parsed.data.timeSlot,
        guests: parsed.data.guests,
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail,
        customerPhone: parsed.data.customerPhone,
        notes: parsed.data.notes,
      });
      setConfirmedAppointment(created);
      notify(`Reservation ${created.referenceCode} confirmed.`, 'success');
      // Refresh slot availability immediately
      const refreshed = await fetchAvailabilityForDate(date);
      setBookedSlotIds(refreshed.bookedSlotIds);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete reservation.';
      if (msg.startsWith('SLOT_CONFLICT:')) {
        setSubmitError(msg.replace('SLOT_CONFLICT:', '').trim());
        const refreshed = await fetchAvailabilityForDate(date);
        setBookedSlotIds(refreshed.bookedSlotIds);
      } else {
        setSubmitError('We could not save your reservation right now. Please verify you are signed in and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedAppointment) {
    return (
      <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-16 md:py-24">
        <div className="max-w-2xl mx-auto px-6">
          <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-3 text-[#1F3028]">
              <CheckCircle2 className="w-6 h-6" />
              <span className="text-xs tracking-[0.14em] font-medium">Reservation Confirmed</span>
            </div>

            <div className="space-y-2 border-b border-[#D9CEBC] pb-6">
              <h1 className="font-serif text-3xl sm:text-4xl">We look forward to welcoming you.</h1>
              <p className="text-sm text-[#6E665C]">
                Reference Number:{' '}
                <strong className="font-mono text-[#1C1A17] tracking-wider">
                  {confirmedAppointment.referenceCode}
                </strong>
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#6E665C]">Experience</dt>
                <dd className="font-medium text-[#1C1A17]">{confirmedAppointment.treatmentName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E665C]">Date &amp; Time</dt>
                <dd className="font-medium text-[#1C1A17] tabular-nums">
                  {confirmedAppointment.date} at {confirmedAppointment.timeSlot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E665C]">Guests</dt>
                <dd className="text-[#1C1A17] tabular-nums">{confirmedAppointment.guests}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E665C]">Status</dt>
                <dd className="text-[#1F3028] font-medium capitalize">{confirmedAppointment.status}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E665C]">Estimated Total</dt>
                <dd className="text-[#1C1A17] tabular-nums">${confirmedAppointment.totalPriceUsd}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E665C]">Location</dt>
                <dd className="text-[#1C1A17]">{VERIFIED_BUSINESS.fullAddress}</dd>
              </div>
            </dl>

            <p className="text-xs text-[#6E665C] bg-[#EFE9DD] p-4 leading-relaxed">
              Please arrive 15 minutes before your reserved time with swimwear. Robes, towels, non-slip footwear, and lockers are provided. Payment is settled directly at sanctuary reception unless online payment credentials are configured.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] cursor-pointer"
              >
                Manage in Guest Dashboard
              </button>
              <button
                type="button"
                onClick={() => setConfirmedAppointment(null)}
                className="px-5 py-3 border border-[#1C1A17]/30 text-sm text-[#1C1A17] hover:border-[#1C1A17] cursor-pointer"
              >
                Book Another Session
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-14 md:py-16 border-b border-[#D9CEBC]">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Smart Appointment Booking</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            Reserve your Tribeca thermal immersion.
          </h1>
          <p className="text-sm text-[#3D3832] leading-relaxed">
            Real-time slot locks prevent double bookings atomically. Select your experience, preferred date, and available hour below.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-14">
        <form onSubmit={handleBookingSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Form Column */}
          <div className="lg:col-span-8 space-y-10">
            {/* Step 1: Experience & Guests */}
            <div className="space-y-4">
              <h2 className="font-serif text-2xl border-b border-[#D9CEBC] pb-2">
                01. Choose Experience &amp; Party Size
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="booking-treatment" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                    Experience
                  </label>
                  <select
                    id="booking-treatment"
                    value={treatmentId}
                    onChange={(e) => setTreatmentId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm text-[#1C1A17]"
                  >
                    {activeTreatments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.durationMinutes} min · {t.isPricePublished ? `$${t.priceUsd}` : `From $${t.priceUsd}`})
                      </option>
                    ))}
                  </select>
                  {formErrors.treatmentId && <p className="text-xs text-[#8E2B2B] mt-1">{formErrors.treatmentId}</p>}
                </div>

                <div>
                  <label htmlFor="booking-guests" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                    Number of Guests
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {([1, 2] as const).map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setGuests(count)}
                        className={`py-2.5 text-sm border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          guests === count
                            ? 'bg-[#1F3028] text-[#F6F2EA] border-[#1F3028]'
                            : 'bg-[#FAF7F2] text-[#1C1A17] border-[#D9CEBC]'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{count === 1 ? '1 Guest' : '2 Guests'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="booking-therapist" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                  Therapist Preference
                </label>
                <select
                  id="booking-therapist"
                  value={therapistId}
                  onChange={(e) => setTherapistId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm text-[#1C1A17]"
                >
                  {activeTherapists.map((th) => (
                    <option key={th.id} value={th.id}>
                      {th.name} — {th.specialty}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Step 2: Date & Available Time Slots */}
            <div className="space-y-4">
              <h2 className="font-serif text-2xl border-b border-[#D9CEBC] pb-2">
                02. Select Date &amp; Available Time
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="booking-date" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                    Preferred Date
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm text-[#1C1A17] tabular-nums"
                  />
                  {formErrors.date && <p className="text-xs text-[#8E2B2B] mt-1">{formErrors.date}</p>}
                </div>
                <p className="text-xs text-[#6E665C] pb-2 tabular-nums">
                  Sanctuary hours for selected date: {operatingHours.openHour}:00 – {operatingHours.closeHour}:00
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#3D3832]">Available Start Times</p>
                {loadingSlots ? (
                  <p className="text-xs text-[#6E665C] py-4">Checking live availability…</p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setTimeSlot(slot.time)}
                        className={`py-2.5 px-2 text-xs tabular-nums border transition-colors ${
                          !slot.available
                            ? 'bg-[#EAE3D6] text-[#9A9185] border-[#D9CEBC] cursor-not-allowed line-through'
                            : timeSlot === slot.time
                              ? 'bg-[#1F3028] text-[#F6F2EA] border-[#1F3028] font-medium cursor-pointer'
                              : 'bg-[#FAF7F2] text-[#1C1A17] border-[#D9CEBC] hover:border-[#8E6E4E] cursor-pointer'
                        }`}
                        title={slot.available ? `Reserve ${slot.label}` : slot.reason}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                )}
                {formErrors.timeSlot && <p className="text-xs text-[#8E2B2B]">{formErrors.timeSlot}</p>}
              </div>
            </div>

            {/* Step 3: Guest Information */}
            <div className="space-y-4">
              <h2 className="font-serif text-2xl border-b border-[#D9CEBC] pb-2">
                03. Guest Details
              </h2>

              {authReady && !user && (
                <div className="bg-[#EFE9DD] border border-[#D9CEBC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#1C1A17]">Sign in required to confirm your reservation</p>
                    <p className="text-xs text-[#6E665C]">
                      Sign in with Google so you can view your reference code, reschedule, or cancel anytime.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium hover:bg-[#15221C] whitespace-nowrap cursor-pointer"
                  >
                    Sign In with Google
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="booking-name" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  />
                  {formErrors.customerName && <p className="text-xs text-[#8E2B2B] mt-1">{formErrors.customerName}</p>}
                </div>

                <div>
                  <label htmlFor="booking-email" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  />
                  {formErrors.customerEmail && <p className="text-xs text-[#8E2B2B] mt-1">{formErrors.customerEmail}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="booking-phone" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                    Mobile Phone (10–15 digits)
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+1 212-555-0192"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm tabular-nums"
                  />
                  {formErrors.customerPhone && <p className="text-xs text-[#8E2B2B] mt-1">{formErrors.customerPhone}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="booking-notes" className="block text-xs font-medium text-[#3D3832] mb-1.5">
                  Special Notes or Preferences (Optional)
                </label>
                <textarea
                  id="booking-notes"
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Celebration notes, pressure preferences, or arrival questions"
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Right Summary Column */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-5">
              <h2 className="font-serif text-2xl border-b border-[#EAE3D6] pb-3">Reservation Summary</h2>

              {selectedTreatment && (
                <div className="space-y-3 text-sm">
                  <p className="font-serif text-xl text-[#1C1A17]">{selectedTreatment.name}</p>
                  <div className="space-y-1.5 text-xs text-[#3D3832]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#6E665C] inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Duration</span>
                      <span className="tabular-nums">{selectedTreatment.durationMinutes} min</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6E665C] inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Date</span>
                      <span className="tabular-nums">{date}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6E665C]">Start Time</span>
                      <span className="tabular-nums">{timeSlot || 'Not selected'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6E665C]">Guests</span>
                      <span className="tabular-nums">{guests}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6E665C]">Therapist</span>
                      <span>{selectedTherapist?.name}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#EAE3D6] flex items-baseline justify-between">
                    <span className="text-xs text-[#6E665C]">Estimated Total</span>
                    <span className="font-serif text-2xl text-[#1C1A17] tabular-nums">${estimatedTotal}</span>
                  </div>
                  <p className="text-[11px] text-[#6E665C]">{selectedTreatment.priceNote}</p>
                </div>
              )}

              {submitError && (
                <div role="alert" className="text-xs text-[#8E2B2B] bg-[#F8ECEA] border border-[#DFB4AE] p-3">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Securing Time Slot…' : 'Confirm Reservation'}
              </button>

              <div className="flex items-start gap-2 text-[11px] text-[#6E665C] pt-1">
                <ShieldCheck className="w-4 h-4 text-[#1F3028] shrink-0 mt-0.5" />
                <span>Atomic database slot locking prevents double bookings. Free rescheduling available in your Guest Dashboard.</span>
              </div>
            </div>
          </aside>
        </form>
      </section>
    </div>
  );
};
