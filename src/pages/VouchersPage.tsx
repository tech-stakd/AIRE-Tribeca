import React, { useMemo, useState } from 'react';
import { CheckCircle2, Gift } from 'lucide-react';
import { voucherFormSchema } from '../lib/bookingEngine';
import { createVoucherRequest, VoucherRecord } from '../lib/store';
import { useApp } from '../context/AppContext';

export const VouchersPage: React.FC = () => {
  const { treatments, user, signInWithGoogle, notify, navigate } = useApp();
  const activeTreatments = useMemo(() => treatments.filter((t) => t.active), [treatments]);

  const [treatmentId, setTreatmentId] = useState(activeTreatments[0]?.id || '');
  const [guests, setGuests] = useState<1 | 2>(1);
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [senderName, setSenderName] = useState(user?.displayName || '');
  const [senderEmail, setSenderEmail] = useState(user?.email || '');
  const [personalMessage, setPersonalMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdVoucher, setCreatedVoucher] = useState<VoucherRecord | null>(null);

  const selected = activeTreatments.find((t) => t.id === treatmentId) || activeTreatments[0];
  const amount = selected
    ? guests === 2 && selected.couplePriceUsd
      ? selected.couplePriceUsd
      : selected.priceUsd * guests
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = voucherFormSchema.safeParse({
      treatmentId: selected?.id || '',
      recipientName,
      recipientEmail,
      senderName: senderName || user?.displayName || '',
      senderEmail: senderEmail || user?.email || '',
      personalMessage,
      guests,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        next[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(next);
      return;
    }
    if (!user) {
      notify('Please sign in with Google to issue a voucher request.', 'error');
      return;
    }
    if (!selected) return;

    setSubmitting(true);
    try {
      const rec = await createVoucherRequest({
        userId: user.uid,
        treatment: selected,
        guests: parsed.data.guests,
        recipientName: parsed.data.recipientName,
        recipientEmail: parsed.data.recipientEmail,
        senderName: parsed.data.senderName,
        senderEmail: parsed.data.senderEmail,
        personalMessage: parsed.data.personalMessage,
      });
      setCreatedVoucher(rec);
      notify(`Voucher request ${rec.code} saved.`, 'success');
    } catch {
      notify('Unable to create voucher request right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 border-b border-[#D9CEBC]">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Gift Vouchers</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            Give an evening of candlelit restoration.
          </h1>
          <p className="text-sm text-[#3D3832] leading-relaxed">
            Reserve a bespoke digital gift voucher for AIRE Ancient Baths New York · Tribeca. Online card processing requires live payment gateway credentials; submitted vouchers are recorded with status pending payment for sanctuary concierge fulfillment.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7">
          {createdVoucher ? (
            <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-8 space-y-5">
              <div className="flex items-center gap-2 text-[#1F3028]">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-xs tracking-wider font-medium">Voucher Request Recorded</span>
              </div>
              <h2 className="font-serif text-3xl">Voucher Code: {createdVoucher.code}</h2>
              <p className="text-sm text-[#3D3832]">
                Prepared for <strong>{createdVoucher.recipientName}</strong> ({createdVoucher.treatmentName} · ${createdVoucher.amountUsd}). Our Tribeca concierge will finalize payment and activate your voucher.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-sm cursor-pointer"
                >
                  View in Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setCreatedVoucher(null)}
                  className="px-5 py-2.5 border border-[#D9CEBC] text-sm cursor-pointer"
                >
                  Create Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {!user && (
                <div className="bg-[#EFE9DD] border border-[#D9CEBC] p-4 flex items-center justify-between gap-4">
                  <p className="text-xs text-[#3D3832]">Sign in with Google to save and track your gift voucher request.</p>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs whitespace-nowrap cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="voucher-treatment" className="block text-xs font-medium mb-1.5">
                    Select Experience
                  </label>
                  <select
                    id="voucher-treatment"
                    value={treatmentId}
                    onChange={(e) => setTreatmentId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  >
                    {activeTreatments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium mb-1.5">Guests</span>
                  <div className="grid grid-cols-2 gap-2">
                    {([1, 2] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGuests(g)}
                        className={`py-2.5 text-sm border cursor-pointer ${
                          guests === g ? 'bg-[#1F3028] text-[#F6F2EA] border-[#1F3028]' : 'bg-[#FAF7F2] border-[#D9CEBC]'
                        }`}
                      >
                        {g === 1 ? 'For One' : 'For Two'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="voucher-recipient-name" className="block text-xs font-medium mb-1.5">
                    Recipient Name
                  </label>
                  <input
                    id="voucher-recipient-name"
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  />
                  {errors.recipientName && <p className="text-xs text-[#8E2B2B] mt-1">{errors.recipientName}</p>}
                </div>
                <div>
                  <label htmlFor="voucher-recipient-email" className="block text-xs font-medium mb-1.5">
                    Recipient Email
                  </label>
                  <input
                    id="voucher-recipient-email"
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  />
                  {errors.recipientEmail && <p className="text-xs text-[#8E2B2B] mt-1">{errors.recipientEmail}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="voucher-sender-name" className="block text-xs font-medium mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="voucher-sender-name"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  />
                  {errors.senderName && <p className="text-xs text-[#8E2B2B] mt-1">{errors.senderName}</p>}
                </div>
                <div>
                  <label htmlFor="voucher-sender-email" className="block text-xs font-medium mb-1.5">
                    Your Email
                  </label>
                  <input
                    id="voucher-sender-email"
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                  />
                  {errors.senderEmail && <p className="text-xs text-[#8E2B2B] mt-1">{errors.senderEmail}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="voucher-message" className="block text-xs font-medium mb-1.5">
                  Personal Note (Optional)
                </label>
                <textarea
                  id="voucher-message"
                  rows={3}
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D9CEBC] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Saving Voucher Request…' : `Request Gift Voucher · $${amount}`}
              </button>
            </form>
          )}
        </div>

        {/* Live Voucher Card Preview */}
        <div className="lg:col-span-5">
          <div className="bg-[#181613] text-[#F6F2EA] border border-[#B89763]/40 p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-[#B89763]">
              <span>AIRE Ancient Baths New York · Tribeca</span>
              <Gift className="w-4 h-4" />
            </div>
            <div className="space-y-2 py-4 border-y border-[#D9CEBC]/20">
              <p className="text-xs text-[#D9CEBC]/75">Gift Invitation For</p>
              <p className="font-serif text-3xl">{recipientName || 'Your Honored Guest'}</p>
              <p className="text-sm text-[#D9CEBC] pt-2">
                {selected?.name} · {guests === 1 ? 'Individual' : 'For Two'}
              </p>
              {personalMessage && (
                <p className="text-xs italic text-[#D9CEBC]/80 pt-3">“{personalMessage}”</p>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-[#D9CEBC]/80">
              <span>88 Franklin Street, New York</span>
              <span className="font-serif text-xl text-[#F6F2EA] tabular-nums">${amount}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
