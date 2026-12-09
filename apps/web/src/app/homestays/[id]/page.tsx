import { cache } from 'react';
import type { Metadata } from 'next';
import { ApiSuccessResponse, Homestay } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import { formatVnd } from '@/lib/format';
import { HomestayDetailClient } from '@/components/homestay/homestay-detail-client';

const fetchHomestayServer = cache(
  async (id: string): Promise<Homestay | null> => {
    const result = await callGateway<ApiSuccessResponse<{ homestay: Homestay }>>(
      `/api/v1/homestays/${encodeURIComponent(id)}`,
      { method: 'GET' }
    );
    if (!result.ok || !result.body?.data?.homestay) {
      return null;
    }
    return result.body.data.homestay;
  }
);

/**
 * Dynamic Metadata API (SSR SEO) for every Homestay detail page.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const homestay = await fetchHomestayServer(id);

  if (!homestay) {
    return {
      title: 'Chi tiết Homestay | AnStay',
      description: 'Xem thông tin chi tiết, vị trí bản đồ và đặt phòng homestay trên AnStay.',
    };
  }

  return {
    title: `${homestay.title} — ${homestay.city} | AnStay`,
    description: `${homestay.subtitle}. Giá từ ${formatVnd(homestay.pricePerNight)}/đêm • Tối đa ${homestay.maxGuests} khách.`,
    openGraph: {
      title: `${homestay.title} (${homestay.city})`,
      description: homestay.subtitle,
      type: 'website',
    },
  };
}

/**
 * SSR Server Component page: pre-fetches Homestay data on the server for SEO
 * and fast First Contentful Paint, then hydrates interactive booking/map/reviews.
 */
export default async function HomestayDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialHomestay = await fetchHomestayServer(id);

  return (
    <HomestayDetailClient homestayId={id} initialHomestay={initialHomestay} />
  );
}
