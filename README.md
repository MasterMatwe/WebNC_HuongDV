# AnStay — Nền Tảng Thuê & Quản Lý Homestay

Ứng dụng đặt phòng và quản lý homestay xây dựng theo kiến trúc **Monorepo + Microservices** (Next.js App Router + NestJS).

---

## 1. Yêu cầu môi trường để chạy dự án

- **Node.js**: phiên bản `22.5` trở lên (dự án dùng SQLite tích hợp sẵn trong Node.js).
- **npm**: phiên bản `9.x` trở lên (đi kèm khi cài Node.js, hỗ trợ npm workspaces).
- **Git**: để tải mã nguồn về máy.
- **Cơ sở dữ liệu**: SQLite lưu trong tệp `data/homestay.sqlite`; không cần cài database server.
- **Cổng mạng trống**: đảm bảo các cổng `3000` và `4000`–`4007` không bị ứng dụng khác chiếm dụng.

Kiểm tra nhanh phiên bản đã cài:

```bash
node -v
npm -v
```

---

## 2. Cách cài đặt dự án

### Bước 1: Tải mã nguồn về máy

```bash
git clone https://github.com/MasterMatwe/WebNC_HuongDV.git
cd WebNC_HuongDV
```

### Bước 2: Cài đặt toàn bộ thư viện (dependencies)

```bash
npm install
```

### Bước 3: (Tùy chọn) Tạo tệp cấu hình môi trường

Sao chép tệp mẫu `.env.example` thành `.env` ở thư mục gốc nếu bạn muốn tùy chỉnh đường dẫn database, cổng, khóa JWT hoặc khóa OAuth Google/Facebook:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Mặc định, ứng dụng tạo database local tại `data/homestay.sqlite` khi các service khởi động lần đầu. Dữ liệu mẫu chỉ được thêm khi các bảng tương ứng còn trống; dữ liệu được giữ nguyên sau khi khởi động lại.

Các nhóm dữ liệu được lưu gồm tài khoản/refresh token, homestay, booking, giao dịch thanh toán sandbox, review, hội thoại/tin nhắn và thông báo. Có thể đổi vị trí tệp bằng biến `DATABASE_PATH` trong `.env`.

Chỉ khách có booking ở trạng thái `COMPLETED` mới được đánh giá homestay tương ứng; mỗi booking chỉ được đánh giá một lần.

### Bước 4: Build các gói dùng chung (shared packages)

```bash
npm run build:packages
```

---

## 3. Cách chạy dự án

### Chạy toàn bộ hệ thống (chế độ phát triển)

Khởi động đồng thời Web App, API Gateway và toàn bộ các microservice (`auth`, `homestay`, `search`, `booking`, `review`, `communication`, `payment`):

```bash
npm run dev
```

*(Trên Windows PowerShell, nếu gặp lỗi chặn script `.ps1`, hãy dùng `npm.cmd` thay cho `npm`, ví dụ `npm.cmd run dev`.)*

### Chạy riêng từng dịch vụ (khi cần debug)

```bash
npm run dev:auth       # Auth Service (cổng 4001)
npm run dev:homestay   # Homestay Service (cổng 4002)
npm run dev:search     # Search Service (cổng 4003)
npm run dev:booking    # Booking Service (cổng 4004)
npm run dev:review     # Review Service (cổng 4005)
npm run dev:comm       # Communication Service (cổng 4006)
npm run dev:payment    # Payment Service (cổng 4007)
npm run dev:gateway    # API Gateway (cổng 4000)
npm run dev:web        # Next.js Web App (cổng 3000)
```

### Các lệnh kiểm tra & build production

```bash
# Kiểm tra kiểu TypeScript toàn bộ dự án
npm run typecheck

# Chạy kiểm thử tự động (web UI và booking/review services)
npm run test

# Chạy kiểm thử kèm báo cáo độ phủ (Coverage)
npm run test:coverage

# Kiểm thử lưu/đọc SQLite và tính bền vững dữ liệu
npm run test:database

# Build toàn bộ hệ thống cho môi trường production
npm run build
```

---

## 4. Tài khoản mẫu để trải nghiệm

| Vai trò | Tên đăng nhập | Mật khẩu |
| :--- | :--- | :--- |
| **Khách thuê (`GUEST`)** | `khachhang` | `123456` |
| **Chủ Homestay (`HOST`)** | `chuhomestay` | `123456` |
| **Quản trị viên (`ADMIN`)** | `admin` | `admin123` |
