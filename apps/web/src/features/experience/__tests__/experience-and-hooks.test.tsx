import React from 'react';
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Homestay } from '@homestay/shared-types';
import { useExperienceStore } from '@/features/experience/store/use-experience-store';
import { useDebounce } from '@/features/shared/hooks/use-debounce';
import { usePagination } from '@/features/shared/hooks/use-pagination';
import { useLocalStorage } from '@/features/shared/hooks/use-local-storage';
import { Tabs } from '@/features/shared/components/tabs';

function makeHomestay(id: string, title: string): Homestay {
  return {
    id,
    slug: id,
    hostId: 'usr_demo_host_01',
    hostName: 'Trần Quốc Bảo',
    title,
    subtitle: 'Không gian yên tĩnh',
    description: 'Mô tả chi tiết homestay mẫu',
    city: 'Đà Lạt',
    address: 'Phường 3, Đà Lạt',
    category: 'cabin',
    pricePerNight: 900000,
    cleaningFee: 100000,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ['wifi', 'kitchen'],
    rating: 4.9,
    reviewCount: 25,
    highlightTag: 'View đẹp',
    coverGradient: 'from-emerald-800 to-teal-700',
    houseRules: ['Không hút thuốc'],
    active: true,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

describe('Zustand useExperienceStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useExperienceStore.getState().resetStore();
  });

  it('toggles favorites and sets feedback toast', () => {
    const store = useExperienceStore.getState();
    store.toggleFavorite('hst_1', 'Nhà Gỗ');
    expect(useExperienceStore.getState().favoriteIds).toEqual(['hst_1']);
    expect(useExperienceStore.getState().toast?.message).toContain('Đã lưu');

    useExperienceStore.getState().toggleFavorite('hst_1', 'Nhà Gỗ');
    expect(useExperienceStore.getState().favoriteIds).toEqual([]);
    expect(useExperienceStore.getState().toast?.message).toContain('Đã bỏ lưu');
  });

  it('enforces maximum of 3 homestays in comparison list', () => {
    const { toggleCompare } = useExperienceStore.getState();
    toggleCompare(makeHomestay('h1', 'Stay 1'));
    toggleCompare(makeHomestay('h2', 'Stay 2'));
    toggleCompare(makeHomestay('h3', 'Stay 3'));
    toggleCompare(makeHomestay('h4', 'Stay 4'));

    const state = useExperienceStore.getState();
    expect(state.compareList).toHaveLength(3);
    expect(state.toast?.message).toContain('tối đa 3 homestay');
  });

  it('deduplicates and caps recently viewed homestays at 4', () => {
    const { recordRecentlyViewed } = useExperienceStore.getState();
    recordRecentlyViewed(makeHomestay('h1', 'Stay 1'));
    recordRecentlyViewed(makeHomestay('h2', 'Stay 2'));
    recordRecentlyViewed(makeHomestay('h3', 'Stay 3'));
    recordRecentlyViewed(makeHomestay('h4', 'Stay 4'));
    recordRecentlyViewed(makeHomestay('h5', 'Stay 5'));
    recordRecentlyViewed(makeHomestay('h2', 'Stay 2'));

    const recent = useExperienceStore.getState().recentHomestays;
    expect(recent.map((h) => h.id)).toEqual(['h2', 'h5', 'h4', 'h3']);
  });
});

describe('Generic Custom Hooks', () => {
  it('useDebounce<string> delays value updates until timer elapses', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ val }) => useDebounce(val, 250),
      { initialProps: { val: 'da' } }
    );

    expect(result.current).toBe('da');
    rerender({ val: 'da lat' });
    expect(result.current).toBe('da');

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe('da lat');
    vi.useRealTimers();
  });

  it('usePagination<number> paginates a 250-item dataset accurately', () => {
    const items = Array.from({ length: 250 }, (_, idx) => idx + 1);
    const { result } = renderHook(() => usePagination(items, 12));

    expect(result.current.totalPages).toBe(21);
    expect(result.current.paginatedItems).toHaveLength(12);
    expect(result.current.paginatedItems[0]).toBe(1);
    expect(result.current.hasPrev).toBe(false);
    expect(result.current.hasNext).toBe(true);

    act(() => {
      result.current.setPage(21);
    });
    expect(result.current.page).toBe(21);
    expect(result.current.paginatedItems).toHaveLength(10);
    expect(result.current.hasNext).toBe(false);
  });

  it('useLocalStorage<string[]> persists and clears typed values', () => {
    localStorage.clear();
    const { result } = renderHook(() =>
      useLocalStorage<string[]>('test_generic_key', [])
    );

    act(() => {
      result.current[1](['a', 'b']);
    });
    expect(result.current[0]).toEqual(['a', 'b']);
    expect(JSON.parse(localStorage.getItem('test_generic_key') || '[]')).toEqual(
      ['a', 'b']
    );

    act(() => {
      result.current[2]();
    });
    expect(result.current[0]).toEqual([]);
  });
});

describe('Compound Component Pattern (<Tabs>)', () => {
  it('switches visible tabpanel when user clicks another Tabs.Trigger', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="host">
        <Tabs.List>
          <Tabs.Trigger value="host">Đơn Chủ nhà</Tabs.Trigger>
          <Tabs.Trigger value="guest">Chuyến đi của tôi</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="host">Nội dung Chủ nhà</Tabs.Content>
        <Tabs.Content value="guest">Nội dung Khách thuê</Tabs.Content>
      </Tabs>
    );

    expect(screen.getByText('Nội dung Chủ nhà')).toBeInTheDocument();
    expect(screen.queryByText('Nội dung Khách thuê')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Chuyến đi của tôi' }));
    expect(screen.getByText('Nội dung Khách thuê')).toBeInTheDocument();
    expect(screen.queryByText('Nội dung Chủ nhà')).not.toBeInTheDocument();
  });
});
