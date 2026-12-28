import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_THERAPISTS,
  DEFAULT_TREATMENTS,
  FaqItem,
  GalleryItem,
  ReviewItem,
  TherapistItem,
  TreatmentItem,
  VERIFIED_BUSINESS,
} from '../data/businessData';
import {
  AppointmentStatus,
  AvailabilityBlock,
  buildSlotId,
  generateBookingReference,
  getResourceKeyForTreatment,
} from './bookingEngine';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface AppointmentRecord {
  id: string;
  referenceCode: string;
  userId: string;
  treatmentId: string;
  treatmentName: string;
  therapistId: string;
  therapistName: string;
  date: string;
  timeSlot: string;
  slotId: string;
  guests: number;
  totalPriceUsd: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
  status: AppointmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VoucherRecord {
  id: string;
  code: string;
  userId: string;
  treatmentId: string;
  treatmentName: string;
  amountUsd: number;
  guests: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  senderEmail: string;
  personalMessage: string;
  status: 'pending_payment' | 'issued' | 'redeemed' | 'cancelled';
  createdAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  createdAt?: unknown;
}

export interface SiteSettingsRecord {
  phone: string;
  email: string;
  weekdayHours: string;
  weekendHours: string;
  announcement: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  wishlistIds: string[];
  remindersEnabled: boolean;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsRecord = {
  phone: VERIFIED_BUSINESS.phone,
  email: VERIFIED_BUSINESS.email,
  weekdayHours: 'Monday – Thursday: 10:00 AM – 10:00 PM',
  weekendHours: 'Friday – Sunday: 8:00 AM – 11:00 PM',
  announcement: '',
};

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// === PUBLIC CATALOG READS (gracefully falls back to verified defaults if collection not yet seeded) ===

export async function fetchTreatments(): Promise<TreatmentItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'treatments'), limit(40)));
    if (snap.empty) return DEFAULT_TREATMENTS;
    return snap.docs.map((d) => {
      const data = d.data() as Partial<TreatmentItem>;
      const fallback = DEFAULT_TREATMENTS.find((t) => t.id === d.id) || DEFAULT_TREATMENTS[0];
      return {
        ...fallback,
        ...data,
        id: d.id,
      };
    });
  } catch (error) {
    console.warn('Using verified default treatments:', error);
    return DEFAULT_TREATMENTS;
  }
}

export async function fetchTherapists(): Promise<TherapistItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'therapists'), limit(30)));
    if (snap.empty) return DEFAULT_THERAPISTS;
    const rows = snap.docs.map((d) => ({ ...(d.data() as TherapistItem), id: d.id }));
    return [DEFAULT_THERAPISTS[0], ...rows.filter((r) => r.id !== 'aire-assigned')];
  } catch {
    return DEFAULT_THERAPISTS;
  }
}

export async function fetchGallery(): Promise<GalleryItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'gallery'), orderBy('order', 'asc'), limit(40)));
    if (snap.empty) return DEFAULT_GALLERY;
    return snap.docs.map((d) => ({ ...(d.data() as GalleryItem), id: d.id }));
  } catch {
    return DEFAULT_GALLERY;
  }
}

export async function fetchPublishedReviews(): Promise<ReviewItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('published', '==', true), limit(30))
    );
    return snap.docs.map((d) => ({ ...(d.data() as ReviewItem), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchAllReviewsAdmin(): Promise<ReviewItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as ReviewItem), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function fetchFaqs(): Promise<FaqItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'faqs'), orderBy('order', 'asc'), limit(40)));
    if (snap.empty) return DEFAULT_FAQS;
    return snap.docs.map((d) => ({ ...(d.data() as FaqItem), id: d.id }));
  } catch {
    return DEFAULT_FAQS;
  }
}

export async function fetchSiteSettings(): Promise<SiteSettingsRecord> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'main'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettingsRecord>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchAvailabilityForDate(date: string): Promise<{
  bookedSlotIds: Set<string>;
  blocks: AvailabilityBlock[];
}> {
  const bookedSlotIds = new Set<string>();
  const blocks: AvailabilityBlock[] = [];
  try {
    const [slotSnap, blockSnap] = await Promise.all([
      getDocs(query(collection(db, 'booking_slots'), where('date', '==', date), limit(100))),
      getDocs(query(collection(db, 'availability_blocks'), where('date', '==', date), limit(50))),
    ]);
    slotSnap.forEach((d) => bookedSlotIds.add(d.id));
    blockSnap.forEach((d) => blocks.push({ ...(d.data() as AvailabilityBlock), id: d.id }));
  } catch (error) {
    console.warn('Availability fetch notice:', error);
  }
  return { bookedSlotIds, blocks };
}

// === CUSTOMER PROFILE & WISHLIST ===

export async function syncUserProfile(uid: string, displayName: string, email: string): Promise<UserProfileRecord> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as Partial<UserProfileRecord>;
      return {
        uid,
        displayName: existing.displayName || displayName,
        email: existing.email || email,
        phone: existing.phone || '',
        wishlistIds: Array.isArray(existing.wishlistIds) ? existing.wishlistIds : [],
        remindersEnabled: existing.remindersEnabled ?? true,
      };
    }
    const initial: UserProfileRecord = {
      uid,
      displayName: displayName.slice(0, 120) || 'Guest',
      email: email.slice(0, 160),
      phone: '',
      wishlistIds: [],
      remindersEnabled: true,
    };
    await setDoc(ref, {
      ...initial,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<Pick<UserProfileRecord, 'displayName' | 'phone' | 'wishlistIds' | 'remindersEnabled'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// === ATOMIC APPOINTMENT BOOKING, RESCHEDULING & CANCELLATION ===

export async function createAppointmentAtomic(input: {
  userId: string;
  treatment: TreatmentItem;
  therapistId: string;
  therapistName: string;
  date: string;
  timeSlot: string;
  guests: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
}): Promise<AppointmentRecord> {
  const appointmentId = makeSafeId('apt');
  const resourceKey = getResourceKeyForTreatment(input.treatment.category, input.therapistId);
  const slotId = buildSlotId(input.date, input.timeSlot, resourceKey);
  const referenceCode = generateBookingReference();
  const totalPriceUsd =
    input.guests === 2 && input.treatment.couplePriceUsd
      ? input.treatment.couplePriceUsd
      : input.treatment.priceUsd * input.guests;

  const slotRef = doc(db, 'booking_slots', slotId);
  const aptRef = doc(db, 'appointments', appointmentId);

  const record: AppointmentRecord = {
    id: appointmentId,
    referenceCode,
    userId: input.userId,
    treatmentId: input.treatment.id,
    treatmentName: input.treatment.name.slice(0, 140),
    therapistId: input.therapistId,
    therapistName: input.therapistName.slice(0, 120),
    date: input.date,
    timeSlot: input.timeSlot,
    slotId,
    guests: input.guests,
    totalPriceUsd,
    customerName: input.customerName.trim().slice(0, 120),
    customerEmail: input.customerEmail.trim().slice(0, 160),
    customerPhone: input.customerPhone.trim().slice(0, 32),
    notes: input.notes.trim().slice(0, 500),
    status: 'confirmed',
  };

  try {
    await runTransaction(db, async (tx) => {
      const existingSlot = await tx.get(slotRef);
      if (existingSlot.exists()) {
        throw new Error('SLOT_CONFLICT: This time slot was just reserved. Please select another time.');
      }
      tx.set(slotRef, {
        slotId,
        appointmentId,
        userId: input.userId,
        date: input.date,
        timeSlot: input.timeSlot,
        resourceKey,
        createdAt: serverTimestamp(),
      });
      tx.set(aptRef, {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    return record;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('SLOT_CONFLICT:')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `appointments/${appointmentId}`);
  }
}

export async function rescheduleAppointmentAtomic(params: {
  appointment: AppointmentRecord;
  newDate: string;
  newTimeSlot: string;
  treatmentCategory: string;
}): Promise<AppointmentRecord> {
  const { appointment, newDate, newTimeSlot, treatmentCategory } = params;
  const resourceKey = getResourceKeyForTreatment(treatmentCategory, appointment.therapistId);
  const newSlotId = buildSlotId(newDate, newTimeSlot, resourceKey);
  const oldSlotRef = doc(db, 'booking_slots', appointment.slotId);
  const newSlotRef = doc(db, 'booking_slots', newSlotId);
  const aptRef = doc(db, 'appointments', appointment.id);

  try {
    await runTransaction(db, async (tx) => {
      if (newSlotId !== appointment.slotId) {
        const nextSnap = await tx.get(newSlotRef);
        if (nextSnap.exists()) {
          throw new Error('SLOT_CONFLICT: The selected new time slot is already reserved.');
        }
        tx.delete(oldSlotRef);
        tx.set(newSlotRef, {
          slotId: newSlotId,
          appointmentId: appointment.id,
          userId: appointment.userId,
          date: newDate,
          timeSlot: newTimeSlot,
          resourceKey,
          createdAt: serverTimestamp(),
        });
      }
      tx.update(aptRef, {
        date: newDate,
        timeSlot: newTimeSlot,
        slotId: newSlotId,
        updatedAt: serverTimestamp(),
      });
    });
    return { ...appointment, date: newDate, timeSlot: newTimeSlot, slotId: newSlotId };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('SLOT_CONFLICT:')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function cancelAppointmentAtomic(appointment: AppointmentRecord): Promise<void> {
  const slotRef = doc(db, 'booking_slots', appointment.slotId);
  const aptRef = doc(db, 'appointments', appointment.id);
  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = await tx.get(slotRef);
      if (slotSnap.exists()) {
        tx.delete(slotRef);
      }
      tx.update(aptRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function fetchUserAppointments(uid: string): Promise<AppointmentRecord[]> {
  try {
    const q = query(collection(db, 'appointments'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as AppointmentRecord), id: d.id }))
      .sort((a, b) => `${b.date} ${b.timeSlot}`.localeCompare(`${a.date} ${a.timeSlot}`));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

// === VOUCHERS & ENQUIRIES ===

export async function createVoucherRequest(input: {
  userId: string;
  treatment: TreatmentItem;
  guests: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  senderEmail: string;
  personalMessage: string;
}): Promise<VoucherRecord> {
  const id = makeSafeId('vch');
  const code = `GIFT-${generateBookingReference().replace('AIRE-', '')}`;
  const amountUsd =
    input.guests === 2 && input.treatment.couplePriceUsd
      ? input.treatment.couplePriceUsd
      : input.treatment.priceUsd * input.guests;

  const record: VoucherRecord = {
    id,
    code,
    userId: input.userId,
    treatmentId: input.treatment.id,
    treatmentName: input.treatment.name.slice(0, 140),
    amountUsd,
    guests: input.guests,
    recipientName: input.recipientName.trim().slice(0, 120),
    recipientEmail: input.recipientEmail.trim().slice(0, 160),
    senderName: input.senderName.trim().slice(0, 120),
    senderEmail: input.senderEmail.trim().slice(0, 160),
    personalMessage: input.personalMessage.trim().slice(0, 400),
    status: 'pending_payment',
  };

  try {
    await setDoc(doc(db, 'vouchers', id), {
      ...record,
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `vouchers/${id}`);
  }
}

export async function fetchUserVouchers(uid: string): Promise<VoucherRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'vouchers'), where('userId', '==', uid), limit(30)));
    return snap.docs.map((d) => ({ ...(d.data() as VoucherRecord), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'vouchers');
  }
}

export async function submitContactEnquiry(input: {
  userId?: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<EnquiryRecord> {
  const id = makeSafeId('enq');
  const record: EnquiryRecord = {
    id,
    userId: input.userId || 'guest',
    name: input.name.trim().slice(0, 120),
    email: input.email.trim().slice(0, 160),
    phone: input.phone.trim().slice(0, 32),
    subject: input.subject.trim().slice(0, 120),
    message: input.message.trim().slice(0, 1500),
    status: 'new',
  };
  try {
    await setDoc(doc(db, 'enquiries', id), {
      ...record,
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `enquiries/${id}`);
  }
}

// === ADMIN MANAGEMENT OPERATIONS (Protected by Firestore RBAC Rules) ===

export async function recordAdminAudit(
  action: string,
  targetCollection: string,
  targetId: string,
  summary: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = makeSafeId('log');
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      actorUid: user.uid,
      actorEmail: user.email || '',
      action: action.slice(0, 120),
      targetCollection: targetCollection.slice(0, 60),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', error);
  }
}

export async function checkIsAdmin(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (email && emailVerified && email.toLowerCase() === 'mrp845112@gmail.com') {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminDashboardBundle(): Promise<{
  appointments: AppointmentRecord[];
  enquiries: EnquiryRecord[];
  vouchers: VoucherRecord[];
  blocks: AvailabilityBlock[];
  auditLogs: AuditLogRecord[];
}> {
  try {
    const [aptSnap, enqSnap, vchSnap, blkSnap, logSnap] = await Promise.all([
      getDocs(query(collection(db, 'appointments'), limit(100))),
      getDocs(query(collection(db, 'enquiries'), limit(60))),
      getDocs(query(collection(db, 'vouchers'), limit(60))),
      getDocs(query(collection(db, 'availability_blocks'), limit(60))),
      getDocs(query(collection(db, 'audit_logs'), limit(50))),
    ]);

    return {
      appointments: aptSnap.docs
        .map((d) => ({ ...(d.data() as AppointmentRecord), id: d.id }))
        .sort((a, b) => `${b.date} ${b.timeSlot}`.localeCompare(`${a.date} ${a.timeSlot}`)),
      enquiries: enqSnap.docs.map((d) => ({ ...(d.data() as EnquiryRecord), id: d.id })),
      vouchers: vchSnap.docs.map((d) => ({ ...(d.data() as VoucherRecord), id: d.id })),
      blocks: blkSnap.docs.map((d) => ({ ...(d.data() as AvailabilityBlock), id: d.id })),
      auditLogs: logSnap.docs.map((d) => ({ ...(d.data() as AuditLogRecord), id: d.id })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_bundle');
  }
}

export async function adminUpdateAppointmentStatus(
  appointment: AppointmentRecord,
  newStatus: AppointmentStatus
): Promise<void> {
  try {
    if (newStatus === 'cancelled') {
      await cancelAppointmentAtomic(appointment);
    } else {
      await updateDoc(doc(db, 'appointments', appointment.id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    }
    await recordAdminAudit(
      'update_appointment_status',
      'appointments',
      appointment.id,
      `Set ${appointment.referenceCode} to ${newStatus}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function adminSaveTreatment(item: TreatmentItem): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    await setDoc(doc(db, 'treatments', id), {
      id,
      slug: item.slug.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      name: item.name.slice(0, 140),
      category: item.category,
      durationMinutes: Number(item.durationMinutes),
      priceUsd: Number(item.priceUsd),
      priceNote: item.priceNote.slice(0, 200),
      isPricePublished: Boolean(item.isPricePublished),
      shortDescription: item.shortDescription.slice(0, 500),
      fullDescription: item.fullDescription.slice(0, 2000),
      active: Boolean(item.active),
      featured: Boolean(item.featured),
      updatedAt: serverTimestamp(),
    });
    await recordAdminAudit('save_treatment', 'treatments', id, `Saved ${item.name} ($${item.priceUsd}, ${item.durationMinutes}m)`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `treatments/${id}`);
  }
}

export async function adminCreateAvailabilityBlock(date: string, timeSlot: string, reason: string): Promise<AvailabilityBlock> {
  const id = makeSafeId('blk');
  const block: AvailabilityBlock = {
    id,
    date,
    timeSlot: timeSlot.trim() || undefined,
    reason: reason.trim().slice(0, 200) || 'Sanctuary closure',
  };
  try {
    await setDoc(doc(db, 'availability_blocks', id), {
      id,
      date: block.date,
      timeSlot: block.timeSlot || '',
      reason: block.reason,
      createdAt: serverTimestamp(),
    });
    await recordAdminAudit('create_block', 'availability_blocks', id, `Blocked ${date} ${timeSlot || 'all day'}`);
    return block;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `availability_blocks/${id}`);
  }
}

export async function adminDeleteAvailabilityBlock(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'availability_blocks', id));
    await recordAdminAudit('delete_block', 'availability_blocks', id, `Removed availability block ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `availability_blocks/${id}`);
  }
}

export async function adminSaveTherapist(t: Omit<TherapistItem, 'id'> & { id?: string }): Promise<TherapistItem> {
  const id = t.id ? t.id.replace(/[^a-zA-Z0-9_-]/g, '') : makeSafeId('thp');
  const saved: TherapistItem = {
    id,
    name: t.name.trim().slice(0, 120),
    specialty: t.specialty.trim().slice(0, 160),
    bio: t.bio.trim().slice(0, 600),
    active: t.active,
  };
  try {
    await setDoc(doc(db, 'therapists', id), {
      ...saved,
      updatedAt: serverTimestamp(),
    });
    await recordAdminAudit('save_therapist', 'therapists', id, `Saved therapist ${saved.name}`);
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `therapists/${id}`);
  }
}

export async function adminSaveReview(r: Omit<ReviewItem, 'id'> & { id?: string }): Promise<ReviewItem> {
  const id = r.id ? r.id.replace(/[^a-zA-Z0-9_-]/g, '') : makeSafeId('rev');
  const saved: ReviewItem = {
    id,
    authorName: r.authorName.trim().slice(0, 100),
    rating: Math.min(5, Math.max(1, Math.round(r.rating))),
    comment: r.comment.trim().slice(0, 1000),
    visitDate: r.visitDate.trim().slice(0, 30),
    source: r.source.trim().slice(0, 60) || 'Google Maps',
    published: r.published,
  };
  try {
    await setDoc(doc(db, 'reviews', id), {
      ...saved,
      updatedAt: serverTimestamp(),
    });
    await recordAdminAudit('save_review', 'reviews', id, `Updated review by ${saved.authorName}`);
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reviews/${id}`);
  }
}

export async function adminSaveGalleryAsset(g: Omit<GalleryItem, 'id'> & { id?: string }): Promise<GalleryItem> {
  const id = g.id ? g.id.replace(/[^a-zA-Z0-9_-]/g, '') : makeSafeId('gal');
  const saved: GalleryItem = {
    id,
    title: g.title.trim().slice(0, 140),
    category: g.category,
    imageUrl: g.imageUrl.trim().slice(0, 500),
    caption: g.caption.trim().slice(0, 300),
    isVerifiedPhoto: g.isVerifiedPhoto,
    order: Number(g.order) || 10,
  };
  try {
    await setDoc(doc(db, 'gallery', id), {
      ...saved,
      updatedAt: serverTimestamp(),
    });
    await recordAdminAudit('save_gallery', 'gallery', id, `Saved gallery asset ${saved.title}`);
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${id}`);
  }
}

export async function adminSaveFaq(f: Omit<FaqItem, 'id'> & { id?: string }): Promise<FaqItem> {
  const id = f.id ? f.id.replace(/[^a-zA-Z0-9_-]/g, '') : makeSafeId('faq');
  const saved: FaqItem = {
    id,
    category: f.category,
    question: f.question.trim().slice(0, 240),
    answer: f.answer.trim().slice(0, 1500),
    order: Number(f.order) || 10,
  };
  try {
    await setDoc(doc(db, 'faqs', id), {
      ...saved,
      updatedAt: serverTimestamp(),
    });
    await recordAdminAudit('save_faq', 'faqs', id, `Saved FAQ "${saved.question.slice(0, 40)}"`);
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `faqs/${id}`);
  }
}

export async function adminSaveSiteSettings(settings: SiteSettingsRecord): Promise<void> {
  try {
    await setDoc(doc(db, 'site_settings', 'main'), {
      phone: settings.phone.trim().slice(0, 40),
      email: settings.email.trim().slice(0, 160),
      weekdayHours: settings.weekdayHours.trim().slice(0, 80),
      weekendHours: settings.weekendHours.trim().slice(0, 80),
      announcement: settings.announcement.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    await recordAdminAudit('update_site_settings', 'site_settings', 'main', 'Updated sanctuary profile and hours');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/main');
  }
}

export async function adminUpdateEnquiryStatus(id: string, status: EnquiryRecord['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', id), { status });
    await recordAdminAudit('update_enquiry', 'enquiries', id, `Marked enquiry ${id} as ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function adminUpdateVoucherStatus(id: string, status: VoucherRecord['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'vouchers', id), { status });
    await recordAdminAudit('update_voucher', 'vouchers', id, `Marked voucher ${id} as ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vouchers/${id}`);
  }
}
