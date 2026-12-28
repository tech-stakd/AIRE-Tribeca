import React from 'react';
import { VERIFIED_BUSINESS } from '../data/businessData';

export const PrivacyPolicyPage: React.FC = () => (
  <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-16">
    <article className="max-w-3xl mx-auto px-6 space-y-8">
      <header className="space-y-3 border-b border-[#D9CEBC] pb-6">
        <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Legal</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">Privacy Policy</h1>
        <p className="text-xs text-[#6E665C]">Effective Date: December 2026 · {VERIFIED_BUSINESS.name}</p>
      </header>

      <section className="space-y-3 text-sm text-[#3D3832] leading-relaxed">
        <h2 className="font-serif text-2xl text-[#1C1A17]">1. Information We Collect</h2>
        <p>
          When you sign in, request a gift voucher, submit an enquiry, or book an appointment at {VERIFIED_BUSINESS.name}, we collect only the details necessary to deliver your reservation: your name, email address, phone number, selected experience, appointment schedule, and optional wellness preferences.
        </p>
      </section>

      <section className="space-y-3 text-sm text-[#3D3832] leading-relaxed">
        <h2 className="font-serif text-2xl text-[#1C1A17]">2. Strict Isolation of Personal Information</h2>
        <p>
          Your appointment records, contact information, and saved wishlist are stored in Firestore with strict per-user access controls. Only you and authorized sanctuary administrators can view your booking details. Availability slot locks contain only non-identifying schedule timestamps to prevent double bookings.
        </p>
      </section>

      <section className="space-y-3 text-sm text-[#3D3832] leading-relaxed">
        <h2 className="font-serif text-2xl text-[#1C1A17]">3. Contact &amp; Data Requests</h2>
        <p>
          To request deletion or export of your guest profile, contact our Tribeca concierge at{' '}
          <a href={`mailto:${VERIFIED_BUSINESS.email}`} className="underline">
            {VERIFIED_BUSINESS.email}
          </a>{' '}
          or {VERIFIED_BUSINESS.phone}.
        </p>
      </section>
    </article>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-16">
    <article className="max-w-3xl mx-auto px-6 space-y-8">
      <header className="space-y-3 border-b border-[#D9CEBC] pb-6">
        <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Legal</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">Terms &amp; Conditions</h1>
        <p className="text-xs text-[#6E665C]">Effective Date: December 2026 · {VERIFIED_BUSINESS.name}</p>
      </header>

      <section className="space-y-3 text-sm text-[#3D3832] leading-relaxed">
        <h2 className="font-serif text-2xl text-[#1C1A17]">1. Reservations, Rescheduling &amp; Cancellations</h2>
        <p>
          Reservations are confirmed upon receiving a unique reference code (format AIRE-XXXXXX). Guests may reschedule or cancel upcoming reservations from their Guest Dashboard. Please contact reception at {VERIFIED_BUSINESS.phone} for same-day changes.
        </p>
      </section>

      <section className="space-y-3 text-sm text-[#3D3832] leading-relaxed">
        <h2 className="font-serif text-2xl text-[#1C1A17]">2. Sanctuary Conduct &amp; Safety</h2>
        <p>
          Swimwear is mandatory in all thermal pools. Mobile phones, cameras, and recording devices are strictly prohibited inside bath chambers. The Guided Wellness Recommender on this website is an informational service-discovery aid only and does not provide medical advice or diagnosis. Guests who are pregnant or have cardiovascular or thermal sensitivities should consult a physician prior to using high-heat or cold-plunge baths.
        </p>
      </section>

      <section className="space-y-3 text-sm text-[#3D3832] leading-relaxed">
        <h2 className="font-serif text-2xl text-[#1C1A17]">3. Pricing &amp; Availability</h2>
        <p>
          Published experience rates are subject to weekday/weekend scheduling and updates managed by sanctuary administration. Final payment is settled according to current Tribeca reception policies.
        </p>
      </section>
    </article>
  </div>
);
