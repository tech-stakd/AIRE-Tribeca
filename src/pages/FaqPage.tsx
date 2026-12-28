import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';

const CATEGORIES = ['All', 'Booking', 'Thermal Baths', 'Preparation', 'Policies'] as const;

export const FaqPage: React.FC = () => {
  const { faqs, navigate } = useApp();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  const visible = useMemo(() => {
    if (category === 'All') return faqs;
    return faqs.filter((f) => f.category === category);
  }, [faqs, category]);

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-5xl mx-auto px-6 md:px-10 py-16 border-b border-[#D9CEBC]">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Frequently Asked Questions</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            Preparing for your visit.
          </h1>
          <p className="text-sm text-[#3D3832]">
            Essential details regarding swimwear, our phone-free sanctuary policy, arrival times, and reservations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-8" role="tablist" aria-label="FAQ categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer ${
                category === cat ? 'bg-[#1F3028] text-[#F6F2EA] font-medium' : 'bg-[#EAE3D6] text-[#3D3832]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 md:px-10 py-14 space-y-3">
        {visible.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="border border-[#D9CEBC] bg-[#FAF7F2]">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <span className="text-xs text-[#8E6E4E] block">{faq.category}</span>
                  <span className="font-serif text-xl text-[#1C1A17]">{faq.question}</span>
                </div>
                {isOpen ? <ChevronUp className="w-5 h-5 shrink-0 text-[#6E665C]" /> : <ChevronDown className="w-5 h-5 shrink-0 text-[#6E665C]" />}
              </button>
              {isOpen && (
                <div className="px-6 pb-6 pt-1 text-sm text-[#3D3832] leading-relaxed border-t border-[#EAE3D6]">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}

        <div className="pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#D9CEBC]">
          <p className="text-sm text-[#6E665C]">Need further assistance from our Tribeca concierge?</p>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium cursor-pointer self-start"
          >
            Contact Reception
          </button>
        </div>
      </section>
    </div>
  );
};
