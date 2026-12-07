export interface RegisteredMicroservice {
  key: string;
  name: string;
  baseUrl?: string;
  healthPath?: string;
  active: boolean;
  description: string;
}

/**
 * Central Service Registry for API Gateway.
 * Adding a new microservice only requires registering it here and attaching a thin controller/proxy route.
 */
export function getServiceRegistry(): RegisteredMicroservice[] {
  return [
    {
      key: 'auth',
      name: 'auth-service',
      baseUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:4001',
      healthPath: '/health',
      active: true,
      description: 'Xác thực Username/Mật khẩu, OAuth2 (Google/Facebook), JWT & RBAC',
    },
    {
      key: 'homestay',
      name: 'homestay-service',
      baseUrl: process.env.HOMESTAY_SERVICE_URL || 'http://localhost:4002',
      healthPath: '/health',
      active: true,
      description: 'Quản lý danh sách homestay, loại phòng, giá & tiện nghi cho Chủ nhà',
    },
    {
      key: 'search',
      name: 'search-service',
      baseUrl: process.env.SEARCH_SERVICE_URL || 'http://localhost:4003',
      healthPath: '/health',
      active: true,
      description: 'Tìm kiếm đa tiêu chí không dấu, cache TTL và lọc phòng trống theo ngày',
    },
    {
      key: 'booking',
      name: 'booking-service',
      baseUrl: process.env.BOOKING_SERVICE_URL || 'http://localhost:4004',
      healthPath: '/health',
      active: true,
      description: 'Đặt phòng, tính giá tự động & khóa chống trùng lịch (Redlock-ready)',
    },
    {
      key: 'review',
      name: 'review-service',
      baseUrl: process.env.REVIEW_SERVICE_URL || 'http://localhost:4005',
      healthPath: '/health',
      active: true,
      description: 'Đánh giá đa tiêu chí (Sạch sẽ, Vị trí, Giao tiếp, Đáng tiền) & Phản hồi chủ nhà',
    },
    {
      key: 'communication',
      name: 'communication-service',
      baseUrl: process.env.COMMUNICATION_SERVICE_URL || 'http://localhost:4006',
      healthPath: '/health',
      active: true,
      description: 'Trung tâm Thông báo sự kiện & Nhắn tin trực tiếp giữa Khách và Chủ Homestay',
    },
    {
      key: 'payment',
      name: 'payment-service',
      baseUrl: process.env.PAYMENT_SERVICE_URL || 'http://localhost:4007',
      healthPath: '/health',
      active: true,
      description: 'Thanh toán VietQR, Ví điện tử (MoMo/VNPay Sandbox), Tiền mặt khi nhận phòng & Hoàn tiền tự động',
    },
  ];
}

export function getServiceBaseUrl(key: string): string {
  const entry = getServiceRegistry().find((svc) => svc.key === key && svc.active);
  if (!entry?.baseUrl) {
    throw new Error(`Microservice "${key}" is not configured or active`);
  }
  return entry.baseUrl;
}
