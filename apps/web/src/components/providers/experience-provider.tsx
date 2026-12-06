'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Homestay } from '@homestay/shared-types';
import { useAuth } from './auth-provider';

interface UxToast {
  id: number;
  message: string;
}

interface ExperienceContextValue {
  favoriteIds: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string, title?: string) => void;
  compareList: Homestay[];
  isComparing: (id: string) => boolean;
  toggleCompare: (homestay: Homestay) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  compareModalOpen: boolean;
  setCompareModalOpen: (open: boolean) => void;
  recentHomestays: Homestay[];
  recordRecentlyViewed: (homestay: Homestay) => void;
  showToast: (message: string) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | undefined>(
  undefined
);

export function ExperienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [compareList, setCompareList] = useState<Homestay[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [recentHomestays, setRecentHomestays] = useState<Homestay[]>([]);
  const [toast, setToast] = useState<UxToast | null>(null);

  const favStorageKey = `anstay_favorites_${user?.id || 'guest'}`;
  const recentStorageKey = `anstay_recent_${user?.id || 'guest'}`;

  useEffect(() => {
    try {
      const rawFav = localStorage.getItem(favStorageKey);
      setFavoriteIds(rawFav ? JSON.parse(rawFav) : []);
    } catch {
      setFavoriteIds([]);
    }

    try {
      const rawRecent = localStorage.getItem(recentStorageKey);
      setRecentHomestays(rawRecent ? JSON.parse(rawRecent) : []);
    } catch {
      setRecentHomestays([]);
    }
  }, [favStorageKey, recentStorageKey]);

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3000);
  }, []);

  const isFavorite = useCallback(
    (id: string) => favoriteIds.includes(id),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    (id: string, title?: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
        try {
          localStorage.setItem(favStorageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
        showToast(
          exists
            ? `Đã bỏ lưu ${title ? `"${title}"` : 'homestay'}`
            : `Đã lưu ${title ? `"${title}"` : 'homestay'} vào yêu thích`
        );
        return next;
      });
    },
    [favStorageKey, showToast]
  );

  const isComparing = useCallback(
    (id: string) => compareList.some((h) => h.id === id),
    [compareList]
  );

  const toggleCompare = useCallback(
    (homestay: Homestay) => {
      setCompareList((prev) => {
        if (prev.some((h) => h.id === homestay.id)) {
          showToast(`Đã bỏ "${homestay.title}" khỏi bảng so sánh`);
          return prev.filter((h) => h.id !== homestay.id);
        }
        if (prev.length >= 3) {
          showToast('Chỉ có thể so sánh tối đa 3 homestay cùng lúc');
          return prev;
        }
        showToast(`Đã thêm "${homestay.title}" vào bảng so sánh`);
        return [...prev, homestay];
      });
    },
    [showToast]
  );

  const removeCompare = useCallback((id: string) => {
    setCompareList((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareList([]);
    setCompareModalOpen(false);
  }, []);

  const recordRecentlyViewed = useCallback(
    (homestay: Homestay) => {
      setRecentHomestays((prev) => {
        // Keep lightweight version without huge base64 galleries in localStorage
        const lite: Homestay = {
          ...homestay,
          images: homestay.coverImageUrl ? [homestay.coverImageUrl] : [],
        };
        const next = [lite, ...prev.filter((h) => h.id !== homestay.id)].slice(
          0,
          4
        );
        try {
          localStorage.setItem(recentStorageKey, JSON.stringify(next));
        } catch {
          // ignore quota issues
        }
        return next;
      });
    },
    [recentStorageKey]
  );

  return (
    <ExperienceContext.Provider
      value={{
        favoriteIds,
        isFavorite,
        toggleFavorite,
        compareList,
        isComparing,
        toggleCompare,
        removeCompare,
        clearCompare,
        compareModalOpen,
        setCompareModalOpen,
        recentHomestays,
        recordRecentlyViewed,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900/95 px-5 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-xs"
        >
          {toast.message}
        </div>
      )}
    </ExperienceContext.Provider>
  );
}

export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error('useExperience must be used inside ExperienceProvider');
  }
  return ctx;
}
