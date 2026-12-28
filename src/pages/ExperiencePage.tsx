import React from 'react';
import { ArrowRight } from 'lucide-react';
import { THERMAL_CHAMBERS, VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';

export const ExperiencePage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[#D9CEBC]">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">The Thermal Circuit &amp; Facilities</p>
          <h1 className="font-serif text-4xl sm:text-6xl font-normal leading-[1.08]">
            A self-guided progression through contrasting thermal waters.
          </h1>
          <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
            Move freely across our candlelit chambers at 88 Franklin Street. Alternating between radiant heat, crisp immersion, mineral salt buoyancy, and warm marble rest allows the body to settle at its own rhythm.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 space-y-16">
        {THERMAL_CHAMBERS.map((chamber, index) => (
          <div
            key={chamber.id}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-16 border-b border-[#D9CEBC] last:border-b-0"
          >
            <div className={`lg:col-span-6 ${index % 2 === 1 ? 'lg:order-2' : ''}`}>
              <div className="aspect-[16/10] bg-[#EAE3D6] overflow-hidden border border-[#D9CEBC]">
                <img
                  src={chamber.image}
                  alt={`${chamber.latinName} — ${chamber.title}`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className={`lg:col-span-6 space-y-4 ${index % 2 === 1 ? 'lg:order-1' : ''}`}>
              <div className="text-xs text-[#8E6E4E] tabular-nums">
                0{index + 1}. {chamber.temperature}
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1A17]">
                {chamber.latinName} <span className="italic text-[#6E665C]">— {chamber.title}</span>
              </h2>
              <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
                {chamber.summary}
              </p>
              <p className="text-xs text-[#6E665C] pt-1">
                Atmosphere: {chamber.sensoryNote}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Amenities & Etiquette */}
      <section className="bg-[#EFE9DD] border-t border-[#D9CEBC] py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Included Amenities</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">
              Everything prepared for an unhurried visit.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <ul className="space-y-3 text-sm text-[#3D3832]">
              {VERIFIED_BUSINESS.etiquette.map((item) => (
                <li key={item} className="pb-3 border-b border-[#D9CEBC]">
                  {item}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-6 py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Reserve Your Thermal Session</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
