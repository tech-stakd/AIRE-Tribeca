import React, { useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { VERIFIED_BUSINESS } from '../data/businessData';
import { enquiryFormSchema } from '../lib/bookingEngine';
import { submitContactEnquiry } from '../lib/store';
import { useApp } from '../context/AppContext';

export const ContactPage: React.FC = () => {
  const { user, siteSettings, notify } = useApp();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = enquiryFormSchema.safeParse({ name, email, phone, subject, message });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        next[String(i.path[0] || 'form')] = i.message;
      });
      setErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      await submitContactEnquiry({
        userId: user?.uid,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        subject: parsed.data.subject,
        message: parsed.data.message,
      });
      setSubmitted(true);
      notify('Your enquiry has been received by our Tribeca concierge.', 'success');
    } catch {
      notify('Unable to submit enquiry right now. Please call or email reception directly.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 border-b border-[#D9CEBC]">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Contact &amp; Location</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            88 Franklin Street, Tribeca.
          </h1>
          <p className="text-sm text-[#3D3832] leading-relaxed">
            Reach our New York concierge team by telephone, WhatsApp, email, or the enquiry form below.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-5 border-b border-[#D9CEBC] pb-8 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#8E6E4E] shrink-0 mt-1" />
              <div>
                <p className="font-medium">Address</p>
                <p className="text-[#3D3832]">{VERIFIED_BUSINESS.fullAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#8E6E4E] shrink-0 mt-1" />
              <div>
                <p className="font-medium">Telephone</p>
                <a href={`tel:${siteSettings.phone}`} className="text-[#3D3832] hover:text-[#8E6E4E] tabular-nums">
                  {siteSettings.phone}
                </a>
                <p className="text-xs text-[#6E665C] mt-0.5">{VERIFIED_BUSINESS.phoneHours}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#8E6E4E] shrink-0 mt-1" />
              <div>
                <p className="font-medium">Email</p>
                <a href={`mailto:${siteSettings.email}`} className="text-[#3D3832] hover:text-[#8E6E4E]">
                  {siteSettings.email}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#8E6E4E] shrink-0 mt-1" />
              <div className="space-y-1">
                <p className="font-medium">Opening Hours</p>
                <p className="text-[#3D3832]">{siteSettings.weekdayHours}</p>
                <p className="text-[#3D3832]">{siteSettings.weekendHours}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={VERIFIED_BUSINESS.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 bg-[#1F3028] text-[#F6F2EA] text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-[#15221C]"
            >
              <span>Google Maps Directions</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={VERIFIED_BUSINESS.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 border border-[#1C1A17]/35 text-[#1C1A17] text-xs sm:text-sm inline-flex items-center gap-2 hover:border-[#1C1A17]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Enquiry</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-8 space-y-4">
              <div className="flex items-center gap-2 text-[#1F3028]">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-xs font-medium tracking-wide">Enquiry Received</span>
              </div>
              <h2 className="font-serif text-3xl">Thank you for reaching out.</h2>
              <p className="text-sm text-[#3D3832]">
                Our Tribeca concierge has logged your message and will reply to <strong>{email}</strong> shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setSubject('');
                  setMessage('');
                }}
                className="px-5 py-2.5 border border-[#D9CEBC] text-xs cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="bg-[#FAF7F2] border border-[#D9CEBC] p-7 sm:p-8 space-y-5">
              <h2 className="font-serif text-2xl">Send an Enquiry</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium mb-1.5">Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                  />
                  {errors.name && <p className="text-xs text-[#8E2B2B] mt-1">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium mb-1.5">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                  />
                  {errors.email && <p className="text-xs text-[#8E2B2B] mt-1">{errors.email}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-medium mb-1.5">Phone (Optional)</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F2EA] border border-[#D9CEBC] text-sm tabular-nums"
                  />
                  {errors.phone && <p className="text-xs text-[#8E2B2B] mt-1">{errors.phone}</p>}
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-medium mb-1.5">Subject</label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Private event, booking question, accessibility"
                    className="w-full px-3.5 py-2.5 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                  />
                  {errors.subject && <p className="text-xs text-[#8E2B2B] mt-1">{errors.subject}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-medium mb-1.5">Message</label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F6F2EA] border border-[#D9CEBC] text-sm"
                />
                {errors.message && <p className="text-xs text-[#8E2B2B] mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending…' : 'Submit Enquiry'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
