# Thiết Kế Cơ Sở Dữ Liệu MongoDB — AnStay Microservices

Hệ thống sử dụng **MongoDB** (qua **Mongoose ORM**) theo mô hình sở hữu dữ liệu tách biệt theo từng Microservice. Mặc định tất cả service dùng chung biến `MONGODB_URI` (database `anstay`), đồng thời hỗ trợ tách database vật lý riêng cho từng service thông qua các biến `AUTH_MONGO_URI`, `HOMESTAY_MONGO_URI`, `BOOKING_MONGO_URI`, `REVIEW_MONGO_URI`, `COMMUNICATION_MONGO_URI`, `PAYMENT_MONGO_URI`.

## Sơ đồ quan hệ giữa các Collection

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "has sessions"
    users ||--o{ homestays : "hosts (hostId)"
    users ||--o{ bookings : "books (guestId)"
    homestays ||--o{ bookings : "reserved in"
    bookings ||--o{ payments : "paid via"
    homestays ||--o{ reviews : "receives"
    users ||--o{ reviews : "writes"
    users ||--o{ notifications : "receives"
    homestays ||--o{ conversations : "discussed in"
    conversations ||--o{ messages : "contains"
```

## Chi tiết 9 Collections theo Microservice

| Microservice | Collection | Chỉ mục (Indexes) chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `auth-service` (`4001`) | `users` | `id` (unique), `normalizedUsername` (unique), `normalizedEmail` (sparse unique), `oauthAccounts.provider + providerUserId`, `role` | Mật khẩu băm bằng `crypto.scrypt` (`salt:hash`). Vai trò đăng ký công khai chỉ gồm `GUEST` và `HOST`. |
| `auth-service` (`4001`) | `refresh_tokens` | `jti` (unique), `userId`, TTL index `expiresAtDate` | Tự động xóa token hết hạn nhờ MongoDB TTL index. |
| `homestay-service` (`4002`) | `homestays` | `id` (unique), `slug` (unique), `hostId`, `active + createdAt`, `city + category + pricePerNight` | Lưu tọa độ GPS (`location.lat/lng`), ảnh minh họa (`images`), ảnh bìa (`coverImageUrl`), tiện nghi & nội quy. |
| `booking-service` (`4004`) | `bookings` | `id` (unique), `bookingCode` (unique), `homestayId + status + checkIn + checkOut`, `guestId + createdAt`, `hostId + createdAt` | Lưu `guestPhone` (bắt buộc), `checkInTime` (bước 30 phút), bảng tính giá `pricing`, trạng thái đặt & thanh toán. |
| `review-service` (`4005`) | `reviews` | `id` (unique), `homestayId + createdAt`, `guestId` | Chấm điểm 4 tiêu chí (`cleanliness`, `location`, `communication`, `value`) và phản hồi của chủ nhà (`hostReply`). |
| `communication-service` (`4006`) | `notifications` | `id` (unique), `userId + createdAt`, `read` | Thông báo sự kiện đặt phòng, thanh toán, hoàn tiền, đánh giá, tin nhắn mới. |
| `communication-service` (`4006`) | `conversations` | `id` (unique), `participants.userId + lastMessageAt`, `homestayId` | Hội thoại trực tiếp giữa Khách và Chủ Homestay theo từng căn phòng. |
| `communication-service` (`4006`) | `messages` | `id` (unique), `conversationId + createdAt` | Lịch sử tin nhắn thời gian thực qua Socket.IO. |
| `payment-service` (`4007`) | `payments` | `id` (unique), `transactionCode` (unique), `bookingId + updatedAt`, `guestId + createdAt`, `hostId + createdAt`, `status` | Lưu giao dịch VietQR, MoMo/VNPay Sandbox, tiền mặt khi nhận phòng, mã hoàn tiền `refundCode`. |

## Khởi tạo tài khoản Quản trị viên riêng tư

Không có bất kỳ tài khoản mẫu hoặc mật khẩu mặc định nào trong mã nguồn. Chủ sở hữu hệ thống khởi tạo tài khoản `ADMIN` trực tiếp vào MongoDB bằng lệnh:

```bash
npm run db:create-admin
```
