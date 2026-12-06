# AnStay — Nền Tảng Thuê & Quản Lý Homestay (Microservices + Next.js)

Dự án được xây dựng theo kiến trúc **Monorepo + Microservices** dễ dàng mở rộng theo từng chức năng và tách biệt lớp dữ liệu (Repository Pattern) để kết nối cơ sở dữ liệu sau.

## Kiến trúc hiện tại (Giai đoạn 1 & 2)

| Thành phần | Thư mục | Cổng | Mô tả |
| :--- | :--- | :--- | :--- |
| **Web App (Next.js)** | `apps/web` | `3000` | Giao diện tìm kiếm, chi tiết, đặt phòng, quản lý Host + Next.js BFF |
| **API Gateway (NestJS)** | `services/api-gateway` | `4000` | Cổng API tập trung, Rate Limiting, JWT Guard, Service Registry |
| **Auth Service (NestJS)** | `services/auth-service` | `4001` | Đăng ký/Đăng nhập Username+Password, OAuth2 (Google/Facebook), JWT Refresh Rotation |
| **Homestay Service (NestJS)** | `services/homestay-service` | `4002` | Quản lý danh sách homestay, loại phòng, giá, tiện nghi & CRUD cho Host |
| **Search Service (NestJS)** | `services/search-service` | `4003` | Tìm kiếm không dấu đa tiêu chí, TTL Cache (Redis-ready) & lọc phòng trống theo ngày |
| **Booking Service (NestJS)** | `services/booking-service` | `4004` | Kiểm tra lịch trống, tính giá tự động, khóa chống đặt trùng (Redlock-ready) & duyệt đơn |
| **Review Service (NestJS)** | `services/review-service` | `4005` | Đánh giá đa tiêu chí (Sạch sẽ, Vị trí, Giao tiếp, Đáng tiền) & Phản hồi chủ nhà |
| **Communication Service (NestJS)** | `services/communication-service` | `4006` | Trung tâm Thông báo sự kiện & Nhắn tin trực tiếp giữa Khách và Chủ Homestay |
| **Shared Types** | `packages/shared-types` | — | DTO, Types & Domain Event Contracts dùng chung |
| **Shared Validation** | `packages/shared-validation` | — | Zod Schemas dùng chung giữa Frontend & Microservices |

## Cách chạy dự án (Local)

```bash
# 1. Cài đặt dependencies
npm install

# 2. Build các shared packages
npm run build:packages

# 3. Chạy đồng thời Auth Service (4001), API Gateway (4000) và Next.js Web (3000)
npm run dev
```

Mở trình duyệt tại: **http://localhost:3000**

## Tài khoản mẫu (In-Memory — Chưa cần Database)

- **Khách thuê (`GUEST`):** `khachhang` / `123456`
- **Chủ Homestay (`HOST`):** `chuhomestay` / `123456`
- **Quản trị viên (`ADMIN` — Giám sát hệ thống tại `/admin`):** `admin` / `admin123`
- Hoặc tạo tài khoản mới trực tiếp tại `/register`, hoặc thử đăng nhập nhanh bằng **Google / Facebook** (tự động bật chế độ Demo OAuth khi chưa cấu hình key).

## Kích hoạt Google / Facebook OAuth thật

1. Sao chép `.env.example` thành `.env` ở thư mục gốc.
2. Điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (và/hoặc `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`).
3. Khởi động lại `npm run dev` — hệ thống tự động chuyển từ `Demo` sang `Live OAuth2`.

## Hướng dẫn mở rộng sau này

- **Kết nối Database (PostgreSQL / MongoDB):** Tạo adapter mới cài đặt interface `IAuthRepository` (trong `services/auth-service/src/auth/repositories/`) và đổi provider binding `AUTH_REPOSITORY` trong `auth.module.ts`.
- **Thêm Microservice mới** (`homestay-service`, `booking-service`, `search-service`...):
  1. Tạo service mới trong `services/<ten-service>`.
  2. Đăng ký địa chỉ trong `services/api-gateway/src/config/service-registry.ts`.
  3. Thêm controller định tuyến tương ứng trong `services/api-gateway/src/proxy/`.
