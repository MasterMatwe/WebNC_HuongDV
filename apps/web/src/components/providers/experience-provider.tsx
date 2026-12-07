'use client';

import React, { useCallback } from 'react';
import { useExperienceStore } from '@/features/experience/store/use-experience-store';

/**
 * Lightweight toast host subscribed only to the Zustand `toast` slice.
 * Global state lives in Zustand (`useExperienceStore`), avoiding React Context re-renders.
 */
export function ExperienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const toast = useExperienceStore((s) => s.toast);

  return (
    <>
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
    </>
  );
}

/**
 * Convenience facade hook backed directly by Zustand (`useExperienceStore`).
 */
export function useExperience() {
  const favoriteIds = useExperienceStore((s) => s.favoriteIds);
  const toggleFavorite = useExperienceStore((s) => s.toggleFavorite);
  const compareList = useExperienceStore((s) => s.compareList);
  const toggleCompare = useExperienceStore((s) => s.toggleCompare);
  const removeCompare = useExperienceStore((s) => s.removeCompare);
  const clearCompare = useExperienceStore((s) => s.clearCompare);
  const compareModalOpen = useExperienceStore((s) => s.compareModalOpen);
  const setCompareModalOpen = useExperienceStore((s) => s.setCompareModalOpen);
  const recentHomestays = useExperienceStore((s) => s.recentHomestays);
  const recordRecentlyViewed = useExperienceStore((s) => s.recordRecentlyViewed);
  const showToast = useExperienceStore((s) => s.showToast);

  const isFavorite = useCallback(
    (id: string) => favoriteIds.includes(id),
    [favoriteIds]
  );

  const isComparing = useCallback(
    (id: string) => compareList.some((h) => h.id === id),
    [compareList]
  );

  return {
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
  };
}
