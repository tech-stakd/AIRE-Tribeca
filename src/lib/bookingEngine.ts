import { z } from 'zod';
import { TreatmentItem, VERIFIED_BUSINESS } from '../data/businessData';

export type AppointmentStatus = 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled';

export interface TimeSlotOption {
  time: string; // "HH:MM" 24h
  label: string; // "10:00 AM"
  available: boolean;
  reason?: string;
}

export interface BookingConflictRecord {
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:MM
  resourceKey: string;
  status?: AppointmentStatus;
}

export interface AvailabilityBlock {
  id: string;
  date: string; // YYYY-MM-DD
  timeSlot?: string; // if omitted, entire day is blocked
  reason: string;
}

export interface WellnessAnswers {
  goal: 'thermal_reset' | 'muscle_relief' | 'celebration' | 'calm_mind';
  touchPreference: 'water_only' | 'massage' | 'full_ritual';
  guestCount: 'solo' | 'couple';
  durationBudget: '90' | '150' | '180';
}

export interface WellnessRecommendation {
  treatment: TreatmentItem;
  matchScore: number;
  rationale: string;
}

export function formatHourLabel(hour24: number, minutes = 0): string {
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minStr = minutes.toString().padStart(2, '0');
  return `${hour12}:${minStr} ${suffix}`;
}

export function getOperatingHoursForDate(dateStr: string): { openHour: number; closeHour: number } {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return { openHour: 10, closeHour: 22 };
  }
  const dateObj = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
  const dayOfWeek = dateObj.getUTCDay(); // 0=Sun..6=Sat
  const schedule = VERIFIED_BUSINESS.hours.find((h) => h.days.includes(dayOfWeek));
  return schedule ? { openHour: schedule.openHour, closeHour: schedule.closeHour } : { openHour: 10, closeHour: 22 };
}

export function getResourceKeyForTreatment(treatmentCategory: string, therapistId?: string): string {
  if (therapistId && therapistId !== 'aire-assigned') {
    return `therapist_${therapistId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }
  if (treatmentCategory === 'Signature Rituals') return 'ritual_suite';
  if (treatmentCategory === 'Massages') return 'massage_suite';
  return 'thermal_circuit';
}

/**
 * Deterministic slot ID used as Firestore document ID in `booking_slots/{slotId}`
 * to mathematically prevent concurrent double bookings inside Firestore transactions.
 */
export function buildSlotId(date: string, timeSlot: string, resourceKey: string): string {
  const cleanDate = date.replace(/[^0-9-]/g, '');
  const cleanTime = timeSlot.replace(/[^0-9]/g, '');
  const cleanRes = resourceKey.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${cleanDate}_${cleanTime}_${cleanRes}`;
}

export function generateAvailableSlots(params: {
  date: string;
  durationMinutes: number;
  resourceKey: string;
  bookedSlotIds: Set<string>;
  blocks: AvailabilityBlock[];
}): TimeSlotOption[] {
  const { date, durationMinutes, resourceKey, bookedSlotIds, blocks } = params;
  const { openHour, closeHour } = getOperatingHoursForDate(date);
  const fullDayBlock = blocks.find((b) => b.date === date && !b.timeSlot);

  const slots: TimeSlotOption[] = [];
  const durationHours = Math.ceil(durationMinutes / 60);
  const lastStartHour = Math.max(openHour, closeHour - durationHours);

  for (let h = openHour; h <= lastStartHour; h++) {
    const time = `${h.toString().padStart(2, '0')}:00`;
    const slotId = buildSlotId(date, time, resourceKey);
    const slotBlock = blocks.find((b) => b.date === date && b.timeSlot === time);
    const isBooked = bookedSlotIds.has(slotId);

    let available = true;
    let reason: string | undefined;
    if (fullDayBlock) {
      available = false;
      reason = fullDayBlock.reason || 'Unavailable';
    } else if (slotBlock) {
      available = false;
      reason = slotBlock.reason || 'Reserved by sanctuary';
    } else if (isBooked) {
      available = false;
      reason = 'Booked';
    }

    slots.push({
      time,
      label: formatHourLabel(h, 0),
      available,
      reason,
    });
  }
  return slots;
}

export function generateBookingReference(seed?: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'AIRE-';
  let value = seed ?? Date.now() ^ Math.floor(Math.random() * 0xffffff);
  for (let i = 0; i < 6; i++) {
    value = (value * 1664525 + 1013904223) >>> 0;
    out += alphabet[value % alphabet.length];
  }
  return out;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function canCustomerModifyStatus(status: AppointmentStatus): boolean {
  return status === 'pending' || status === 'confirmed';
}

export const bookingFormSchema = z.object({
  treatmentId: z.string().min(1, 'Please select an experience.'),
  therapistId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date.'),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/, 'Select an available time slot.'),
  guests: z.number().int().min(1).max(2),
  customerName: z.string().trim().min(2, 'Enter your full name.').max(120),
  customerEmail: z.string().trim().email('Enter a valid email address.').max(160),
  customerPhone: z
    .string()
    .trim()
    .refine(isValidPhoneNumber, 'Enter a valid phone number (10–15 digits).'),
  notes: z.string().trim().max(500).optional().default(''),
});

export const enquiryFormSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email.').max(160),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || isValidPhoneNumber(v), 'Enter a valid phone number or leave blank.'),
  subject: z.string().trim().min(3, 'Enter a short subject.').max(120),
  message: z.string().trim().min(10, 'Please share a few details about your enquiry.').max(1500),
});

export const voucherFormSchema = z.object({
  treatmentId: z.string().min(1, 'Select an experience for your gift.'),
  recipientName: z.string().trim().min(2, 'Enter recipient name.').max(120),
  recipientEmail: z.string().trim().email('Enter a valid recipient email.').max(160),
  senderName: z.string().trim().min(2, 'Enter your name.').max(120),
  senderEmail: z.string().trim().email('Enter your email address.').max(160),
  personalMessage: z.string().trim().max(400).optional().default(''),
  guests: z.number().int().min(1).max(2),
});

/**
 * General informational wellness discovery engine (explicitly non-medical).
 */
export function recommendExperiences(
  answers: WellnessAnswers,
  treatments: TreatmentItem[]
): WellnessRecommendation[] {
  const active = treatments.filter((t) => t.active);
  const scored = active.map((treatment) => {
    let score = 40;
    const reasons: string[] = [];

    if (answers.touchPreference === 'water_only' && treatment.category === 'Thermal Baths') {
      score += 35;
      reasons.push('focuses exclusively on the candlelit thermal bath circuit');
    } else if (answers.touchPreference === 'massage' && treatment.category === 'Massages') {
      score += 35;
      reasons.push('pairs the thermal baths with restorative massage bodywork');
    } else if (answers.touchPreference === 'full_ritual' && treatment.category === 'Signature Rituals') {
      score += 38;
      reasons.push('offers an immersive multi-stage signature ritual');
    }

    if (answers.goal === 'celebration' && treatment.tags.includes('wine')) {
      score += 22;
      reasons.push('features the flagship private red wine bath and tasting');
    } else if (answers.goal === 'muscle_relief' && treatment.tags.includes('tension')) {
      score += 20;
      reasons.push('targets accumulated muscular tension');
    } else if (answers.goal === 'calm_mind' && (treatment.tags.includes('aromatherapy') || treatment.tags.includes('quiet'))) {
      score += 18;
      reasons.push('emphasizes quiet atmospheric calm');
    } else if (answers.goal === 'thermal_reset' && treatment.tags.includes('contrast')) {
      score += 20;
      reasons.push('centers on hot-and-cold hydrotherapy contrast');
    }

    if (answers.guestCount === 'couple' && treatment.couplePriceUsd) {
      score += 10;
      reasons.push('is also curated for two guests');
    }

    const desiredMinutes = Number(answers.durationBudget);
    const diff = Math.abs(treatment.durationMinutes - desiredMinutes);
    if (diff <= 30) {
      score += 12;
      reasons.push(`aligns closely with your ${desiredMinutes}-minute window`);
    }

    const rationale =
      reasons.length > 0
        ? `Suggested because it ${reasons.slice(0, 2).join(' and ')}.`
        : 'Includes full access to the candlelit 1883 Tribeca thermal sanctuary.';

    return {
      treatment,
      matchScore: Math.min(99, score),
      rationale,
    };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
}
