# Công Trình · Hệ thống Quản lý Dự án Đa Chủ Thầu

Monorepo gồm **Backend (Node.js + Express + Prisma + PostgreSQL)**, **Web (React + Vite + TypeScript: Web Admin & Web Chủ thầu dùng chung 1 cổng đăng nhập)**, **Mobile App (Flutter cho Chủ thầu)** và bản **Web Demo tĩnh** (`cong-trinh-demo/`).

## Cấu trúc thư mục

- `docker-compose.yml` — PostgreSQL 16 cho môi trường phát triển.
- `backend/` — REST API (JWT Auth, cô lập dữ liệu theo `owner_id`, quản lý chủ thầu, dự án, nhân công, chấm công, sổ chi, upload hóa đơn, quyết toán 2 bước và bảng trả lương).
- `web/` — Ứng dụng Web React: tự động phân quyền sang **Web Admin** (màu navy) hoặc **Trang Chủ thầu** (4 tab màu xanh lá).
- `mobile/` — Ứng dụng Flutter 4 tab cho Chủ thầu kết nối chung API Backend.
- `cong-trinh-demo/` & `cong-trinh-demo.html` — Bản demo tương tác thuần trình duyệt (tham chiếu luồng).

## Hướng dẫn chạy nhanh

### 1. Khởi động PostgreSQL (Docker Desktop)
```bash
docker compose up -d
```

### 2. Khởi tạo & chạy Backend (`http://localhost:4000`)
```bash
cd backend
npm install
npx prisma db push
npm run prisma:seed
npm run dev
```

### 3. Chạy Web React (`http://localhost:5173`)
```bash
cd web
npm install
npm run dev
```

### 4. Chạy App Flutter (`mobile/`)
```bash
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:4000/api
```

## Tài khoản mẫu (sau khi seed)
- **Web Admin**: `admin` / `1234`
- **Chủ thầu 1 (Anh Minh · Thầu An Phú)**: `user` / `1234`
- **Chủ thầu 2 (Chị Lan · Xây dựng Bắc Hà)**: `thau2` / `1234`
