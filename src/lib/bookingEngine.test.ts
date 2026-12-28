import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_TREATMENTS } from '../data/businessData';
import {
  bookingFormSchema,
  buildSlotId,
  canCustomerModifyStatus,
  generateAvailableSlots,
  generateBookingReference,
  getOperatingHoursForDate,
  getResourceKeyForTreatment,
  isValidPhoneNumber,
  recommendExperiences,
} from './bookingEngine';

test('operating hours follow verified Tribeca Mon-Thu (10-22) and Fri-Sun (8-23) schedules', () => {
  // 2026-12-09 is Wednesday
  assert.deepEqual(getOperatingHoursForDate('2026-12-09'), { openHour: 10, closeHour: 22 });
  // 2026-12-12 is Saturday
  assert.deepEqual(getOperatingHoursForDate('2026-12-12'), { openHour: 8, closeHour: 23 });
  // 2026-12-13 is Sunday
  assert.deepEqual(getOperatingHoursForDate('2026-12-13'), { openHour: 8, closeHour: 23 });
});

test('slot generator blocks already-booked deterministic slot IDs and admin availability blocks', () => {
  const resourceKey = getResourceKeyForTreatment('Thermal Baths');
  const bookedSlot = buildSlotId('2026-12-10', '14:00', resourceKey);

  const slots = generateAvailableSlots({
    date: '2026-12-10', // Thursday: 10:00 - 22:00
    durationMinutes: 90,
    resourceKey,
    bookedSlotIds: new Set([bookedSlot]),
    blocks: [{ id: 'blk-1', date: '2026-12-10', timeSlot: '16:00', reason: 'Private maintenance' }],
  });

  const slot14 = slots.find((s) => s.time === '14:00');
  const slot16 = slots.find((s) => s.time === '16:00');
  const slot12 = slots.find((s) => s.time === '12:00');

  assert.equal(slot14?.available, false);
  assert.equal(slot14?.reason, 'Booked');
  assert.equal(slot16?.available, false);
  assert.equal(slot16?.reason, 'Private maintenance');
  assert.equal(slot12?.available, true);
});

test('full-day admin block disables every slot on that date', () => {
  const slots = generateAvailableSlots({
    date: '2026-12-11',
    durationMinutes: 90,
    resourceKey: 'thermal_circuit',
    bookedSlotIds: new Set(),
    blocks: [{ id: 'blk-day', date: '2026-12-11', reason: 'Private sanctuary buyout' }],
  });
  assert.ok(slots.length > 0);
  assert.equal(slots.every((s) => !s.available), true);
});

test('booking validation enforces valid phone numbers, email, and date formats', () => {
  assert.equal(isValidPhoneNumber('+1 (917) 563-4542'), true);
  assert.equal(isValidPhoneNumber('12345'), false);

  const valid = bookingFormSchema.safeParse({
    treatmentId: 'ancient-thermal-bath',
    therapistId: 'aire-assigned',
    date: '2026-12-15',
    timeSlot: '14:00',
    guests: 2,
    customerName: 'Elena Vance',
    customerEmail: 'elena@example.com',
    customerPhone: '+1 212-555-0192',
    notes: 'Celebrating anniversary',
  });
  assert.equal(valid.success, true);

  const invalid = bookingFormSchema.safeParse({
    treatmentId: 'ancient-thermal-bath',
    therapistId: 'aire-assigned',
    date: '15/12/2026',
    timeSlot: '2pm',
    guests: 2,
    customerName: 'A',
    customerEmail: 'not-an-email',
    customerPhone: '555',
  });
  assert.equal(invalid.success, false);
});

test('booking reference generator produces deterministic AIRE-XXXXXX format and status rules prevent editing terminal states', () => {
  const ref = generateBookingReference(123456);
  assert.match(ref, /^AIRE-[A-Z0-9]{6}$/);
  assert.equal(canCustomerModifyStatus('confirmed'), true);
  assert.equal(canCustomerModifyStatus('pending'), true);
  assert.equal(canCustomerModifyStatus('completed'), false);
  assert.equal(canCustomerModifyStatus('cancelled'), false);
});

test('informational wellness recommender ranks Wine Experience highest for celebration full ritual', () => {
  const recs = recommendExperiences(
    {
      goal: 'celebration',
      touchPreference: 'full_ritual',
      guestCount: 'couple',
      durationBudget: '180',
    },
    DEFAULT_TREATMENTS
  );
  assert.equal(recs.length, 3);
  assert.equal(recs[0].treatment.id, 'signature-wine-experience');
});
