import React, { useEffect, useState } from 'react';
import { Lock, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import {
  FaqItem,
  GalleryItem,
  ReviewItem,
  TreatmentItem,
} from '../data/businessData';
import { AppointmentStatus, AvailabilityBlock } from '../lib/bookingEngine';
import {
  adminCreateAvailabilityBlock,
  adminDeleteAvailabilityBlock,
  adminSaveFaq,
  adminSaveGalleryAsset,
  adminSaveReview,
  adminSaveSiteSettings,
  adminSaveTherapist,
  adminSaveTreatment,
  adminUpdateAppointmentStatus,
  adminUpdateEnquiryStatus,
  adminUpdateVoucherStatus,
  AppointmentRecord,
  AuditLogRecord,
  EnquiryRecord,
  fetchAdminDashboardBundle,
  fetchAllReviewsAdmin,
  SiteSettingsRecord,
  VoucherRecord,
} from '../lib/store';
import { useApp } from '../context/AppContext';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'treatments'
  | 'availability'
  | 'therapists'
  | 'content'
  | 'inbox'
  | 'settings';

const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'treatments', label: 'Treatments' },
  { id: 'availability', label: 'Availability' },
  { id: 'therapists', label: 'Therapists' },
  { id: 'content', label: 'Gallery, Reviews & FAQs' },
  { id: 'inbox', label: 'Enquiries & Vouchers' },
  { id: 'settings', label: 'Settings & Audit' },
];

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    treatments,
    therapists,
    gallery,
    faqs,
    siteSettings,
    refreshPublicData,
    notify,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [allReviews, setAllReviews] = useState<ReviewItem[]>([]);

  // Form states for Admin actions
  const [blockDate, setBlockDate] = useState('');
  const [blockTime, setBlockTime] = useState('');
  const [blockReason, setBlockReason] = useState('Private sanctuary event');

  const [newTherapistName, setNewTherapistName] = useState('');
  const [newTherapistSpec, setNewTherapistSpec] = useState('');

  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');

  const [newGalleryTitle, setNewGalleryTitle] = useState('');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryCat, setNewGalleryCat] = useState<GalleryItem['category']>('Architecture');

  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [newFaqCat, setNewFaqCat] = useState<FaqItem['category']>('Booking');

  const [settingsDraft, setSettingsDraft] = useState<SiteSettingsRecord>(siteSettings);
  const [editingTreatment, setEditingTreatment] = useState<TreatmentItem | null>(null);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const loadAdminBundle = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [bundle, revRows] = await Promise.all([
        fetchAdminDashboardBundle(),
        fetchAllReviewsAdmin(),
      ]);
      setAppointments(bundle.appointments);
      setEnquiries(bundle.enquiries);
      setVouchers(bundle.vouchers);
      setBlocks(bundle.blocks);
      setAuditLogs(bundle.auditLogs);
      setAllReviews(revRows);
    } catch {
      notify('Unable to load some admin collections. Verify Firestore rules are deployed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminBundle();
    }
  }, [authReady, isAdmin]);

  if (!authReady) {
    return <div className="max-w-5xl mx-auto px-6 py-24 text-sm text-[#6E665C]">Verifying credentials…</div>;
  }

  // Strict server-rule-aligned RBAC Gate
  if (!user || !isAdmin) {
    return (
      <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-24">
        <div className="max-w-lg mx-auto px-6">
          <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-8 sm:p-10 space-y-5">
            <div className="flex items-center gap-2 text-[#8E6E4E]">
              <Lock className="w-5 h-5" />
              <span className="text-xs tracking-[0.14em] font-medium">Restricted Sanctuary Portal</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl">Administrator Authentication Required</h1>
            <p className="text-sm text-[#6E665C] leading-relaxed">
              {user
                ? `Signed in as ${user.email}. This account does not have sanctuary administrator permissions. All admin queries and mutations are strictly enforced by Firestore security rules.`
                : 'Sign in with an authorized administrator Google account to access booking operations, pricing controls, availability blocks, and audit logs.'}
            </p>
            {!user && (
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="px-6 py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] cursor-pointer"
              >
                Admin Sign In with Google
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const confirmedCount = appointments.filter((a) => a.status === 'confirmed' || a.status === 'pending').length;
  const estRevenue = appointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + (Number(a.totalPriceUsd) || 0), 0);
  const openEnquiries = enquiries.filter((e) => e.status === 'new').length;

  const handleStatusChange = async (apt: AppointmentRecord, status: AppointmentStatus) => {
    try {
      await adminUpdateAppointmentStatus(apt, status);
      setAppointments((prev) => prev.map((a) => (a.id === apt.id ? { ...a, status } : a)));
      notify(`Updated ${apt.referenceCode} to ${status}.`, 'success');
    } catch {
      notify('Status update failed.', 'error');
    }
  };

  const handleSaveTreatmentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTreatment) return;
    try {
      await adminSaveTreatment(editingTreatment);
      await refreshPublicData();
      setEditingTreatment(null);
      notify(`Saved ${editingTreatment.name}.`, 'success');
    } catch {
      notify('Could not save treatment.', 'error');
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockDate) return;
    try {
      const created = await adminCreateAvailabilityBlock(blockDate, blockTime, blockReason);
      setBlocks((prev) => [created, ...prev]);
      setBlockDate('');
      setBlockTime('');
      notify('Availability block added.', 'success');
    } catch {
      notify('Unable to create availability block.', 'error');
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      await adminDeleteAvailabilityBlock(id);
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      notify('Availability block removed.', 'info');
    } catch {
      notify('Failed to remove block.', 'error');
    }
  };

  const handleAddTherapist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTherapistName.trim()) return;
    try {
      await adminSaveTherapist({
        name: newTherapistName,
        specialty: newTherapistSpec || 'Certified Thermal & Massage Specialist',
        bio: 'Sanctuary specialist added via Admin Portal.',
        active: true,
      });
      await refreshPublicData();
      setNewTherapistName('');
      setNewTherapistSpec('');
      notify('Therapist added to roster.', 'success');
    } catch {
      notify('Unable to add therapist.', 'error');
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewAuthor.trim() || !newReviewComment.trim()) return;
    try {
      const saved = await adminSaveReview({
        authorName: newReviewAuthor,
        rating: newReviewRating,
        comment: newReviewComment,
        visitDate: new Date().toISOString().slice(0, 10),
        source: 'Google Maps (Admin Verified)',
        published: true,
      });
      setAllReviews((prev) => [saved, ...prev]);
      await refreshPublicData();
      setNewReviewAuthor('');
      setNewReviewComment('');
      notify('Verified review published.', 'success');
    } catch {
      notify('Unable to save review.', 'error');
    }
  };

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGalleryTitle.trim() || !newGalleryUrl.trim()) return;
    if (!/^https?:\/\//i.test(newGalleryUrl.trim()) && !newGalleryUrl.trim().startsWith('/')) {
      notify('Image URL must start with https:// or /', 'error');
      return;
    }
    try {
      await adminSaveGalleryAsset({
        title: newGalleryTitle,
        category: newGalleryCat,
        imageUrl: newGalleryUrl.trim(),
        caption: 'Verified sanctuary photograph uploaded by administration.',
        isVerifiedPhoto: true,
        order: gallery.length + 1,
      });
      await refreshPublicData();
      setNewGalleryTitle('');
      setNewGalleryUrl('');
      notify('Gallery photograph added.', 'success');
    } catch {
      notify('Unable to add gallery photo.', 'error');
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQ.trim() || !newFaqA.trim()) return;
    try {
      await adminSaveFaq({
        category: newFaqCat,
        question: newFaqQ,
        answer: newFaqA,
        order: faqs.length + 1,
      });
      await refreshPublicData();
      setNewFaqQ('');
      setNewFaqA('');
      notify('FAQ entry saved.', 'success');
    } catch {
      notify('Unable to save FAQ.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveSiteSettings(settingsDraft);
      await refreshPublicData();
      notify('Sanctuary settings updated.', 'success');
    } catch {
      notify('Unable to update settings.', 'error');
    }
  };

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-12">
      <div className="max-w-7xl mx-auto px-6 md:px-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D9CEBC] pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#1F3028] font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Authorized Administrator · {user.email}</span>
            </div>
            <h1 className="font-serif text-4xl font-normal">Sanctuary Operations Portal</h1>
          </div>
          <button
            type="button"
            onClick={() => loadAdminBundle()}
            className="px-4 py-2 border border-[#D9CEBC] bg-[#FAF7F2] text-xs inline-flex items-center gap-2 self-start md:self-end cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </header>

        {/* Admin Section Tabs */}
        <nav aria-label="Admin Portal Sections" className="flex flex-wrap gap-2 border-b border-[#D9CEBC] pb-4">
          {ADMIN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs whitespace-nowrap cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[#1F3028] text-[#F6F2EA] font-medium'
                  : 'bg-[#EAE3D6] text-[#3D3832] hover:bg-[#D9CEBC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Total Reservations', value: String(appointments.length) },
                { label: 'Upcoming Active', value: String(confirmedCount) },
                { label: 'Estimated Revenue', value: `$${estRevenue.toLocaleString()}` },
                { label: 'New Guest Enquiries', value: String(openEnquiries) },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-2">
                  <p className="text-xs text-[#6E665C]">{kpi.label}</p>
                  <p className="font-serif text-4xl text-[#1C1A17] tabular-nums">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Recent Appointments</h2>
              {appointments.length === 0 ? (
                <p className="text-sm text-[#6E665C]">No appointments booked yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#D9CEBC] text-[#6E665C]">
                        <th className="py-2.5 pr-4">Reference</th>
                        <th className="py-2.5 pr-4">Guest</th>
                        <th className="py-2.5 pr-4">Experience</th>
                        <th className="py-2.5 pr-4">Schedule</th>
                        <th className="py-2.5 pr-4">Total</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE3D6]">
                      {appointments.slice(0, 8).map((apt) => (
                        <tr key={apt.id}>
                          <td className="py-3 pr-4 font-mono">{apt.referenceCode}</td>
                          <td className="py-3 pr-4">{apt.customerName}</td>
                          <td className="py-3 pr-4">{apt.treatmentName}</td>
                          <td className="py-3 pr-4 tabular-nums">{apt.date} · {apt.timeSlot}</td>
                          <td className="py-3 pr-4 tabular-nums">${apt.totalPriceUsd}</td>
                          <td className="py-3 capitalize font-medium text-[#1F3028]">{apt.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {tab === 'bookings' && (
          <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
            <h2 className="font-serif text-2xl">All Appointments &amp; Status Control</h2>
            {appointments.length === 0 ? (
              <p className="text-sm text-[#6E665C]">No appointments recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="border border-[#D9CEBC] bg-[#F6F2EA] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap gap-2 text-[#6E665C] tabular-nums">
                        <span className="font-mono text-[#1C1A17]">{apt.referenceCode}</span>
                        <span>·</span>
                        <span>{apt.date} at {apt.timeSlot}</span>
                        <span>·</span>
                        <span>${apt.totalPriceUsd} ({apt.guests} guest{apt.guests > 1 ? 's' : ''})</span>
                      </div>
                      <p className="font-serif text-xl text-[#1C1A17]">{apt.treatmentName}</p>
                      <p className="text-[#3D3832]">
                        {apt.customerName} · {apt.customerEmail} · <span className="tabular-nums">{apt.customerPhone}</span>
                      </p>
                      {apt.notes && <p className="text-[#6E665C] italic">Note: {apt.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label htmlFor={`status-${apt.id}`} className="sr-only">
                        Update status for {apt.referenceCode}
                      </label>
                      <select
                        id={`status-${apt.id}`}
                        value={apt.status}
                        onChange={(e) => handleStatusChange(apt, e.target.value as AppointmentStatus)}
                        className="px-3 py-2 bg-[#FAF7F2] border border-[#D9CEBC] text-xs"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="checked_in">Checked In</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled (releases slot)</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TREATMENTS TAB */}
        {tab === 'treatments' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {treatments.map((t) => (
                <div key={t.id} className="bg-[#FAF7F2] border border-[#D9CEBC] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-[#6E665C] tabular-nums">
                      {t.category} · {t.durationMinutes} min · ${t.priceUsd}
                    </div>
                    <h3 className="font-serif text-2xl">{t.name}</h3>
                    <p className="text-xs text-[#6E665C]">{t.priceNote}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#EAE3D6]">
                    <span className="text-xs text-[#1F3028]">{t.active ? 'Active' : 'Hidden'}</span>
                    <button
                      type="button"
                      onClick={() => setEditingTreatment({ ...t })}
                      className="px-3.5 py-1.5 border border-[#1C1A17]/30 text-xs hover:border-[#1C1A17] cursor-pointer"
                    >
                      Edit Rate &amp; Details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {editingTreatment && (
              <form
                onSubmit={handleSaveTreatmentEdit}
                className="bg-[#FAF7F2] border border-[#1F3028] p-6 space-y-4"
              >
                <h3 className="font-serif text-2xl">Editing: {editingTreatment.name}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Price (USD)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingTreatment.priceUsd}
                      onChange={(e) => setEditingTreatment({ ...editingTreatment, priceUsd: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Duration (minutes)</label>
                    <input
                      type="number"
                      min={15}
                      value={editingTreatment.durationMinutes}
                      onChange={(e) => setEditingTreatment({ ...editingTreatment, durationMinutes: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Pricing Transparency Note</label>
                    <input
                      type="text"
                      value={editingTreatment.priceNote}
                      onChange={(e) => setEditingTreatment({ ...editingTreatment, priceNote: e.target.value })}
                      className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-6 text-xs">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingTreatment.isPricePublished}
                      onChange={(e) => setEditingTreatment({ ...editingTreatment, isPricePublished: e.target.checked })}
                    />
                    <span>Mark price as verified published rate</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingTreatment.active}
                      onChange={(e) => setEditingTreatment({ ...editingTreatment, active: e.target.checked })}
                    />
                    <span>Visible for booking</span>
                  </label>
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="px-5 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium cursor-pointer">
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTreatment(null)}
                    className="px-4 py-2 border border-[#D9CEBC] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* AVAILABILITY TAB */}
        {tab === 'availability' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={handleAddBlock} className="lg:col-span-5 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Block Date or Time Slot</h2>
              <div>
                <label htmlFor="blk-date" className="block text-xs font-medium mb-1">Date</label>
                <input
                  id="blk-date"
                  type="date"
                  required
                  value={blockDate}
                  onChange={(e) => setBlockDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label htmlFor="blk-time" className="block text-xs font-medium mb-1">
                  Specific Hour (leave blank to block entire day)
                </label>
                <input
                  id="blk-time"
                  type="text"
                  placeholder="e.g. 14:00 or blank"
                  value={blockTime}
                  onChange={(e) => setBlockTime(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label htmlFor="blk-reason" className="block text-xs font-medium mb-1">Reason</label>
                <input
                  id="blk-reason"
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <button type="submit" className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Availability Block</span>
              </button>
            </form>

            <div className="lg:col-span-7 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Active Blackout Blocks</h2>
              {blocks.length === 0 ? (
                <p className="text-sm text-[#6E665C]">No dates or hours are currently blocked.</p>
              ) : (
                <div className="space-y-2.5">
                  {blocks.map((blk) => (
                    <div key={blk.id} className="border border-[#D9CEBC] bg-[#F6F2EA] p-4 flex items-center justify-between">
                      <div className="text-xs space-y-0.5">
                        <p className="font-medium text-[#1C1A17] tabular-nums">
                          {blk.date} · {blk.timeSlot || 'Full Day'}
                        </p>
                        <p className="text-[#6E665C]">{blk.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlock(blk.id)}
                        aria-label={`Remove block ${blk.date}`}
                        className="p-2 text-[#8E2B2B] hover:bg-[#F8ECEA] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* THERAPISTS TAB */}
        {tab === 'therapists' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={handleAddTherapist} className="lg:col-span-5 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Add Therapist (Editable Placeholder)</h2>
              <p className="text-xs text-[#6E665C] leading-relaxed">
                AIRE Ancient Baths does not publish individual therapist rosters publicly. Add verified staff here only if you wish guests to request a specific specialist during booking.
              </p>
              <div>
                <label className="block text-xs font-medium mb-1">Specialist Name</label>
                <input
                  type="text"
                  required
                  value={newTherapistName}
                  onChange={(e) => setNewTherapistName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Specialty</label>
                <input
                  type="text"
                  value={newTherapistSpec}
                  onChange={(e) => setNewTherapistSpec(e.target.value)}
                  placeholder="e.g. Deep Relaxation & Aromatherapy"
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <button type="submit" className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium cursor-pointer">
                Save Specialist
              </button>
            </form>

            <div className="lg:col-span-7 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-3">
              <h2 className="font-serif text-2xl">Current Roster</h2>
              {therapists.map((th) => (
                <div key={th.id} className="border border-[#D9CEBC] bg-[#F6F2EA] p-4 space-y-1">
                  <p className="font-serif text-xl">{th.name}</p>
                  <p className="text-xs text-[#6E665C]">{th.specialty}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONTENT TAB: GALLERY, VERIFIED REVIEWS & FAQS */}
        {tab === 'content' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddReview} className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-3">
              <h2 className="font-serif text-2xl">Publish Verified Review</h2>
              <p className="text-xs text-[#6E665C]">Add only authentic verified Google Maps guest reviews.</p>
              <input
                type="text"
                placeholder="Guest name"
                value={newReviewAuthor}
                onChange={(e) => setNewReviewAuthor(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              />
              <select
                value={newReviewRating}
                onChange={(e) => setNewReviewRating(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              >
                {[5, 4, 3].map((r) => (
                  <option key={r} value={r}>{r} Stars</option>
                ))}
              </select>
              <textarea
                rows={3}
                placeholder="Verified review quote"
                value={newReviewComment}
                onChange={(e) => setNewReviewComment(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              />
              <button type="submit" className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs cursor-pointer">
                Publish Review ({allReviews.length} stored)
              </button>
            </form>

            <form onSubmit={handleAddGallery} className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-3">
              <h2 className="font-serif text-2xl">Add Verified Venue Photo</h2>
              <input
                type="text"
                placeholder="Photo title"
                value={newGalleryTitle}
                onChange={(e) => setNewGalleryTitle(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              />
              <select
                value={newGalleryCat}
                onChange={(e) => setNewGalleryCat(e.target.value as GalleryItem['category'])}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              >
                <option value="Architecture">Architecture</option>
                <option value="Thermal Pools">Thermal Pools</option>
                <option value="Rituals">Rituals</option>
                <option value="Suites">Suites</option>
              </select>
              <input
                type="url"
                placeholder="https://... hosted image URL"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              />
              <button type="submit" className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs cursor-pointer">
                Add to Gallery ({gallery.length})
              </button>
            </form>

            <form onSubmit={handleAddFaq} className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-3">
              <h2 className="font-serif text-2xl">Add Editable FAQ</h2>
              <select
                value={newFaqCat}
                onChange={(e) => setNewFaqCat(e.target.value as FaqItem['category'])}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              >
                <option value="Booking">Booking</option>
                <option value="Thermal Baths">Thermal Baths</option>
                <option value="Preparation">Preparation</option>
                <option value="Policies">Policies</option>
              </select>
              <input
                type="text"
                placeholder="Question"
                value={newFaqQ}
                onChange={(e) => setNewFaqQ(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              />
              <textarea
                rows={3}
                placeholder="Answer"
                value={newFaqA}
                onChange={(e) => setNewFaqA(e.target.value)}
                className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-xs"
              />
              <button type="submit" className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs cursor-pointer">
                Save FAQ ({faqs.length})
              </button>
            </form>
          </div>
        )}

        {/* INBOX TAB: ENQUIRIES & VOUCHERS */}
        {tab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Guest Enquiries ({enquiries.length})</h2>
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#6E665C]">No enquiries submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="border border-[#D9CEBC] bg-[#F6F2EA] p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[#1C1A17]">{enq.subject}</span>
                        <select
                          value={enq.status}
                          onChange={async (e) => {
                            const st = e.target.value as EnquiryRecord['status'];
                            await adminUpdateEnquiryStatus(enq.id, st);
                            setEnquiries((prev) => prev.map((x) => (x.id === enq.id ? { ...x, status: st } : x)));
                          }}
                          className="px-2 py-1 bg-[#FAF7F2] border border-[#D9CEBC]"
                        >
                          <option value="new">New</option>
                          <option value="replied">Replied</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                      <p className="text-[#3D3832]">{enq.message}</p>
                      <p className="text-[#6E665C]">{enq.name} · {enq.email} {enq.phone ? `· ${enq.phone}` : ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Gift Vouchers ({vouchers.length})</h2>
              {vouchers.length === 0 ? (
                <p className="text-sm text-[#6E665C]">No voucher requests yet.</p>
              ) : (
                <div className="space-y-3">
                  {vouchers.map((v) => (
                    <div key={v.id} className="border border-[#D9CEBC] bg-[#F6F2EA] p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[#1C1A17]">{v.code} · ${v.amountUsd}</span>
                        <select
                          value={v.status}
                          onChange={async (e) => {
                            const st = e.target.value as VoucherRecord['status'];
                            await adminUpdateVoucherStatus(v.id, st);
                            setVouchers((prev) => prev.map((x) => (x.id === v.id ? { ...x, status: st } : x)));
                          }}
                          className="px-2 py-1 bg-[#FAF7F2] border border-[#D9CEBC]"
                        >
                          <option value="pending_payment">Pending Payment</option>
                          <option value="issued">Issued</option>
                          <option value="redeemed">Redeemed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                      <p className="text-[#1C1A17]">{v.treatmentName}</p>
                      <p className="text-[#6E665C]">Recipient: {v.recipientName} ({v.recipientEmail})</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SETTINGS & AUDIT LOG TAB */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={handleSaveSettings} className="lg:col-span-6 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Business Information Settings</h2>
              <div>
                <label className="block text-xs font-medium mb-1">Concierge Phone</label>
                <input
                  type="text"
                  value={settingsDraft.phone}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Concierge Email</label>
                <input
                  type="email"
                  value={settingsDraft.email}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Weekday Hours</label>
                <input
                  type="text"
                  value={settingsDraft.weekdayHours}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, weekdayHours: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Weekend Hours</label>
                <input
                  type="text"
                  value={settingsDraft.weekendHours}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, weekendHours: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Site Announcement Banner (Optional)</label>
                <input
                  type="text"
                  value={settingsDraft.announcement}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, announcement: e.target.value })}
                  placeholder="Leave blank to hide banner"
                  className="w-full px-3 py-2 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
              </div>
              <button type="submit" className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium cursor-pointer">
                Save Business Information
              </button>
            </form>

            <div className="lg:col-span-6 bg-[#FAF7F2] border border-[#D9CEBC] p-6 space-y-4">
              <h2 className="font-serif text-2xl">Admin Audit Trail ({auditLogs.length})</h2>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-[#6E665C]">Admin mutations are automatically logged here.</p>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="border border-[#D9CEBC] bg-[#F6F2EA] p-3 text-xs space-y-0.5">
                      <div className="flex items-center justify-between text-[#1C1A17] font-medium">
                        <span>{log.action}</span>
                        <span className="font-mono text-[#6E665C]">{log.targetCollection}</span>
                      </div>
                      <p className="text-[#3D3832]">{log.summary}</p>
                      <p className="text-[11px] text-[#6E665C]">Actor: {log.actorEmail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
