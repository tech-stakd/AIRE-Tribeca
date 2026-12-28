import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { GalleryItem, VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';

const CATEGORIES = ['All', 'Architecture', 'Thermal Pools', 'Rituals', 'Suites'] as const;

export const GalleryPage: React.FC = () => {
  const { gallery } = useApp();
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const visible = useMemo(() => {
    if (filter === 'All') return gallery;
    return gallery.filter((g) => g.category === filter);
  }, [gallery, filter]);

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-20 border-b border-[#D9CEBC]">
        <div className="max-w-2xl space-y-4">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Architectural Study &amp; Gallery</p>
          <h1 className="font-serif text-4xl sm:text-6xl font-normal leading-tight">
            Light, brick, stone, and quiet water.
          </h1>
          <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
            Because photography is strictly prohibited inside the baths to protect guest serenity, architectural atmosphere studies are clearly labelled below alongside any verified sanctuary photographs published by administrators.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-8" role="tablist" aria-label="Gallery category filter">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filter === cat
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {visible.map((item) => (
            <figure
              key={item.id}
              className="bg-[#FAF7F2] border border-[#D9CEBC] flex flex-col justify-between group"
            >
              <button
                type="button"
                onClick={() => setLightboxItem(item)}
                className="text-left focus:outline-none cursor-pointer"
                aria-label={`Inspect ${item.title}`}
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EAE3D6]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </button>
              <figcaption className="p-5 space-y-2">
                <div className="text-xs text-[#8E6E4E] flex items-center justify-between gap-2">
                  <span>{item.category}</span>
                  <span>{item.isVerifiedPhoto ? 'Verified Venue Photo' : 'Architectural Study'}</span>
                </div>
                <h2 className="font-serif text-xl text-[#1C1A17]">{item.title}</h2>
                <p className="text-xs text-[#6E665C] leading-relaxed">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-14 pt-8 border-t border-[#D9CEBC] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#6E665C]">
          <p>View verified visitor photography directly on the official Google Maps listing.</p>
          <a
            href={VERIFIED_BUSINESS.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1C1A17] underline underline-offset-4 hover:text-[#8E6E4E]"
          >
            Open Google Maps Photos
          </a>
        </div>
      </section>

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 bg-[#141210]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#1C1A17] text-[#F6F2EA] border border-[#D9CEBC]/25 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#D9CEBC]/15">
              <div>
                <h2 className="font-serif text-xl">{lightboxItem.title}</h2>
                <p className="text-xs text-[#D9CEBC]/75">
                  {lightboxItem.category} · {lightboxItem.isVerifiedPhoto ? 'Verified Venue Photo' : 'Architectural Study'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close image preview"
                className="p-2 text-[#D9CEBC] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#141210] max-h-[70vh] overflow-hidden flex items-center justify-center">
              <img
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="px-6 py-4 text-xs text-[#D9CEBC]/85">
              {lightboxItem.caption}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
