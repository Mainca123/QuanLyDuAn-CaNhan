# Quản lý công trình · ứng dụng Chủ thầu

Ứng dụng Flutter cho vai trò Chủ thầu, kết nối trực tiếp với REST API hiện có trong `backend/`.

## Chạy ứng dụng

Từ thư mục `mobile/`, lấy dependencies rồi chạy ứng dụng:

```sh
flutter pub get
flutter run
```

Mặc định ứng dụng gọi `http://10.0.2.2:4000/api`, địa chỉ loopback từ Android Emulator tới máy đang chạy backend. Có thể cấu hình địa chỉ API lúc chạy:

```sh
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:4000/api
```

Trên thiết bị thật, thay `10.0.2.2` bằng địa chỉ IP LAN của máy chạy backend, ví dụ `http://192.168.1.20:4000/api`. Thiết bị và máy chủ cần truy cập được nhau qua mạng.

Nếu thư mục chưa có native runner, tạo Android/iOS scaffolding một lần bằng Flutter CLI:

```sh
flutter create --platforms=android,ios --project-name quan_ly_du_an_mobile .
```

API mặc định dùng HTTP trong môi trường phát triển. Với Android, đặt `android:usesCleartextTraffic="true"` trên thẻ `<application>` trong `android/app/src/main/AndroidManifest.xml` nếu bản Android của bạn chặn HTTP cleartext. Đảm bảo ứng dụng có quyền `android.permission.INTERNET`.

## Những phần chính

- Đăng nhập bằng username hoặc số điện thoại; access token được lưu bằng `shared_preferences`.
- Trang chủ hiển thị công trình, KPI, nhân công và quy trình quyết toán hai bước.
- Nhân công có tìm kiếm, lọc theo công trình, lịch sử tham gia và lịch công theo tháng.
- Chấm công theo ngày hoặc nhập hàng loạt cho nhiều nhân công.
- Sổ chi phí hỗ trợ chi phí, tạm ứng, chi hộ, lọc giao dịch, xác nhận lưu/xóa và đính kèm ảnh biên nhận.
- Công trình đã quyết toán chuyển sang chế độ chỉ xem; bảng lương cho phép đánh dấu từng khoản đã thanh toán.

## API được sử dụng

Đường dẫn dưới đây tương đối tới `API_BASE_URL`:

| Mục | Endpoint |
| --- | --- |
| Đăng nhập / tài khoản hiện tại | `POST /auth/login`, `GET /auth/me` |
| Công trình / tổng hợp | `GET /projects`, `GET /projects/:id/summary` |
| Nhân công / chi tiết | `GET /workers`, `GET /workers/:id/detail`, `POST /workers`, `POST /projects/:id/workers` |
| Quyết toán / lương | `GET, POST /projects/:id/settlement`, `PATCH /projects/:id/payroll/:workerId` |
| Chấm công | `POST /attendance/batch` |
| Danh mục / sổ giao dịch | `GET /categories`, `POST /entries`, `DELETE /entries/:id`, `POST /entries/:id/reimburse` |
| Ảnh biên nhận | `POST /uploads` với multipart field `file` |
