import React from 'react';
import { ArrowRight, Compass, ExternalLink, Heart, MapPin, Phone, Clock } from 'lucide-react';
import { GENERATED_IMAGES, THERMAL_CHAMBERS, VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';
import { SpaScrollExperience } from '../components/SpaScrollExperience';

export const HomePage: React.FC = () => {
  const {
    treatments,
    reviews,
    siteSettings,
    wishlistIds,
    toggleWishlist,
    reducedMotion,
    toggleReducedMotion,
    setWellnessFinderOpen,
    navigate,
  } = useApp();

  const activeTreatments = treatments.filter((t) => t.active).slice(0, 4);

  return (
    <div className="bg-[#F6F2EA] text-[#1C1A17]">
      {/* SIGNATURE 5-SCENE REAL 3D SCROLL STORY */}
      <SpaScrollExperience
        treatments={treatments}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
        onNavigate={navigate}
      />

      {/* OPTIONAL SITE ANNOUNCEMENT FROM ADMIN */}
      {siteSettings.announcement && (
        <div className="bg-[#1F3028] text-[#F6F2EA] text-xs py-3 px-6 text-center">
          {siteSettings.announcement}
        </div>
      )}

      {/* SECTION: ARCHITECTURAL HERITAGE & THERMAL PHILOSOPHY */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-24 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">
                88 Franklin Street · Built 1883
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal leading-[1.1] text-[#1C1A17]">
                An ancient bathing tradition preserved in Tribeca stone and brick.
              </h2>
              <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
                {VERIFIED_BUSINESS.buildingHistory}
              </p>
              <p className="text-sm text-[#6E665C] leading-relaxed">
                Every visit centers on a serene, unhurried thermal bath circuit across contrasting temperatures — lit entirely by candles in a strictly phone-free environment.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="text-sm font-medium text-[#1C1A17] border-b border-[#1C1A17] pb-1 hover:text-[#8E6E4E] hover:border-[#8E6E4E] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWellnessFinderOpen(true)}
                className="text-sm font-medium text-[#1F3028] inline-flex items-center gap-2 hover:text-[#8E6E4E] transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Guided Experience Finder</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <figure className="h-full flex flex-col">
              <div className="flex-1 overflow-hidden bg-[#EAE3D6] min-h-[340px]">
                <img
                  src={GENERATED_IMAGES.tepidarium}
                  alt="Architectural study of the skylit Tepidarium with warm stone benches"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="text-xs text-[#6E665C] pt-3">
                Architectural atmosphere study inspired by the Tribeca skylit Tepidarium and heated marble beds.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* SECTION: CURATED EXPERIENCES & VERIFIED OFFERINGS */}
      <section className="border-t border-[#D9CEBC] bg-[#EFE9DD]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#D9CEBC]">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Experiences</p>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1A17]">
                Thermal circuits, massages, and signature rituals.
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setWellnessFinderOpen(true)}
                className="px-4 py-2.5 border border-[#1C1A17]/30 text-xs sm:text-sm text-[#1C1A17] hover:border-[#1C1A17] transition-colors whitespace-nowrap cursor-pointer"
              >
                Help Me Choose
              </button>
              <button
                type="button"
                onClick={() => navigate('/treatments')}
                className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-xs sm:text-sm font-medium hover:bg-[#15221C] transition-colors whitespace-nowrap cursor-pointer"
              >
                View All Experiences
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-12">
            {activeTreatments.map((treatment) => {
              const saved = wishlistIds.includes(treatment.id);
              return (
                <article
                  key={treatment.id}
                  className="group bg-[#F6F2EA] border border-[#D9CEBC] flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] overflow-hidden bg-[#EAE3D6] relative">
                      <img
                        src={treatment.image}
                        alt={treatment.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <button
                        type="button"
                        onClick={() => toggleWishlist(treatment.id)}
                        aria-label={saved ? `Remove ${treatment.name} from saved` : `Save ${treatment.name}`}
                        aria-pressed={saved}
                        className="absolute top-4 right-4 w-10 h-10 bg-[#F6F2EA]/92 border border-[#D9CEBC] flex items-center justify-center text-[#1C1A17] hover:bg-[#F6F2EA] cursor-pointer"
                      >
                        <Heart className={`w-4 h-4 ${saved ? 'fill-[#8E6E4E] text-[#8E6E4E]' : ''}`} />
                      </button>
                    </div>
                    <div className="p-7 space-y-3">
                      <div className="text-xs text-[#6E665C] flex items-center gap-2 tabular-nums">
                        <span>{treatment.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{treatment.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1C1A17] font-medium">
                          {treatment.isPricePublished ? `$${treatment.priceUsd}` : `From $${treatment.priceUsd}`}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[#1C1A17]">
                        {treatment.name}
                      </h3>
                      <p className="text-sm text-[#3D3832] leading-relaxed">
                        {treatment.shortDescription}
                      </p>
                      <p className="text-xs text-[#6E665C]">{treatment.priceNote}</p>
                    </div>
                  </div>
                  <div className="px-7 py-5 border-t border-[#EAE3D6] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => navigate(`/treatments/${treatment.slug}`)}
                      className="text-xs sm:text-sm text-[#1C1A17] underline underline-offset-4 hover:text-[#8E6E4E] cursor-pointer"
                    >
                      Explore Details
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/booking?treatment=${treatment.id}`)}
                      className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium hover:bg-[#15221C] transition-colors cursor-pointer"
                    >
                      Reserve
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION: SIX THERMAL CHAMBERS */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">The Thermal Circuit</p>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1A17]">
              Six mineral atmospheres in quiet progression.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/experience')}
            className="text-sm text-[#1C1A17] border-b border-[#1C1A17] pb-1 hover:text-[#8E6E4E] hover:border-[#8E6E4E] inline-flex items-center gap-2 self-start md:self-end cursor-pointer"
          >
            <span>Explore All Facilities</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 border-t border-[#D9CEBC] pt-10">
          {THERMAL_CHAMBERS.map((chamber, idx) => (
            <div key={chamber.id} className="space-y-3">
              <div className="text-xs text-[#8E6E4E] tabular-nums">
                0{idx + 1}. {chamber.temperature}
              </div>
              <h3 className="font-serif text-2xl text-[#1C1A17]">
                {chamber.latinName} <span className="text-[#6E665C] text-lg italic">— {chamber.title}</span>
              </h3>
              <p className="text-sm text-[#3D3832] leading-relaxed">{chamber.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: VERIFIED REVIEWS & GOOGLE MAPS DIRECTORY */}
      <section className="border-t border-[#D9CEBC] bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Guest Impressions</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1C1A17]">
                Verified Google Maps reviews only.
              </h2>
            </div>
            <a
              href={VERIFIED_BUSINESS.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 border border-[#1C1A17] text-xs sm:text-sm text-[#1C1A17] hover:bg-[#1C1A17] hover:text-[#F6F2EA] transition-colors inline-flex items-center gap-2 self-start md:self-end whitespace-nowrap"
            >
              <span>Read Live Reviews on Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((rev) => (
                <blockquote
                  key={rev.id}
                  className="bg-[#F6F2EA] border border-[#D9CEBC] p-6 space-y-4 flex flex-col justify-between"
                >
                  <p className="text-sm text-[#3D3832] leading-relaxed">“{rev.comment}”</p>
                  <footer className="text-xs text-[#6E665C] pt-3 border-t border-[#EAE3D6] flex items-center justify-between">
                    <span className="font-medium text-[#1C1A17]">{rev.authorName}</span>
                    <span className="tabular-nums">{rev.rating}.0 / 5 · {rev.source}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          ) : (
            <div className="border border-[#D9CEBC] bg-[#F6F2EA] p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="font-serif text-2xl text-[#1C1A17]">No fabricated testimonials</p>
                <p className="text-sm text-[#6E665C] leading-relaxed">
                  In keeping with strict authenticity standards, guest testimonials are never invented. Read live verified reviews directly on our official Google Maps listing, or publish verified reviews via the sanctuary Admin Portal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/booking')}
                className="px-5 py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] whitespace-nowrap cursor-pointer"
              >
                Reserve a Visit
              </button>
            </div>
          )}
        </div>
      </section>

      {/* SECTION: VERIFIED TRIBECA LOCATION & CONVERSION BAND */}
      <section className="border-t border-[#D9CEBC] bg-[#F6F2EA]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Visit Tribeca</p>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1A17] leading-tight">
              {VERIFIED_BUSINESS.fullAddress}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-xs text-[#3D3832]">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#8E6E4E] font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Opening Hours</span>
                </div>
                <p>{siteSettings.weekdayHours}</p>
                <p>{siteSettings.weekendHours}</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#8E6E4E] font-medium">
                  <Phone className="w-3.5 h-3.5" />
                  <span>Telephone</span>
                </div>
                <p className="tabular-nums">{siteSettings.phone}</p>
                <p className="text-[#6E665C]">Daily 8:00 AM – 10:00 PM</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#8E6E4E] font-medium">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Directions</span>
                </div>
                <a
                  href={VERIFIED_BUSINESS.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-[#8E6E4E]"
                >
                  Open Google Maps
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-7 py-3.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Book an Appointment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/vouchers')}
              className="px-7 py-3.5 border border-[#1C1A17]/35 text-[#1C1A17] text-sm hover:border-[#1C1A17] transition-colors whitespace-nowrap cursor-pointer"
            >
              Gift a Sanctuary Voucher
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
