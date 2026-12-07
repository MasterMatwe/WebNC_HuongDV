import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/payment/checkout-client';

export const metadata: Metadata = {
  title: 'Thanh toán đặt phòng — AnStay',
  description:
    'Thanh toán an toàn qua VietQR, Ví điện tử MoMo/VNPay hoặc tiền mặt khi nhận phòng tại AnStay.',
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <CheckoutClient bookingId={bookingId} />;
}
