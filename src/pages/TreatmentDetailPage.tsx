import React from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const TreatmentDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { treatments, wishlistIds, toggleWishlist, navigate } = useApp();
  const item = treatments.find((t) => t.slug === slug) || treatments.find((t) => t.id === slug);

  if (!item) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-serif text-4xl">Experience not found</h1>
        <p className="text-sm text-[#6E665C]">The requested experience could not be located.</p>
        <button
          type="button"
          onClick={() => navigate('/treatments')}
          className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-sm cursor-pointer"
        >
          Return to Experiences
        </button>
      </div>
    );
  }

  const saved = wishlistIds.includes(item.id);
  const related = treatments.filter((t) => t.active && t.id !== item.id).slice(0, 3);

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        <button
          type="button"
          onClick={() => navigate('/treatments')}
          className="text-xs sm:text-sm text-[#6E665C] hover:text-[#1C1A17] inline-flex items-center gap-2 mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Experiences</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-3">
            <div className="aspect-[4/3] bg-[#EAE3D6] overflow-hidden border border-[#D9CEBC]">
              <img
                src={item.image}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs text-[#6E665C]">{item.imageCaption}</p>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3 border-b border-[#D9CEBC] pb-6">
              <div className="text-xs text-[#8E6E4E] flex items-center gap-2 tabular-nums">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {item.durationMinutes} minutes
                </span>
              </div>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-tight">
                {item.name}
              </h1>
              <div className="pt-2 space-y-1">
                <p className="text-xl font-medium text-[#1C1A17] tabular-nums">
                  {item.isPricePublished ? `$${item.priceUsd} per guest` : `From $${item.priceUsd} per guest`}
                  {item.couplePriceUsd ? ` · $${item.couplePriceUsd} for two` : ''}
                </p>
                <p className="text-xs text-[#6E665C]">{item.priceNote}</p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
              {item.fullDescription}
            </p>

            <div className="space-y-3 pt-2">
              <h2 className="font-serif text-2xl">Included in This Experience</h2>
              <ul className="space-y-2.5 text-sm text-[#3D3832]">
                {item.inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1F3028] shrink-0 mt-0.5" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            {item.preparationNotes.length > 0 && (
              <div className="bg-[#EFE9DD] border border-[#D9CEBC] p-5 space-y-2">
                <h2 className="font-serif text-xl text-[#1C1A17]">Preparation &amp; Arrival Notes</h2>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#3D3832]">
                  {item.preparationNotes.map((note) => (
                    <li key={note}>— {note}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate(`/booking?treatment=${item.id}`)}
                className="px-7 py-3.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Reserve This Experience</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(item.id)}
                className="px-5 py-3.5 border border-[#1C1A17]/30 text-sm text-[#1C1A17] hover:border-[#1C1A17] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-[#8E6E4E] text-[#8E6E4E]' : ''}`} />
                <span>{saved ? 'Saved' : 'Save to Wishlist'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Related Experiences */}
        <section className="mt-24 pt-14 border-t border-[#D9CEBC] space-y-8">
          <h2 className="font-serif text-3xl">Other Sanctuary Experiences</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => navigate(`/treatments/${rel.slug}`)}
                className="text-left bg-[#FAF7F2] border border-[#D9CEBC] p-5 space-y-2 hover:border-[#8E6E4E] transition-colors cursor-pointer"
              >
                <div className="text-xs text-[#6E665C] tabular-nums">
                  {rel.category} · {rel.durationMinutes} min
                </div>
                <div className="font-serif text-xl text-[#1C1A17]">{rel.name}</div>
                <div className="text-xs text-[#8E6E4E] tabular-nums">
                  {rel.isPricePublished ? `$${rel.priceUsd}` : `From $${rel.priceUsd}`}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
