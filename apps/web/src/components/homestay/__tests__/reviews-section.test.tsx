import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReviewsSection } from '../reviews-section';

const authMock = vi.hoisted(() => ({
  user: null as {
    id: string;
    username: string;
    fullName: string;
    role: string;
  } | null,
}));

vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: () => ({ user: authMock.user }),
}));

const fetchMock = vi.fn();

describe('ReviewsSection', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    authMock.user = null;
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows a load error instead of an empty state and allows retrying', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    render(
      <ReviewsSection
        homestayId="homestay-1"
        hostId="host-1"
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không thể kết nối để tải danh sách đánh giá.'
    );
    expect(
      screen.queryByText(/Chưa có đánh giá nào/)
    ).not.toBeInTheDocument();

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          summary: {
            homestayId: 'homestay-1',
            totalReviews: 0,
            averageRating: 0,
            criteriaAverages: {
              cleanliness: 0,
              location: 0,
              communication: 0,
              value: 0,
            },
          },
          items: [],
        },
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Thử tải lại' }));

    await waitFor(() => {
      expect(
        screen.getByText(/Chưa có đánh giá nào/)
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not show the review form without a completed booking', async () => {
    authMock.user = {
      id: 'guest-1',
      username: 'guest',
      fullName: 'Test Guest',
      role: 'GUEST',
    };
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      if (String(input) === '/api/bookings/mine') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            data: {
              items: [
                {
                  id: 'booking-pending',
                  bookingCode: 'AS-2026-PENDING',
                  homestayId: 'homestay-1',
                  status: 'PENDING',
                  checkIn: '2026-12-10',
                  checkOut: '2026-12-12',
                },
              ],
            },
          }),
        });
      }

      return Promise.resolve({
        ok: true,
        json: async () => ({
          data: {
            summary: {
              homestayId: 'homestay-1',
              totalReviews: 0,
              averageRating: 0,
              criteriaAverages: {
                cleanliness: 0,
                location: 0,
                communication: 0,
                value: 0,
              },
            },
            items: [],
          },
        }),
      });
    });

    render(
      <ReviewsSection
        homestayId="homestay-1"
        hostId="host-1"
      />
    );

    expect(
      await screen.findByText(
        /Chỉ khách có đơn đặt phòng đã hoàn tất tại homestay này/
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Gửi đánh giá' })
    ).not.toBeInTheDocument();
  });

  it('offers completed bookings as the required review source', async () => {
    authMock.user = {
      id: 'guest-1',
      username: 'guest',
      fullName: 'Test Guest',
      role: 'GUEST',
    };
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      if (String(input) === '/api/bookings/mine') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            data: {
              items: [
                {
                  id: 'booking-complete',
                  bookingCode: 'AS-2026-COMPLETE',
                  homestayId: 'homestay-1',
                  status: 'COMPLETED',
                  checkIn: '2026-12-10',
                  checkOut: '2026-12-12',
                },
              ],
            },
          }),
        });
      }

      return Promise.resolve({
        ok: true,
        json: async () => ({
          data: {
            summary: {
              homestayId: 'homestay-1',
              totalReviews: 0,
              averageRating: 0,
              criteriaAverages: {
                cleanliness: 0,
                location: 0,
                communication: 0,
                value: 0,
              },
            },
            items: [],
          },
        }),
      });
    });

    render(
      <ReviewsSection
        homestayId="homestay-1"
        hostId="host-1"
      />
    );

    expect(
      await screen.findByRole('combobox', {
        name: 'Đơn đặt phòng đã hoàn tất',
      })
    ).toHaveValue('booking-complete');
    expect(
      screen.getByRole('button', { name: 'Gửi đánh giá' })
    ).toBeInTheDocument();
  });
});
