import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Homestay } from '@homestay/shared-types';
import { HomestayCard } from '@/components/homestay/homestay-card';
import { DateInputDMY } from '@/components/ui/date-input-dmy';
import { useExperienceStore } from '@/features/experience/store/use-experience-store';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sampleHomestay: Homestay = {
  id: 'hst_dalat_test',
  slug: 'nha-go-test',
  hostId: 'usr_demo_host_01',
  hostName: 'Trần Quốc Bảo',
  title: 'Nhà Gỗ Thông Reo',
  subtitle: 'Căn gỗ ấm cúng giữa đồi thông',
  description: 'Mô tả chi tiết homestay',
  city: 'Đà Lạt',
  address: 'Phường 3, Đà Lạt',
  category: 'cabin',
  pricePerNight: 950000,
  cleaningFee: 120000,
  maxGuests: 4,
  bedrooms: 2,
  bathrooms: 2,
  amenities: ['wifi', 'kitchen', 'bbq'],
  rating: 4.9,
  reviewCount: 68,
  highlightTag: 'View rừng thông',
  coverGradient: 'from-emerald-800 to-teal-700',
  houseRules: ['Nhận phòng 14:00'],
  active: true,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
};

describe('HomestayCard user interactions', () => {
  beforeEach(() => {
    useExperienceStore.getState().resetStore();
  });

  it('renders homestay title, city, and formatted price', () => {
    render(<HomestayCard homestay={sampleHomestay} />);
    expect(screen.getByText('Nhà Gỗ Thông Reo')).toBeInTheDocument();
    expect(screen.getByText('Đà Lạt')).toBeInTheDocument();
    expect(screen.getByText('950,000đ')).toBeInTheDocument();
  });

  it('toggles wishlist state when user clicks heart button', async () => {
    const user = userEvent.setup();
    render(<HomestayCard homestay={sampleHomestay} />);

    const heartBtn = screen.getByRole('button', { name: 'Lưu vào yêu thích' });
    await user.click(heartBtn);

    expect(useExperienceStore.getState().favoriteIds).toContain(
      'hst_dalat_test'
    );
    expect(
      screen.getByRole('button', { name: 'Bỏ khỏi yêu thích' })
    ).toBeInTheDocument();
  });

  it('adds homestay to compare list when user clicks So sánh', async () => {
    const user = userEvent.setup();
    render(<HomestayCard homestay={sampleHomestay} />);

    await user.click(screen.getByRole('button', { name: /So sánh/i }));
    expect(useExperienceStore.getState().compareList).toHaveLength(1);
    expect(screen.getByText('Đang so sánh')).toBeInTheDocument();
  });
});

describe('DateInputDMY user typing interaction', () => {
  it('auto-formats typed digits to dd/mm/yyyy and emits ISO date', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <DateInputDMY
        ariaLabel="Ngày nhận phòng"
        value=""
        onChange={handleChange}
      />
    );

    const input = screen.getByLabelText('Ngày nhận phòng');
    await user.type(input, '09122026');

    expect(input).toHaveValue('09/12/2026');
    expect(handleChange).toHaveBeenCalledWith('2026-12-09');
  });
});
