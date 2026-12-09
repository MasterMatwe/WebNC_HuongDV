# AnStay — Nền Tảng Thuê & Quản Lý Homestay

Ứng dụng đặt phòng và quản lý homestay xây dựng theo kiến trúc **Monorepo + Microservices** (Next.js App Router + NestJS + MongoDB/Mongoose).

---

## 1. Yêu cầu môi trường (Windows / macOS / Linux)

Trước khi cài đặt, máy chạy dự án cần có:

- **Node.js**: phiên bản `18.x` trở lên (khuyến nghị `20.x` LTS trở lên).
- **npm**: phiên bản `9.x` trở lên (đi kèm Node.js, hỗ trợ `workspaces`).
- **Git**: để tải mã nguồn về máy.
- **MongoDB** (chọn 1 trong 3 cách):
  1. **MongoDB Atlas** (Cloud miễn phí — không cần cài phần mềm DB trên máy).
  2. **MongoDB Community Server** (`6.x` / `7.x`) cài trực tiếp trên máy.
  3. **Docker** (chạy nhanh qua tệp `docker-compose.yml` có sẵn).
- **Cổng mạng trống**: `3000`, `4000`–`4007` (và `27017` nếu chạy MongoDB cài trên máy / Docker).

Kiểm tra nhanh môi trường:

```bash
node -v
npm -v
git --version
```

---

## 2. Hướng dẫn cài đặt trên máy mới

### Bước 1: Tải mã nguồn về máy

```bash
git clone https://github.com/MasterMatwe/WebNC_HuongDV.git
cd WebNC_HuongDV
```

*(Nếu làm việc trên nhánh riêng, chuyển nhánh trước khi cài: `git checkout <tên-nhánh>`.)*

### Bước 2: Cài đặt toàn bộ thư viện

```bash
npm install
```

*(Trên Windows PowerShell, nếu gặp lỗi chặn chạy tệp `.ps1`, hãy thay `npm` bằng `npm.cmd` cho tất cả các lệnh bên dưới, ví dụ: `npm.cmd install`.)*

### Bước 3: Tạo tệp cấu hình môi trường `.env`

Sao chép tệp mẫu `.env.example` thành `.env` tại thư mục gốc dự án:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Mở tệp `.env` và cấu hình tối thiểu các mục sau:

- **`MONGODB_URI`**: chuỗi kết nối tới cơ sở dữ liệu MongoDB của bạn:
  - Dùng **MongoDB Atlas**: dán chuỗi `mongodb+srv://<db_user>:<db_password>@<cluster>/anstay?retryWrites=true&w=majority` (nhớ mở quyền IP trong **Network Access** và cấp quyền đọc/ghi trong **Database Access** trên Atlas).
  - Dùng **MongoDB cài trên máy / Docker**: giữ nguyên chuỗi mặc định trong `.env.example`.
- **`JWT_ACCESS_SECRET`** và **`JWT_REFRESH_SECRET`**: nên đổi sang chuỗi ngẫu nhiên riêng khi triển khai thật.
- *(Tùy chọn)* **`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`** hoặc **`FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET`** nếu muốn dùng đăng nhập mạng xã hội thật.

*(Tệp `.env` đã nằm trong `.gitignore` — không đẩy lên Git.)*

### Bước 4: Khởi động MongoDB (chỉ cần nếu dùng Docker hoặc cài trên máy)

- **Nếu dùng Docker**:
  ```bash
  docker compose up -d
  ```
- **Nếu dùng MongoDB Community Server**: đảm bảo dịch vụ MongoDB đang chạy nền.
- **Nếu dùng MongoDB Atlas**: bỏ qua bước này.

### Bước 5: Build các gói dùng chung (shared packages)

```bash
npm run build:packages
```

### Bước 6: Khởi tạo dữ liệu cơ sở dữ liệu

1. **Tạo tài khoản Quản trị viên riêng tư trong MongoDB** (nhập trực tiếp trong terminal, không lưu trong mã nguồn):
   ```bash
   npm run db:create-admin
   ```
2. *(Tùy chọn)* **Nạp dữ liệu mẫu Homestay & giao dịch vào MongoDB** để kiểm thử giao diện ngay (không ảnh hưởng tài khoản Quản trị viên):
   ```bash
   npm run db:seed
   ```
3. *(Tùy chọn)* **Xóa toàn bộ dữ liệu thử nghiệm** (giữ nguyên tài khoản Quản trị viên):
   ```bash
   npm run db:reset
   ```

---

## 3. Hướng dẫn chạy dự án

### Chạy toàn bộ hệ thống (Chế độ phát triển)

Lệnh duy nhất để khởi chạy đồng thời Web App (`3000`), API Gateway (`4000`) và toàn bộ 7 microservice (`4001`–`4007`):

```bash
npm run dev
```

Khi terminal hiện đủ log kết nối MongoDB của các service và Next.js báo sẵn sàng, mở trình duyệt truy cập ứng dụng trên cổng **`3000`**.

### Chạy riêng từng dịch vụ (khi cần kiểm tra độc lập)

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

### Kiểm tra, kiểm thử & Build Production

```bash
# Kiểm tra kiểu TypeScript toàn bộ monorepo
npm run typecheck

# Chạy toàn bộ kiểm thử tự động (Vitest + React Testing Library)
npm run test

# Chạy kiểm thử kèm báo cáo độ phủ (Coverage)
npm run test:coverage

# Build toàn bộ packages, microservices và Next.js
npm run build
```

---

## 4. Xử lý nhanh các lỗi thường gặp khi cài trên máy mới

- **Windows PowerShell báo lỗi `running scripts is disabled` khi gõ `npm`**: dùng `npm.cmd` (ví dụ `npm.cmd install`, `npm.cmd run dev`) hoặc mở **Command Prompt (cmd)**.
- **Lỗi `bad auth : authentication failed` với MongoDB Atlas**: kiểm tra lại mật khẩu của **Database User** trong `MONGODB_URI` (xóa dấu `< >` quanh mật khẩu; mã hóa ký tự đặc biệt như `@` → `%40` nếu có; đảm bảo user có quyền **Read and write**).
- **Lỗi timeout / không kết nối được MongoDB Atlas**: vào Atlas → **Network Access** → thêm địa chỉ IP của máy hiện tại (hoặc `0.0.0.0/0` cho môi trường phát triển).
- **Lỗi `EADDRINUSE` (trùng cổng)**: tắt tiến trình đang chiếm cổng `3000` hoặc `4000`–`4007`, hoặc đổi số cổng tương ứng trong tệp `.env`.
- **Lỗi thiếu module `@homestay/shared-types` hoặc `@homestay/shared-validation`**: chạy lại `npm run build:packages` trước khi khởi động dự án.
