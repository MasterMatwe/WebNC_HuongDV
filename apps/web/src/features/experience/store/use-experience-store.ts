'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { Homestay } from '@homestay/shared-types';

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const safeBrowserStorage: StateStorage = {
  getItem: (name) => {
    try {
      if (
        typeof globalThis.localStorage !== 'undefined' &&
        typeof globalThis.localStorage?.getItem === 'function'
      ) {
        return globalThis.localStorage.getItem(name);
      }
    } catch {
      // ignore
    }
    return noopStorage.getItem(name);
  },
  setItem: (name, value) => {
    try {
      if (
        typeof globalThis.localStorage !== 'undefined' &&
        typeof globalThis.localStorage?.setItem === 'function'
      ) {
        globalThis.localStorage.setItem(name, value);
      }
    } catch {
      // ignore
    }
  },
  removeItem: (name) => {
    try {
      if (
        typeof globalThis.localStorage !== 'undefined' &&
        typeof globalThis.localStorage?.removeItem === 'function'
      ) {
        globalThis.localStorage.removeItem(name);
      }
    } catch {
      // ignore
    }
  },
};

export interface UxToast {
  id: number;
  message: string;
}

export interface ExperienceStoreState {
  favoriteIds: string[];
  compareList: Homestay[];
  compareModalOpen: boolean;
  recentHomestays: Homestay[];
  toast: UxToast | null;
  toggleFavorite: (id: string, title?: string) => void;
  toggleCompare: (homestay: Homestay) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  setCompareModalOpen: (open: boolean) => void;
  recordRecentlyViewed: (homestay: Homestay) => void;
  showToast: (message: string) => void;
  dismissToast: (id?: number) => void;
  resetStore: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Global Client State managed with Zustand (+ persist middleware).
 * Chosen over React Context for frequently updated interactive state (Wishlist, Compare,
 * Recently Viewed, Toast) to enable fine-grained selector subscriptions and avoid unnecessary
 * full-tree re-renders, while React Context remains dedicated to low-frequency state (Theme, Auth).
 */
export const useExperienceStore = create<ExperienceStoreState>()(
  persist(
    (set, get) => ({
      favoriteIds: [],
      compareList: [],
      compareModalOpen: false,
      recentHomestays: [],
      toast: null,

      showToast: (message: string) => {
        const id = Date.now();
        if (toastTimer) clearTimeout(toastTimer);
        set({ toast: { id, message } });
        toastTimer = setTimeout(() => {
          const current = get().toast;
          if (current?.id === id) {
            set({ toast: null });
          }
        }, 3000);
      },

      dismissToast: (id?: number) => {
        const current = get().toast;
        if (!id || current?.id === id) {
          set({ toast: null });
        }
      },

      toggleFavorite: (id: string, title?: string) => {
        const exists = get().favoriteIds.includes(id);
        const next = exists
          ? get().favoriteIds.filter((item) => item !== id)
          : [id, ...get().favoriteIds];
        set({ favoriteIds: next });
        get().showToast(
          exists
            ? `Đã bỏ lưu ${title ? `"${title}"` : 'homestay'}`
            : `Đã lưu ${title ? `"${title}"` : 'homestay'} vào yêu thích`
        );
      },

      toggleCompare: (homestay: Homestay) => {
        const current = get().compareList;
        if (current.some((h) => h.id === homestay.id)) {
          set({
            compareList: current.filter((h) => h.id !== homestay.id),
          });
          get().showToast(`Đã bỏ "${homestay.title}" khỏi bảng so sánh`);
          return;
        }
        if (current.length >= 3) {
          get().showToast('Chỉ có thể so sánh tối đa 3 homestay cùng lúc');
          return;
        }
        set({ compareList: [...current, homestay] });
        get().showToast(`Đã thêm "${homestay.title}" vào bảng so sánh`);
      },

      removeCompare: (id: string) => {
        set((state) => ({
          compareList: state.compareList.filter((h) => h.id !== id),
        }));
      },

      clearCompare: () => {
        set({ compareList: [], compareModalOpen: false });
      },

      setCompareModalOpen: (open: boolean) => {
        set({ compareModalOpen: open });
      },

      recordRecentlyViewed: (homestay: Homestay) => {
        const lite: Homestay = {
          ...homestay,
          images: homestay.coverImageUrl ? [homestay.coverImageUrl] : [],
        };
        set((state) => ({
          recentHomestays: [
            lite,
            ...state.recentHomestays.filter((h) => h.id !== homestay.id),
          ].slice(0, 4),
        }));
      },

      resetStore: () => {
        set({
          favoriteIds: [],
          compareList: [],
          compareModalOpen: false,
          recentHomestays: [],
          toast: null,
        });
      },
    }),
    {
      name: 'anstay-experience-store',
      storage: createJSONStorage(() => safeBrowserStorage),
      partialize: (state) => ({
        favoriteIds: state.favoriteIds,
        recentHomestays: state.recentHomestays,
      }),
    }
  )
);
