import React from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { VERIFIED_BUSINESS } from '../data/businessData';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC = () => {
  const { user, isAdmin, signInWithGoogle, logout, navigate } = useApp();

  const handleGoogleSignIn = async () => {
    const signedIn = await signInWithGoogle();
    if (signedIn) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="page-transition bg-[#F6F2EA] text-[#1C1A17] py-20">
      <div className="max-w-md mx-auto px-6">
        <div className="bg-[#FAF7F2] border border-[#D9CEBC] p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs tracking-[0.16em] text-[#8E6E4E]">Guest Account</p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal">
              {user ? 'Signed in to your sanctuary profile' : 'Sign in or register'}
            </h1>
            <p className="text-sm text-[#6E665C] leading-relaxed">
              Manage upcoming thermal bath reservations, reschedule sessions, save favorite rituals, and review gift vouchers.
            </p>
          </div>

          {user ? (
            <div className="space-y-5 pt-2">
              <div className="bg-[#EFE9DD] p-4 text-sm space-y-1">
                <p className="font-medium text-[#1C1A17]">{user.displayName || 'Sanctuary Guest'}</p>
                <p className="text-xs text-[#6E665C]">{user.email}</p>
              </div>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="w-full py-3 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Open Guest Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="w-full py-3 border border-[#1F3028] text-[#1F3028] text-sm font-medium hover:bg-[#1F3028] hover:text-[#F6F2EA] transition-colors cursor-pointer"
                  >
                    Open Sanctuary Admin Portal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => logout()}
                  className="w-full py-2.5 text-xs text-[#6E665C] hover:text-[#1C1A17] cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5 pt-2">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-3.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] transition-colors cursor-pointer"
              >
                Continue with Google
              </button>
              <div className="flex items-start gap-2.5 text-xs text-[#6E665C] pt-2 border-t border-[#EAE3D6]">
                <ShieldCheck className="w-4 h-4 text-[#1F3028] shrink-0 mt-0.5" />
                <span>
                  Secured via Firebase Google Authentication for {VERIFIED_BUSINESS.name}. New guests are registered automatically upon first sign-in.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
