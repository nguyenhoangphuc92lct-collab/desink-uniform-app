# DesInk — Hệ thống Quản lý Xưởng in ấn & Thiết kế Đồng phục

Ứng dụng web quản lý quy trình thiết kế và in đồng phục theo yêu cầu, gồm **2 cổng độc lập** có phân quyền RBAC nghiêm ngặt và đồng bộ dữ liệu realtime xuyên thiết bị.

## 1. Đường dẫn đang hoạt động (Production)

- **Cổng Khách hàng:** https://desink-uniform.netlify.app/index.html
- **Cổng Nội bộ (Sales / Designer / Sản xuất / Admin):** https://desink-uniform.netlify.app/staff.html
- **API dữ liệu realtime:**
  - `GET / POST https://desink-uniform.netlify.app/api/state`
  - `GET https://desink-uniform.netlify.app/api/version`

## 2. Cấu trúc thư mục

```text
desink-uniform-app/
├── public/
│   ├── index.html                  # Cổng Khách hàng
│   ├── staff.html                  # Cổng Nội bộ (Sales, Designer, Sản xuất, Admin)
│   ├── css/styles.css              # Design system & hiệu ứng hover/scroll
│   ├── js/
│   │   ├── data.js                 # Store, Auth/OTP, RBAC, nghiệp vụ & đồng bộ realtime
│   │   ├── views-auth.js           # Đăng nhập, Đăng ký (SĐT), OTP, Quên mật khẩu
│   │   ├── views-shared.js         # Thông báo & Tài khoản dùng chung
│   │   ├── views-customer.js       # Trang chủ, Sản phẩm, Thiết kế theo yêu cầu, Mockup, Đặt hàng, Theo dõi
│   │   ├── views-staff.js          # Sales, Designer, Sản xuất (QC/Tiến độ) & Kho vật tư
│   │   ├── views-admin.js          # Dashboard, Giám sát, Nhân viên, Sản phẩm, Bảng giá in, Hủy & Sự cố
│   │   └── app.js                  # Router, sidebar, route guard, modal, toast, scroll reveal
│   └── assets/images/              # 10 ảnh sản phẩm & banner cục bộ
├── netlify/functions/
│   ├── api-state.mts               # Serverless Function lưu/đọc JSON trên Netlify Blobs (strong consistency)
│   └── api-version.mts             # Serverless Function kiểm tra phiên bản phục vụ polling realtime
├── database/
│   ├── desink-live-snapshot.json   # Bản sao JSON đầy đủ lấy từ database đang chạy (version 183)
│   └── desink-schema.sql           # Schema SQL chuẩn hóa (17 bảng) kèm INSERT dữ liệu thật
├── server.py                       # Backend Python chạy cục bộ (SSE realtime + lưu server-db.json)
├── server-db.json                  # Dữ liệu JSON dùng trực tiếp khi chạy server.py
├── netlify.toml                    # Cấu hình publish/functions & header no-cache
├── package.json                    # Phụ thuộc @netlify/blobs, @netlify/functions
└── README.md                       # Tài liệu hướng dẫn này
```

## 3. Cơ sở dữ liệu (Database)

Hệ thống chạy trên production sử dụng **Netlify Blobs** (lưu toàn bộ state dưới dạng JSON với strong consistency). Để tiện nộp bài, kiểm tra hoặc chuyển sang hệ quản trị CSDL quan hệ, thư mục `database/` đã kèm sẵn 2 định dạng:

1. **`database/desink-live-snapshot.json`**: Bản sao dữ liệu sống mới nhất (`version = 183`) tải trực tiếp từ `/api/state`.
2. **`database/desink-schema.sql`**: Lược đồ quan hệ chuẩn ANSI SQL gồm **17 bảng** kèm đầy đủ câu lệnh `INSERT INTO` (đã loại bỏ hoàn toàn các phần đã xóa như Voucher và Đánh giá sản phẩm):
   - `users`, `user_addresses`
   - `materials`, `products`, `pricing_rules`
   - `orders`, `order_sizes`, `design_versions`, `order_history`, `cancel_requests`
   - `payments`, `incidents`, `restock_requests`, `inventory_logs`
   - `notifications`, `audit_logs`, `contact_messages`
   - Đã kiểm thử thực thi trên **SQLite 3** với `PRAGMA foreign_keys = ON` (**0 lỗi SQL, 0 lỗi khóa ngoại**).
   - *Lưu ý khi import MySQL 8+ / PostgreSQL:* Bỏ dòng `PRAGMA foreign_keys = ON;` ở đầu file `desink-schema.sql`.

## 4. Hướng dẫn chạy cục bộ (Local)

Yêu cầu: **Python 3.10+** (không cần cài thêm thư viện ngoài).

```bash
cd desink-uniform-app
python server.py
```

Sau đó mở trình duyệt:
- Cổng Khách hàng: `http://127.0.0.1:8765/index.html`
- Cổng Nội bộ: `http://127.0.0.1:8765/staff.html`

`server.py` tự động đọc/ghi dữ liệu vào `server-db.json` (đã cập nhật sẵn dữ liệu live mới nhất) và đồng bộ realtime giữa nhiều tab qua Server-Sent Events (SSE) + polling.

## 5. Tài khoản Demo (Mật khẩu chung: `Desink@123`)

| Vai trò | Cổng đăng nhập | Số điện thoại | Tên hiển thị |
| --- | --- | --- | --- |
| Khách hàng | `index.html` | `0900100001` | Nguyễn Văn A |
| Khách hàng | `index.html` | `0912345678` | Hoàng Việt Anh |
| Sales | `staff.html` | `0900200001` | Lê Minh Tuấn |
| Designer | `staff.html` | `0900300001` | Trần Thị B |
| Sản xuất & Kho | `staff.html` | `0900400001` | Phạm Hoàng Nam |
| Admin | `staff.html` | `0900500001` | Quách Học Kỳ |

Ngoài ra, cả 2 cổng đều hỗ trợ tự tạo tài khoản mới bằng số điện thoại (xác thực OTP mô phỏng ngay trên màn hình, dữ liệu ban đầu sạch = `0`, sau khi đăng ký xong tự quay về màn hình Đăng nhập).

## 6. Triển khai lại lên Netlify

```bash
npm install
npx netlify-cli deploy --prod --dir=public --functions=netlify/functions
```
