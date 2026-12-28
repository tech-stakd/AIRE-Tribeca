import React from 'react';
import { ArrowRight } from 'lucide-react';
import { GENERATED_IMAGES, VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17]">
      {/* Editorial Hero */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20 md:py-24 border-b border-[#D9CEBC]">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">About the Sanctuary</p>
          <h1 className="font-serif text-4xl sm:text-6xl font-normal leading-[1.08]">
            A restored 1883 textile factory devoted to ancient thermal stillness.
          </h1>
          <p className="text-base text-[#3D3832] leading-relaxed">
            {VERIFIED_BUSINESS.buildingHistory}
          </p>
        </div>
      </section>

      {/* Architectural Split */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-6">
          <figure className="h-full flex flex-col">
            <div className="flex-1 bg-[#EAE3D6] overflow-hidden min-h-[320px]">
              <img
                src={GENERATED_IMAGES.sanctuary}
                alt="Architectural atmosphere study of candlelit brick vaults and thermal pool"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-[#6E665C] pt-3">
              Architectural atmosphere study reflecting exposed brickwork, cast-iron columns, and beeswax candlelight.
            </figcaption>
          </figure>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
          <div className="space-y-6">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">
              Rooted in Roman, Greek, and Ottoman bathing traditions.
            </h2>
            <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
              Across Mediterranean antiquity, public thermal baths served as architectural sanctuaries for physical restoration and quiet reflection. At 88 Franklin Street, those enduring principles meet nineteenth-century New York industrial craftsmanship.
            </p>
            <p className="text-sm sm:text-base text-[#3D3832] leading-relaxed">
              Guests move unhurriedly between the 102°F Caldarium, the skylit 97°F Tepidarium, the brisk 50°F–57°F Frigidarium, the buoyant saltwater Flotarium, the pressurized Balneum, and the aromatic Vaporium steam room.
            </p>
          </div>

          <div className="border-t border-[#D9CEBC] pt-6 space-y-3">
            <h3 className="font-serif text-xl text-[#1C1A17]">Sanctuary Etiquette</h3>
            <ul className="space-y-2 text-sm text-[#3D3832]">
              {VERIFIED_BUSINESS.etiquette.map((rule) => (
                <li key={rule} className="leading-relaxed">
                  — {rule}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="bg-[#181613] text-[#F6F2EA] py-20">
        <div className="max-w-5xl mx-auto px-6 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2">
            <p className="text-xs tracking-[0.16em] text-[#B89763]">88 Franklin Street · Tribeca</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">
              Experience the candlelit baths in person.
            </h2>
          </div>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-6 py-3 bg-[#F6F2EA] text-[#1C1A17] text-sm font-medium hover:bg-[#EAE3D6] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Reserve Appointment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/experience')}
              className="px-6 py-3 border border-[#D9CEBC]/40 text-[#F6F2EA] text-sm hover:border-[#F6F2EA] whitespace-nowrap cursor-pointer"
            >
              Explore Thermal Pools
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
