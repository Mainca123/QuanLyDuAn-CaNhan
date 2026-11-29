# Công Trình · Hệ thống Quản lý Dự án Đa Chủ Thầu

Monorepo gồm **Backend (Node.js + Express + Prisma + PostgreSQL)**, **Web (React + Vite + TypeScript: Web Admin & Web Chủ thầu dùng chung 1 cổng đăng nhập)** và **Mobile App (Flutter cho Chủ thầu)**.

## Cấu trúc thư mục

- `backend/` — REST API (JWT Auth, Helmet, Rate Limit, cô lập dữ liệu theo `owner_id`, quản lý chủ thầu, dự án, nhân công, chấm công, sổ chi, upload ảnh Cloudinary/GCS, quyết toán 2 bước và bảng trả lương). Tự động serve bản build `web/dist/` khi triển khai production.
- `web/` — Ứng dụng Web React: tự động phân quyền sang **Web Admin** hoặc **Trang Chủ thầu**.
- `mobile/` — Ứng dụng Flutter 4 tab cho Chủ thầu, tích hợp kiểm tra cập nhật ngầm qua GitHub Releases.
- `render.yaml` — Render Blueprint triển khai trọn gói BE + FE Web lên Render trong 1 Web Service.
- `.github/workflows/build-apk.yml` — Tự động build Android APK và phát hành lên GitHub Releases khi push tag `v*`.

## Triển khai lên Render (BE + FE Web chung 1 dịch vụ)

1. Vào [Render Dashboard](https://dashboard.render.com/) → **New → Blueprint** → chọn repo `Mainca123/QuanLyDuAn-CaNhan`.
2. Render tự đọc [render.yaml](render.yaml) và yêu cầu nhập các biến môi trường bí mật:
   - `DATABASE_URL`: chuỗi kết nối PostgreSQL / TiDB Cloud (`?sslmode=require&schema=quanlyduan`)
   - `CORS_ORIGIN`: domain Render của bạn (ví dụ `https://quanlyduan-app.onrender.com`)
   - `CLOUDINARY_API_KEY` & `CLOUDINARY_API_SECRET`
3. Bấm **Apply** — Render tự build `web/` + `backend/`, đồng bộ bảng Prisma và khởi chạy.

## Phát hành APK tự động qua GitHub Releases

1. Vào GitHub repo → **Settings → Secrets and variables → Actions** → thêm secret `API_BASE_URL` (ví dụ `https://quanlyduan-app.onrender.com/api`).
2. Tạo tag phiên bản và push:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
3. GitHub Actions tự build `CongTrinh-v1.0.0.apk` và đăng lên mục **Releases**. Mỗi lần mở app, Flutter sẽ kiểm tra ngầm bản mới và chỉ hiện thông báo khi có tag mới hơn trên GitHub.

## Chạy phát triển trên máy (Local Dev)

```bash
# Terminal 1: Backend (http://localhost:4000)
cd backend
npm install
npx prisma db push
npm run prisma:seed
npm run dev

# Terminal 2: Web React (http://localhost:5173)
cd web
npm install
npm run dev
```
