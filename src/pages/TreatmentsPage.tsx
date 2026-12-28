import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';

const CATEGORIES = ['All', 'Thermal Baths', 'Massages', 'Signature Rituals'] as const;

export const TreatmentsPage: React.FC = () => {
  const { treatments, wishlistIds, toggleWishlist, setWellnessFinderOpen, navigate } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    const active = treatments.filter((t) => t.active);
    if (selectedCategory === 'All') return active;
    return active.filter((t) => t.category === selectedCategory);
  }, [treatments, selectedCategory]);

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[#D9CEBC]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Interactive Treatment Explorer</p>
            <h1 className="font-serif text-4xl sm:text-6xl font-normal leading-[1.08]">
              Curated baths, massages, and rituals.
            </h1>
            <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
              Every experience at AIRE Ancient Baths Tribeca includes full access to our candlelit thermal bath circuit. Rates marked indicative vary by day and time and may be updated directly by sanctuary administrators.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setWellnessFinderOpen(true)}
            className="px-5 py-3 border border-[#1F3028] text-[#1F3028] text-sm font-medium hover:bg-[#1F3028] hover:text-[#F6F2EA] transition-colors inline-flex items-center gap-2 self-start lg:self-end whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Guided Wellness Recommender</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter treatments by category"
          className="flex flex-wrap items-center gap-2 pt-10"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#1F3028] text-[#F6F2EA] font-medium'
                  : 'bg-[#EAE3D6] text-[#3D3832] hover:bg-[#D9CEBC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16">
        {filtered.length === 0 ? (
          <div className="border border-[#D9CEBC] bg-[#FAF7F2] p-12 text-center space-y-3">
            <p className="font-serif text-2xl">No experiences in this category</p>
            <p className="text-sm text-[#6E665C]">Select another category to view available offerings.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((item) => {
              const saved = wishlistIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className="bg-[#FAF7F2] border border-[#D9CEBC] flex flex-col justify-between group"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#EAE3D6] overflow-hidden relative">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id)}
                        aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
                        aria-pressed={saved}
                        className="absolute top-3 right-3 w-10 h-10 bg-[#F6F2EA]/92 border border-[#D9CEBC] flex items-center justify-center cursor-pointer"
                      >
                        <Heart className={`w-4 h-4 ${saved ? 'fill-[#8E6E4E] text-[#8E6E4E]' : 'text-[#1C1A17]'}`} />
                      </button>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="text-xs text-[#6E665C] flex items-center gap-2 tabular-nums">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.durationMinutes} min</span>
                      </div>
                      <h2 className="font-serif text-2xl text-[#1C1A17] leading-snug">
                        {item.name}
                      </h2>
                      <p className="text-sm text-[#3D3832] leading-relaxed">
                        {item.shortDescription}
                      </p>
                      <div className="pt-2 text-xs text-[#6E665C] space-y-0.5">
                        <div className="text-base font-medium text-[#1C1A17] tabular-nums">
                          {item.isPricePublished ? `$${item.priceUsd} per guest` : `From $${item.priceUsd}`}
                          {item.couplePriceUsd ? ` · $${item.couplePriceUsd} for two` : ''}
                        </div>
                        <div>{item.priceNote}</div>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-[#EAE3D6] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/treatments/${item.slug}`)}
                      className="text-xs sm:text-sm text-[#1C1A17] hover:text-[#8E6E4E] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/booking?treatment=${item.id}`)}
                      className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium hover:bg-[#15221C] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Book
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
