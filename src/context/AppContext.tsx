import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_THERAPISTS,
  DEFAULT_TREATMENTS,
  FaqItem,
  GalleryItem,
  ReviewItem,
  TherapistItem,
  TreatmentItem,
} from '../data/businessData';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsAdmin,
  DEFAULT_SITE_SETTINGS,
  fetchFaqs,
  fetchGallery,
  fetchPublishedReviews,
  fetchSiteSettings,
  fetchTherapists,
  fetchTreatments,
  SiteSettingsRecord,
  syncUserProfile,
  updateUserProfileFields,
  UserProfileRecord,
} from '../lib/store';

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  currentPath: string;
  searchParams: URLSearchParams;
  navigate: (path: string) => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: UserProfileRecord | null;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  treatments: TreatmentItem[];
  therapists: TherapistItem[];
  gallery: GalleryItem[];
  reviews: ReviewItem[];
  faqs: FaqItem[];
  siteSettings: SiteSettingsRecord;
  refreshPublicData: () => Promise<void>;
  wishlistIds: string[];
  toggleWishlist: (treatmentId: string) => Promise<void>;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  wellnessFinderOpen: boolean;
  setWellnessFinderOpen: (open: boolean) => void;
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCAL_WISHLIST_KEY = 'aire_tribeca_wishlist_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locationUrl, setLocationUrl] = useState(() => window.location.pathname + window.location.search);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);

  const [treatments, setTreatments] = useState<TreatmentItem[]>(DEFAULT_TREATMENTS);
  const [therapists, setTherapists] = useState<TherapistItem[]>(DEFAULT_THERAPISTS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsRecord>(DEFAULT_SITE_SETTINGS);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_WISHLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
    } catch {
      return [];
    }
  });

  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  const [wellnessFinderOpen, setWellnessFinderOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (window.location.pathname + window.location.search !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setLocationUrl(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLocationUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshPublicData = useCallback(async () => {
    const [tList, thList, galList, revList, faqList, settings] = await Promise.all([
      fetchTreatments(),
      fetchTherapists(),
      fetchGallery(),
      fetchPublishedReviews(),
      fetchFaqs(),
      fetchSiteSettings(),
    ]);
    setTreatments(tList);
    setTherapists(thList);
    setGallery(galList);
    setReviews(revList);
    setFaqs(faqList);
    setSiteSettings(settings);
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const [adminFlag, syncedProfile] = await Promise.all([
          checkIsAdmin(nextUser.uid, nextUser.email, nextUser.emailVerified),
          syncUserProfile(
            nextUser.uid,
            nextUser.displayName || nextUser.email?.split('@')[0] || 'Guest',
            nextUser.email || ''
          ).catch(() => null),
        ]);
        setIsAdmin(adminFlag);
        if (syncedProfile) {
          setProfile(syncedProfile);
          if (syncedProfile.wishlistIds.length > 0) {
            setWishlistIds(syncedProfile.wishlistIds);
          }
        }
      } else {
        setIsAdmin(false);
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      notify(`Welcome, ${result.user.displayName || 'Guest'}.`, 'success');
      return result.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in was cancelled.';
      notify(msg.includes('popup-closed') ? 'Sign-in cancelled.' : 'Unable to complete sign-in. Please try again.', 'error');
      return null;
    }
  }, [notify]);

  const logout = useCallback(async () => {
    await signOut(auth);
    notify('You have been signed out.', 'info');
  }, [notify]);

  const toggleWishlist = useCallback(
    async (treatmentId: string) => {
      const next = wishlistIds.includes(treatmentId)
        ? wishlistIds.filter((id) => id !== treatmentId)
        : [...wishlistIds, treatmentId].slice(0, 20);
      setWishlistIds(next);
      try {
        localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      if (user) {
        try {
          await updateUserProfileFields(user.uid, { wishlistIds: next });
        } catch {
          // Local wishlist still updated
        }
      }
      notify(
        wishlistIds.includes(treatmentId) ? 'Removed from saved experiences.' : 'Saved to your wishlist.',
        'info'
      );
    },
    [wishlistIds, user, notify]
  );

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const parsedUrl = useMemo(() => {
    const [pathPart, queryPart = ''] = locationUrl.split('?');
    return {
      currentPath: pathPart || '/',
      searchParams: new URLSearchParams(queryPart),
    };
  }, [locationUrl]);

  // Keep document title & canonical link synced with active route for SEO
  useEffect(() => {
    const p = parsedUrl.currentPath;
    const titleMap: Record<string, string> = {
      '/': 'AIRE Ancient Baths New York · Tribeca | Thermal Baths & Wellness',
      '/about': 'Our 1883 Tribeca Heritage | AIRE Ancient Baths New York',
      '/treatments': 'Experiences & Treatments | AIRE Ancient Baths Tribeca',
      '/gallery': 'Sanctuary Gallery | AIRE Ancient Baths Tribeca',
      '/experience': 'Thermal Circuit & Facilities | AIRE Ancient Baths Tribeca',
      '/booking': 'Reserve an Appointment | AIRE Ancient Baths Tribeca',
      '/vouchers': 'Gift Vouchers | AIRE Ancient Baths Tribeca',
      '/contact': 'Contact & Location — 88 Franklin St | AIRE Ancient Baths Tribeca',
      '/faqs': 'Frequently Asked Questions | AIRE Ancient Baths Tribeca',
      '/privacy': 'Privacy Policy | AIRE Ancient Baths Tribeca',
      '/terms': 'Terms & Conditions | AIRE Ancient Baths Tribeca',
      '/account/login': 'Guest Sign In | AIRE Ancient Baths Tribeca',
      '/dashboard': 'Guest Dashboard | AIRE Ancient Baths Tribeca',
      '/admin': 'Sanctuary Admin Portal | AIRE Ancient Baths Tribeca',
    };
    document.title = titleMap[p] || 'AIRE Ancient Baths New York · Tribeca';

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.origin + p;
  }, [parsedUrl.currentPath]);

  const value = useMemo<AppContextValue>(
    () => ({
      currentPath: parsedUrl.currentPath,
      searchParams: parsedUrl.searchParams,
      navigate,
      user,
      authReady,
      isAdmin,
      profile,
      signInWithGoogle,
      logout,
      treatments,
      therapists,
      gallery,
      reviews,
      faqs,
      siteSettings,
      refreshPublicData,
      wishlistIds,
      toggleWishlist,
      reducedMotion,
      toggleReducedMotion,
      wellnessFinderOpen,
      setWellnessFinderOpen,
      notify,
      toasts,
      dismissToast,
    }),
    [
      parsedUrl,
      navigate,
      user,
      authReady,
      isAdmin,
      profile,
      signInWithGoogle,
      logout,
      treatments,
      therapists,
      gallery,
      reviews,
      faqs,
      siteSettings,
      refreshPublicData,
      wishlistIds,
      toggleWishlist,
      reducedMotion,
      toggleReducedMotion,
      wellnessFinderOpen,
      toasts,
      dismissToast,
      notify,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
