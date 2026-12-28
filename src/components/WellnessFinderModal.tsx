import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, X } from 'lucide-react';
import { recommendExperiences, WellnessAnswers } from '../lib/bookingEngine';
import { useApp } from '../context/AppContext';

export const WellnessFinderModal: React.FC = () => {
  const { wellnessFinderOpen, setWellnessFinderOpen, treatments, navigate } = useApp();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<WellnessAnswers>({
    goal: 'thermal_reset',
    touchPreference: 'massage',
    guestCount: 'solo',
    durationBudget: '150',
  });

  const recommendations = useMemo(
    () => recommendExperiences(answers, treatments),
    [answers, treatments]
  );

  if (!wellnessFinderOpen) return null;

  const reset = () => {
    setStep(0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wellness-finder-title"
      className="fixed inset-0 z-50 bg-[#141210]/75 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="bg-[#F6F2EA] text-[#1C1A17] border border-[#D9CEBC] max-w-2xl w-full p-6 sm:p-8 space-y-6 my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#D9CEBC] pb-4">
          <div className="space-y-1">
            <p className="text-xs text-[#8E6E4E]">Guided Experience Discovery</p>
            <h2 id="wellness-finder-title" className="font-serif text-2xl sm:text-3xl">
              Find your ideal sanctuary ritual
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setWellnessFinderOpen(false)}
            aria-label="Close wellness finder"
            className="p-2 text-[#6E665C] hover:text-[#1C1A17] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informational Non-Medical Disclaimer */}
        <p className="text-xs text-[#6E665C] bg-[#EAE3D6] px-4 py-2.5 leading-relaxed">
          Informational guide only: these suggestions match your relaxation preferences with our thermal bath and bodywork offerings and do not constitute medical advice or diagnosis.
        </p>

        {step === 0 && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#1C1A17]">1. What atmosphere are you seeking today?</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { val: 'thermal_reset', title: 'Hot & Cold Thermal Reset', desc: 'Move freely through contrasting mineral baths.' },
                { val: 'muscle_relief', title: 'Deep Physical Unwinding', desc: 'Release tension with unhurried massage bodywork.' },
                { val: 'calm_mind', title: 'Quiet Aromatic Stillness', desc: 'Gentle warmth, aromatherapy, and sensory calm.' },
                { val: 'celebration', title: 'Special Occasion Ritual', desc: 'Private signature soaking bath and tasting.' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setAnswers((a) => ({ ...a, goal: opt.val as WellnessAnswers['goal'] }));
                    setStep(1);
                  }}
                  className={`text-left p-4 border transition-colors cursor-pointer ${
                    answers.goal === opt.val
                      ? 'border-[#1F3028] bg-[#EAE3D6]'
                      : 'border-[#D9CEBC] hover:border-[#8E6E4E]'
                  }`}
                >
                  <div className="font-serif text-lg text-[#1C1A17]">{opt.title}</div>
                  <div className="text-xs text-[#6E665C] mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#1C1A17]">2. Would you like to include hands-on bodywork?</p>
            <div className="grid grid-cols-1 gap-3">
              {[
                { val: 'water_only', title: 'Thermal Baths Only', desc: 'Self-guided 90-minute candlelit thermal bath circuit.' },
                { val: 'massage', title: 'Thermal Baths + Relaxing Massage', desc: 'Pair the pools with a 45- or 60-minute massage.' },
                { val: 'full_ritual', title: 'Extended Signature Ritual', desc: 'Multi-step botanical, wine, or warm basalt stone ritual.' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setAnswers((a) => ({ ...a, touchPreference: opt.val as WellnessAnswers['touchPreference'] }));
                    setStep(2);
                  }}
                  className={`text-left p-4 border transition-colors cursor-pointer ${
                    answers.touchPreference === opt.val
                      ? 'border-[#1F3028] bg-[#EAE3D6]'
                      : 'border-[#D9CEBC] hover:border-[#8E6E4E]'
                  }`}
                >
                  <div className="font-serif text-lg text-[#1C1A17]">{opt.title}</div>
                  <div className="text-xs text-[#6E665C] mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#1C1A17]">3. Party size &amp; preferred time window</p>
              <div className="grid grid-cols-2 gap-3">
                {(['solo', 'couple'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAnswers((a) => ({ ...a, guestCount: mode }))}
                    className={`p-3 border text-sm cursor-pointer ${
                      answers.guestCount === mode
                        ? 'border-[#1F3028] bg-[#1F3028] text-[#F6F2EA]'
                        : 'border-[#D9CEBC] text-[#1C1A17]'
                    }`}
                  >
                    {mode === 'solo' ? 'Individual Visit' : 'Experience for Two'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { val: '90', label: '90 min' },
                { val: '150', label: '2 – 2.5 hrs' },
                { val: '180', label: '3 hrs' },
              ].map((dur) => (
                <button
                  key={dur.val}
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, durationBudget: dur.val as WellnessAnswers['durationBudget'] }))}
                  className={`p-3 border text-xs sm:text-sm tabular-nums cursor-pointer ${
                    answers.durationBudget === dur.val
                      ? 'border-[#1F3028] bg-[#1F3028] text-[#F6F2EA]'
                      : 'border-[#D9CEBC] text-[#1C1A17]'
                  }`}
                >
                  {dur.label}
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#15221C] cursor-pointer"
              >
                <span>View Suggestions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#1C1A17]">Recommended for your preferences</p>
              <button
                type="button"
                onClick={reset}
                className="text-xs text-[#6E665C] hover:text-[#1C1A17] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start over</span>
              </button>
            </div>

            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <div
                  key={rec.treatment.id}
                  className="border border-[#D9CEBC] bg-[#FAF7F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-[#8E6E4E] tabular-nums">
                      0{idx + 1}. {rec.treatment.category} · {rec.treatment.durationMinutes} min ·{' '}
                      {rec.treatment.isPricePublished ? `$${rec.treatment.priceUsd}` : `From $${rec.treatment.priceUsd}`}
                    </div>
                    <h3 className="font-serif text-xl text-[#1C1A17]">{rec.treatment.name}</h3>
                    <p className="text-xs text-[#6E665C] leading-relaxed">{rec.rationale}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setWellnessFinderOpen(false);
                        navigate(`/booking?treatment=${rec.treatment.id}&guests=${answers.guestCount === 'couple' ? 2 : 1}`);
                      }}
                      className="px-4 py-2 bg-[#1F3028] text-[#F6F2EA] text-xs font-medium hover:bg-[#15221C] whitespace-nowrap cursor-pointer"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
