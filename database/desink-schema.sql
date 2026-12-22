-- ============================================================================
-- DesInk Uniform Management System - Relational Database Schema & Live Data
-- Exported at: 2026-12-22T04:59:10.522505+00:00
-- Live API Version: 189 (Source: https://desink-uniform.netlify.app/api/state)
-- Compatible with: PostgreSQL, MySQL 8+, SQLite 3 (ANSI SQL types)
-- Note: Excludes removed Voucher and Product Review features.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Users (Customers, Sales, Designer, Produce, Admin)
CREATE TABLE users (
    id VARCHAR(40) PRIMARY KEY,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    is_demo SMALLINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    position VARCHAR(100),
    failed_login_count INT NOT NULL DEFAULT 0,
    locked_until VARCHAR(40),
    created_at VARCHAR(40)
);

-- 2. Customer Shipping Addresses
CREATE TABLE user_addresses (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(40) NOT NULL,
    receiver VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    detail TEXT NOT NULL,
    is_default SMALLINT NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 3. Raw Materials / Inventory
CREATE TABLE materials (
    id VARCHAR(40) PRIMARY KEY,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(150) NOT NULL,
    type VARCHAR(80) NOT NULL,
    unit VARCHAR(40) NOT NULL,
    stock DOUBLE PRECISION NOT NULL DEFAULT 0,
    min_threshold DOUBLE PRECISION NOT NULL DEFAULT 0
);

-- 4. Products / Blank Apparel Catalog
CREATE TABLE products (
    id VARCHAR(40) PRIMARY KEY,
    sku VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(80) NOT NULL,
    fabric VARCHAR(80),
    color VARCHAR(80),
    price DOUBLE PRECISION NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'Còn hàng',
    is_active SMALLINT NOT NULL DEFAULT 1,
    featured SMALLINT NOT NULL DEFAULT 0,
    material_id VARCHAR(40),
    image TEXT,
    description TEXT,
    FOREIGN KEY (material_id) REFERENCES materials(id)
);

-- 5. Tiered Printing Pricing Rules
CREATE TABLE pricing_rules (
    id VARCHAR(40) PRIMARY KEY,
    print_type VARCHAR(100) NOT NULL,
    min_qty INT NOT NULL,
    max_qty INT NOT NULL,
    unit_print_fee DOUBLE PRECISION NOT NULL,
    effective_from VARCHAR(40)
);

-- 6. Orders
CREATE TABLE orders (
    id VARCHAR(40) PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    is_demo_data SMALLINT NOT NULL DEFAULT 0,
    customer_id VARCHAR(40),
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    product_id VARCHAR(40),
    product_name VARCHAR(200) NOT NULL,
    product_category VARCHAR(80),
    fabric VARCHAR(80),
    color VARCHAR(100),
    print_type VARCHAR(100),
    print_position VARCHAR(255),
    total_qty INT NOT NULL DEFAULT 0,
    unit_price DOUBLE PRECISION NOT NULL DEFAULT 0,
    print_fee_per_unit DOUBLE PRECISION NOT NULL DEFAULT 0,
    design_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
    shipping_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
    shipping_method VARCHAR(100),
    payment_method VARCHAR(100),
    deposit_percent DOUBLE PRECISION NOT NULL DEFAULT 30,
    deposit_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
    deposit_paid SMALLINT NOT NULL DEFAULT 0,
    remaining_paid SMALLINT NOT NULL DEFAULT 0,
    total_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
    quote_code VARCHAR(40),
    quoted_at VARCHAR(40),
    due_date VARCHAR(40),
    delivered_at VARCHAR(40),
    address TEXT,
    note TEXT,
    reference_images_json TEXT,
    status VARCHAR(40) NOT NULL,
    progress INT NOT NULL DEFAULT 0,
    qc_status VARCHAR(20) DEFAULT 'PENDING',
    tracking_code VARCHAR(80),
    carrier VARCHAR(60),
    material_reserved SMALLINT NOT NULL DEFAULT 0,
    thieu_vat_tu SMALLINT NOT NULL DEFAULT 0,
    assigned_designer_id VARCHAR(40),
    assigned_designer_name VARCHAR(150),
    created_at VARCHAR(40),
    FOREIGN KEY (customer_id) REFERENCES users(id),
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (assigned_designer_id) REFERENCES users(id)
);

-- 7. Order Size Breakdown
CREATE TABLE order_sizes (
    id INT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    size_label VARCHAR(10) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 8. Design Mockup Versions
CREATE TABLE design_versions (
    id INT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    version_num INT NOT NULL,
    label VARCHAR(100) NOT NULL,
    author VARCHAR(150),
    note TEXT,
    vector_file VARCHAR(255),
    angles_json TEXT,
    customer_feedback TEXT,
    feedback_image TEXT,
    is_final SMALLINT NOT NULL DEFAULT 0,
    created_at VARCHAR(40),
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 9. Order Status History Timeline
CREATE TABLE order_history (
    id INT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    status VARCHAR(40) NOT NULL,
    label VARCHAR(255) NOT NULL,
    note TEXT,
    event_time VARCHAR(40),
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 10. Order Cancellation & Refund Requests
CREATE TABLE cancel_requests (
    id INT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL UNIQUE,
    reason TEXT NOT NULL,
    requested_by VARCHAR(150),
    requested_at VARCHAR(40),
    refund_percent DOUBLE PRECISION NOT NULL DEFAULT 0,
    refund_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
    sales_proposed SMALLINT NOT NULL DEFAULT 0,
    sales_note TEXT,
    admin_status VARCHAR(30) DEFAULT 'PENDING',
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 11. Payments / Invoices
CREATE TABLE payments (
    id VARCHAR(40) PRIMARY KEY,
    invoice_code VARCHAR(60) NOT NULL,
    order_id VARCHAR(40),
    order_code VARCHAR(40),
    amount DOUBLE PRECISION NOT NULL DEFAULT 0,
    type VARCHAR(80),
    method VARCHAR(100),
    status VARCHAR(30) DEFAULT 'PAID',
    is_demo_data SMALLINT NOT NULL DEFAULT 0,
    created_at VARCHAR(40),
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 12. Production QC Incidents / Error Logs
CREATE TABLE incidents (
    id VARCHAR(40) PRIMARY KEY,
    order_id VARCHAR(40),
    order_code VARCHAR(40),
    reporter VARCHAR(150),
    error_type VARCHAR(120),
    defect_qty INT NOT NULL DEFAULT 0,
    description TEXT,
    status VARCHAR(30) DEFAULT 'PENDING',
    resolution TEXT,
    is_demo_data SMALLINT NOT NULL DEFAULT 0,
    created_at VARCHAR(40),
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 13. Material Restock Requests
CREATE TABLE restock_requests (
    id VARCHAR(40) PRIMARY KEY,
    material_id VARCHAR(40),
    material_code VARCHAR(40),
    material_name VARCHAR(150),
    needed_qty DOUBLE PRECISION NOT NULL DEFAULT 0,
    order_codes_json TEXT,
    is_demo_data SMALLINT NOT NULL DEFAULT 0,
    created_at VARCHAR(40),
    FOREIGN KEY (material_id) REFERENCES materials(id)
);

-- 14. Inventory Import/Export Logs
CREATE TABLE inventory_logs (
    id VARCHAR(40) PRIMARY KEY,
    material_id VARCHAR(40),
    material_name VARCHAR(150),
    type VARCHAR(40) NOT NULL,
    qty DOUBLE PRECISION NOT NULL DEFAULT 0,
    supplier VARCHAR(200),
    staff_name VARCHAR(150),
    note TEXT,
    is_demo_data SMALLINT NOT NULL DEFAULT 0,
    created_at VARCHAR(40),
    FOREIGN KEY (material_id) REFERENCES materials(id)
);

-- 15. Role-based Notifications
CREATE TABLE notifications (
    id VARCHAR(40) PRIMARY KEY,
    role VARCHAR(20) NOT NULL,
    user_id VARCHAR(40),
    category VARCHAR(40),
    title VARCHAR(255) NOT NULL,
    body TEXT,
    event_time VARCHAR(40),
    is_read SMALLINT NOT NULL DEFAULT 0,
    is_demo_data SMALLINT NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 16. System Audit Logs
CREATE TABLE audit_logs (
    id VARCHAR(40) PRIMARY KEY,
    actor VARCHAR(150),
    action VARCHAR(150),
    target VARCHAR(150),
    detail TEXT,
    event_time VARCHAR(40),
    is_demo_data SMALLINT NOT NULL DEFAULT 0
);

-- 17. Customer Contact Messages
CREATE TABLE contact_messages (
    id VARCHAR(40) PRIMARY KEY,
    customer_name VARCHAR(150),
    customer_phone VARCHAR(20),
    subject VARCHAR(200),
    message TEXT,
    created_at VARCHAR(40)
);

-- ============================================================================
-- LIVE DATA INSERTS
-- ============================================================================

INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('KH01', '#KH01', 'Nguyễn Văn A', 'nguyenvana@gmail.com', '0900100001', '$2b$10$r4aqnvdsnk', 'CUSTOMER', 1, 'ACTIVE', 'Khách hàng', 0, NULL, '2026-08-12T08:00:00Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('NV02', '#NV02', 'Lê Minh Tuấn', 'sales@desink.vn', '0900200001', '$2b$10$r4aqnvdsnk', 'SALES', 1, 'ACTIVE', 'Nhân viên Sales', 0, NULL, '2026-05-01T08:00:00Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('NV01', '#NV01', 'Trần Thị B', 'designer@desink.vn', '0900300001', '$2b$10$r4aqnvdsnk', 'DESIGNER', 1, 'ACTIVE', 'Thiết kế', 0, NULL, '2026-05-05T08:00:00Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('NV03', '#NV03', 'Phạm Hoàng Nam', 'produce@desink.vn', '0900400001', '$2b$10$r4aqnvdsnk', 'PRODUCE', 1, 'ACTIVE', 'Sản xuất & Kho', 0, NULL, '2026-05-10T08:00:00Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('NV00', '#NV00', 'Quách Học Kỳ', 'admin@desink.vn', '0900500001', '$2b$10$r4aqnvdsnk', 'ADMIN', 1, 'ACTIVE', 'Quản lý xưởng', 0, NULL, '2026-04-01T08:00:00Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('KH02', '#KH02', 'Hoàng Việt Anh', 'vietanh@gmail.com', '0912345678', '$2b$10$r4aqnvdsnk', 'CUSTOMER', 1, 'ACTIVE', 'Khách hàng', 0, NULL, '2026-08-20T09:30:00Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('KHRVW9QK', '#KH03', 'Lê Netlify KH', 'nl.kh@test.vn', '0933111222', '$2b$10$sm11pxdsnk', 'CUSTOMER', 0, 'ACTIVE', 'Khách hàng', 0, NULL, '2026-12-20T14:35:12.671Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('NVQ1XYNP', '#NV05', 'Lê Netlify Sales', 'nl.sales@test.vn', '0922111222', '$2b$10$sm11pxdsnk', 'SALES', 0, 'ACTIVE', 'Nhân viên Sales', 0, NULL, '2026-12-20T14:35:43.238Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('KH9TD637', '#KH04', 'ggggggggggg', '', '0900000000', '$2b$10$sm11pxdsnk', 'CUSTOMER', 0, 'ACTIVE', 'Khách hàng', 0, NULL, '2026-12-20T15:37:07.826Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('KHSQIYJW', '#KH05', 'Kiểm Thử Flow', '', '0987612345', '$2b$10$xcjoz3dsnk', 'CUSTOMER', 0, 'ACTIVE', 'Khách hàng', 0, NULL, '2026-12-20T15:58:52.940Z');
INSERT INTO users (id, code, name, email, phone, password_hash, role, is_demo, status, position, failed_login_count, locked_until, created_at) VALUES ('KHBREXO3', '#KH06', 'ggggggggggg', '', '0901111111', '$2b$10$x50bxzdsnk', 'CUSTOMER', 0, 'ACTIVE', 'Khách hàng', 0, NULL, '2026-12-20T16:02:18.526Z');
INSERT INTO user_addresses (id, user_id, receiver, phone, detail, is_default) VALUES ('ADDR1', 'KH01', 'Nguyễn Văn A', '0900100001', '123 Đường ABC, Phường DEF, TP.HCM', 1);
INSERT INTO user_addresses (id, user_id, receiver, phone, detail, is_default) VALUES ('ADDR2', 'KH01', 'Nguyễn Văn A (Công ty)', '0900100001', '97 Man Thiện, Hiệp Phú, Thủ Đức, TP.HCM', 0);
INSERT INTO user_addresses (id, user_id, receiver, phone, detail, is_default) VALUES ('ADDR3', 'KH02', 'Hoàng Việt Anh', '0912345678', '45 Nguyễn Đình Chiểu, Quận 1, TP.HCM', 1);
INSERT INTO materials (id, code, name, type, unit, stock, min_threshold) VALUES ('VT01', '#VT01', 'Áo polo vải cotton', 'Phôi áo', 'Áo', 210.0, 200.0);
INSERT INTO materials (id, code, name, type, unit, stock, min_threshold) VALUES ('VT02', '#VT02', 'Áo thun vải cotton đen', 'Phôi áo', 'Áo', 400.0, 100.0);
INSERT INTO materials (id, code, name, type, unit, stock, min_threshold) VALUES ('VT03', '#VT03', 'Áo thun phôi PE trắng', 'Phôi áo', 'Áo', 320.0, 80.0);
INSERT INTO materials (id, code, name, type, unit, stock, min_threshold) VALUES ('VT04', '#VT04', 'Mực in nhiệt CMYK', 'Mực in', 'Lít', 208.86, 10.0);
INSERT INTO materials (id, code, name, type, unit, stock, min_threshold) VALUES ('VT05', '#VT05', 'Decal ép nhiệt PU', 'Decal', 'Cuộn', 16.0, 8.0);
INSERT INTO materials (id, code, name, type, unit, stock, min_threshold) VALUES ('VT06', '#VT06', 'Túi zip đóng gói DesInk', 'Đóng gói', 'Cái', 800.0, 150.0);
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS01', '#TS01', 'Áo đồng phục polo "FORGET"', 'Áo polo', 'Cotton 100%', 'Xanh nhạt phối xanh navy', 199000.0, 'Hết hàng', 1, 1, 'VT01', 'assets/images/polo-forget.png', 'Form oversize trẻ trung, cổ polo bo dệt chắc chắn, thấm hút mồ hôi tốt phù hợp đồng phục lớp và sự kiện.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS02', '#TS02', 'Áo đồng phục polo "CRIMSON"', 'Áo polo', 'CVC 65/35', 'Trắng phối đỏ đô', 199000.0, 'Còn hàng', 1, 1, 'VT01', 'assets/images/polo-burgundy.png', 'Thiết kế raglan tay đỏ đô nổi bật, logo in sắc nét bền màu sau nhiều lần giặt.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS03', '#TS03', 'Áo đồng phục polo "Together FOREVER"', 'Áo polo', 'Cá sấu poly', 'Navy phối kem', 215000.0, 'Còn hàng', 1, 1, 'VT01', 'assets/images/polo-forever.png', 'Dải ngang ngực phối màu kem hiện đại, thích hợp in typo kỷ niệm nhóm hoặc câu lạc bộ.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS04', '#TS04', 'Áo đồng phục polo "A3 CLASSIC"', 'Áo polo', 'Cotton 100%', 'Kem phối xanh rêu', 199000.0, 'Còn hàng', 1, 1, 'VT01', 'assets/images/polo-green.png', 'Phong cách retro tối giản, chất vải mịn nhẹ không nhăn, giữ form tốt.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS05', '#TS05', 'Áo đồng phục polo "A1 SWEET"', 'Áo polo', 'Cotton 100%', 'Hồng pastel phối trắng', 199000.0, 'Còn hàng', 1, 1, 'VT01', 'assets/images/polo-pink.png', 'Cổ chữ V năng động, tông hồng pastel nổi bật khi chụp ảnh kỷ yếu hoặc team building.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS06', '#TS06', 'Áo thun vải cotton đen (Phôi)', 'Áo thun', 'Cotton 100%', 'Đen', 199000.0, 'Còn hàng', 1, 0, 'VT02', 'assets/images/blank-tee-black.png', 'Phôi áo thun cotton 2 chiều dày dặn 250gsm, tối ưu cho in DTG, in lụa và in chuyển nhiệt.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS07', '#TS07', 'Áo thun thiết kế "HÀ NỘI STREET"', 'Áo thun', 'Cotton 100%', 'Đen', 239000.0, 'Còn hàng', 1, 0, 'VT02', 'assets/images/mockup-hanoi.png', 'Mẫu áo minh họa công nghệ in DTG đa sắc độ nét cao 300 DPI chuẩn màu CMYK.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS08', '#TS08', 'Áo thun sự kiện Cotton PE', 'Áo thun', 'PE', 'Trắng', 129000.0, 'Còn hàng', 1, 0, 'VT03', 'assets/images/hero-banner.png', 'Phôi áo tiết kiệm chi phí cho đơn số lượng lớn, chạy sự kiện hoặc hội trại.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS09', '#TS09', 'Áo polo đồng phục cao cấp', 'Áo polo', 'Cá sấu poly', 'Xanh dương', 360000.0, 'Còn hàng', 1, 0, 'VT01', 'assets/images/polo-forget.png', 'Phiên bản polo cao cấp may đo theo yêu cầu doanh nghiệp, có sẵn bo cổ chống giãn.');
INSERT INTO products (id, sku, name, category, fabric, color, price, status, is_active, featured, material_id, image, description) VALUES ('TS10', '#TS10', 'Áo thun mẫu thử (Chưa phát sinh đơn)', 'Áo thun', 'CVC 65/35', 'Xám tiêu', 155000.0, 'Còn hàng', 1, 0, 'VT03', 'assets/images/blank-tee-black.png', 'Sản phẩm mẫu mới tạo chưa có đơn hàng nào để minh họa cơ chế Hard Delete vs Soft Delete.');
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR1', 'In nhiệt', 1, 19, 35000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR2', 'In nhiệt', 20, 99, 25000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR3', 'In nhiệt', 100, 9999, 18000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR4', 'In lụa', 1, 19, 30000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR5', 'In lụa', 20, 99, 20000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR6', 'In lụa', 100, 9999, 12000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR7', 'In kỹ thuật số (DTG)', 1, 19, 55000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR8', 'In kỹ thuật số (DTG)', 20, 99, 42000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR9', 'In kỹ thuật số (DTG)', 100, 9999, 32000.0, NULL);
INSERT INTO pricing_rules (id, print_type, min_qty, max_qty, unit_print_fee, effective_from) VALUES ('PR10', 'In decal phản quang', 1, 9999, 45000.0, NULL);
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0135', '#DH0135', 1, NULL, 'yyyyyyyyyyyyy', '0123456789', 'TS01', 'Áo đồng phục polo "FORGET"', 'Áo polo', 'Cotton 100%', 'Xanh nhạt phối xanh navy', 'In nhiệt', 'Mặt trước', 20, 199000.0, 25000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 1381500.0, 0, 0, 4605000.0, NULL, NULL, '2026-12-31', NULL, 'TP.HCM', 'bbbbbbbbbbbbbbbbbb', '["assets/images/polo-forget.png"]', 'CHO_THANH_TOAN_COC', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-12-21T14:19:49.886Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (1, 'DH0135', 'S', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (2, 'DH0135', 'M', 20);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (3, 'DH0135', 'L', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (4, 'DH0135', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (5, 'DH0135', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (1, 'DH0135', 'CHO_XAC_NHAN', 'Khởi tạo bởi Lê Minh Tuấn (Nhân viên Sales)', 'SL: 20 · Áo đồng phục polo "FORGET"', '2026-12-21T14:19:49.886Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (2, 'DH0135', 'CHO_THANH_TOAN_COC', 'Sales đã lập báo giá & hóa đơn cọc', 'Tổng ước tính 4.605.000đ. Cọc 30%: 1.381.500đ.', '2026-12-21T14:19:54.602Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0134', '#DH0134', 0, 'KHBREXO3', 'ggggggggggg', '0901111111', 'TS06', 'Áo thun vải cotton đen (Phôi)', 'Áo thun', 'Cotton 100%', 'Đỏ đô', 'In nhiệt', 'Mặt trước', 5, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 388500.0, 1, 1, 1295000.0, NULL, NULL, '2027-01-03', NULL, '123 Đường ABC, Phường DEF, TP.HCM', '[Mặt trước]: aaaaaaaaaaaaa', '["assets/images/blank-tee-black.png"]', 'DANG_QC', 100, 'FAIL', '', '', 1, 0, 'NV01', 'Trần Thị B', '2026-12-20T16:03:18.049Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (6, 'DH0134', 'S', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (7, 'DH0134', 'M', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (8, 'DH0134', 'L', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (9, 'DH0134', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (10, 'DH0134', '2XL', 0);
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (1, 'DH0134', 1, 'Phiên bản 1', 'Trần Thị B', 'Bản thiết kế hoàn chỉnh 4 góc.', 'DH0134-v1.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/mockup-hanoi.png", "right": "assets/images/mockup-hanoi.png", "left": "assets/images/mockup-hanoi.png"}', 'aaaaaaaaaaaaaaaaa', NULL, 0, '2026-12-20T16:04:29.984Z');
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (2, 'DH0134', 2, 'Phiên bản 2', 'Trần Thị B', 'Bản thiết kế hoàn chỉnh 4 góc.', 'DH0134-v2.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/mockup-hanoi.png", "right": "assets/images/mockup-hanoi.png", "left": "assets/images/mockup-hanoi.png"}', '', NULL, 1, '2026-12-20T16:05:04.836Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (3, 'DH0134', 'CHO_XAC_NHAN', 'Đã gửi yêu cầu thiết kế mới', 'SL: 5 áo (S(1), M(2), L(2)) · In nhiệt · Mặt trước.', '2026-12-20T16:03:18.049Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (4, 'DH0134', 'CHO_THANH_TOAN_COC', 'Sales đã lập báo giá & hóa đơn cọc', 'Tổng ước tính 1.295.000đ. Cọc 30%: 388.500đ.', '2026-12-20T16:03:38.674Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (5, 'DH0134', 'CHO_THIET_KE', 'Đã thanh toán cọc (388.500đ)', 'Xác nhận webhook thanh toán thành công qua Chuyển khoản ngân hàng. Tự động phân công cho Trần Thị B.', '2026-12-20T16:03:59.759Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (6, 'DH0134', 'CHO_DUYET_MAU', 'Designer đã gửi Phiên bản 1', 'File in gốc: DH0134-v1.ai. Chờ khách hàng kiểm duyệt.', '2026-12-20T16:04:29.984Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (7, 'DH0134', 'YEU_CAU_CHINH_SUA', 'Khách yêu cầu chỉnh sửa Phiên bản 1', 'aaaaaaaaaaaaaaaaa', '2026-12-20T16:04:56.035Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (8, 'DH0134', 'CHO_DUYET_MAU', 'Designer đã gửi Phiên bản 2', 'File in gốc: DH0134-v2.ai. Chờ khách hàng kiểm duyệt.', '2026-12-20T16:05:04.836Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (9, 'DH0134', 'DA_DUYET_MAU', 'Khách hàng đã duyệt mẫu (Phiên bản 2)', 'Đã khóa file chuẩn in Is_Final = TRUE (DH0134-v2.ai). Chờ khách xác nhận đặt hàng sản xuất.', '2026-12-20T16:05:08.399Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (10, 'DH0134', 'CHO_SAN_XUAT', 'Đặt hàng & thanh toán hoàn tất', 'SL: 5 (S(1), M(2), L(2)). Đã thanh toán 906.500đ.', '2026-12-20T16:05:18.774Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (11, 'DH0134', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Phạm Hoàng Nam đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T16:05:33.461Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (12, 'DH0134', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Chuẩn bị phôi & File in (25%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Chuẩn bị phôi & File in.', '2026-12-20T16:05:34.854Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (13, 'DH0134', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Đang in ấn (50%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Đang in ấn.', '2026-12-20T16:05:35.257Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (14, 'DH0134', 'LOI_SAN_XUAT_IN_LAI', 'Báo lỗi QC (1 áo - Sai vị trí in)', 'Cần in lại sản phẩm lỗi. Đã tạo lệnh xuất phôi bù để in lại.', '2026-12-20T16:05:50.619Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (15, 'DH0134', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Phạm Hoàng Nam đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T16:05:52.764Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (16, 'DH0134', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Sấy & Ép nhiệt (75%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Sấy & Ép nhiệt.', '2026-12-20T16:05:54.326Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (17, 'DH0134', 'DANG_QC', 'Hoàn tất in ấn (100%) — Chuyển sang QC', 'Phạm Hoàng Nam hoàn thành tất cả công đoạn in, chuyển sang kiểm tra chất lượng (QC).', '2026-12-20T16:05:54.921Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (18, 'DH0134', 'LOI_SAN_XUAT_IN_LAI', 'Báo lỗi QC (39 áo - Bong tróc mực)', 'Cần in lại sản phẩm lỗi. Đã tạo lệnh xuất phôi bù để in lại.', '2026-12-20T16:07:03.023Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (19, 'DH0134', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Quách Học Kỳ đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T16:07:08.733Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (20, 'DH0134', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Sấy & Ép nhiệt (75%)', 'Quách Học Kỳ xác nhận hoàn tất công đoạn Sấy & Ép nhiệt.', '2026-12-20T16:07:09.328Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (21, 'DH0134', 'DANG_QC', 'Hoàn tất in ấn (100%) — Chuyển sang QC', 'Quách Học Kỳ hoàn thành tất cả công đoạn in, chuyển sang kiểm tra chất lượng (QC).', '2026-12-20T16:07:09.894Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (22, 'DH0134', 'LOI_SAN_XUAT_IN_LAI', 'Báo lỗi QC (5 áo - Bong tróc mực)', 'Cần in lại sản phẩm lỗi. Đã tạo lệnh xuất phôi bù để in lại.', '2026-12-20T16:15:29.295Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (23, 'DH0134', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Phạm Hoàng Nam đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T16:15:43.201Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (24, 'DH0134', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Sấy & Ép nhiệt (75%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Sấy & Ép nhiệt.', '2026-12-20T16:15:44.691Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (25, 'DH0134', 'DANG_QC', 'Hoàn tất in ấn (100%) — Chuyển sang QC', 'Phạm Hoàng Nam hoàn thành tất cả công đoạn in, chuyển sang kiểm tra chất lượng (QC).', '2026-12-20T16:15:47.204Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0133', '#DH0133', 0, 'KHSQIYJW', 'Kiểm Thử Flow', '0987612345', 'TS06', 'Áo thun vải cotton đen (Phôi)', 'Áo thun', 'Cotton 100%', 'Đen', 'In nhiệt', 'Mặt trước', 5, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 0.0, 0, 0, 0.0, NULL, NULL, '2027-01-03', NULL, '123 Đường ABC, Phường DEF, TP.HCM', '[Mặt trước]: Logo nhỏ trước ngực màu trắng', '["assets/images/blank-tee-black.png"]', 'CHO_XAC_NHAN', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-12-20T15:59:02.702Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (11, 'DH0133', 'S', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (12, 'DH0133', 'M', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (13, 'DH0133', 'L', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (14, 'DH0133', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (15, 'DH0133', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (26, 'DH0133', 'CHO_XAC_NHAN', 'Đã gửi yêu cầu thiết kế mới', 'SL: 5 áo (S(1), M(2), L(2)) · In nhiệt · Mặt trước.', '2026-12-20T15:59:02.702Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0132', '#DH0132', 0, 'KH9TD637', 'ggggggggggg', '0900000000', 'TS01', 'Áo đồng phục polo "FORGET"', 'Áo polo', 'Cotton 100%', 'Trắng', 'In nhiệt', 'Mặt trước', 5, 199000.0, 35000.0, 100000.0, 0.0, 'Nhận tại cửa hàng', 'Ví điện tử', 30.0, 388500.0, 1, 1, 1270000.0, NULL, NULL, '2027-01-03', NULL, '123 Đường ABC, Phường DEF, TP.HCM', '', '["assets/images/polo-forget.png"]', 'HOAN_TAT', 100, 'PASS', 'GHN4693756', 'GHN', 1, 0, 'NV01', 'Trần Thị B', '2026-12-20T15:40:15.306Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (16, 'DH0132', 'S', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (17, 'DH0132', 'M', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (18, 'DH0132', 'L', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (19, 'DH0132', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (20, 'DH0132', '2XL', 0);
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (3, 'DH0132', 1, 'Phiên bản 1', 'Trần Thị B', 'Bản thiết kế hoàn chỉnh 4 góc.', 'DH0132-v1.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/mockup-hanoi.png", "right": "assets/images/mockup-hanoi.png", "left": "assets/images/mockup-hanoi.png"}', 'ffffffffffffffffffff', NULL, 0, '2026-12-20T15:41:30.824Z');
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (4, 'DH0132', 2, 'Phiên bản 2', 'Trần Thị B', 'Bản thiết kế hoàn chỉnh 4 góc.', 'DH0132-v2.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/mockup-hanoi.png", "right": "assets/images/mockup-hanoi.png", "left": "assets/images/mockup-hanoi.png"}', '', NULL, 1, '2026-12-20T15:42:30.883Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (27, 'DH0132', 'CHO_XAC_NHAN', 'Đã gửi yêu cầu thiết kế mới', 'SL: 5 áo (S(1), M(2), L(2)) · In nhiệt · Mặt trước.', '2026-12-20T15:40:15.306Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (28, 'DH0132', 'CHO_THANH_TOAN_COC', 'Sales đã lập báo giá & hóa đơn cọc', 'Tổng ước tính 1.295.000đ. Cọc 30%: 388.500đ.', '2026-12-20T15:40:50.357Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (29, 'DH0132', 'CHO_THIET_KE', 'Đã thanh toán cọc (388.500đ)', 'Xác nhận webhook thanh toán thành công qua Chuyển khoản ngân hàng. Tự động phân công cho Trần Thị B.', '2026-12-20T15:41:10.608Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (30, 'DH0132', 'CHO_DUYET_MAU', 'Designer đã gửi Phiên bản 1', 'File in gốc: DH0132-v1.ai. Chờ khách hàng kiểm duyệt.', '2026-12-20T15:41:30.824Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (31, 'DH0132', 'YEU_CAU_CHINH_SUA', 'Khách yêu cầu chỉnh sửa Phiên bản 1', 'ffffffffffffffffffff', '2026-12-20T15:42:12.832Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (32, 'DH0132', 'CHO_DUYET_MAU', 'Designer đã gửi Phiên bản 2', 'File in gốc: DH0132-v2.ai. Chờ khách hàng kiểm duyệt.', '2026-12-20T15:42:30.883Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (33, 'DH0132', 'DA_DUYET_MAU', 'Khách hàng đã duyệt mẫu (Phiên bản 2)', 'Đã khóa file chuẩn in Is_Final = TRUE (DH0132-v2.ai). Chờ khách xác nhận đặt hàng sản xuất.', '2026-12-20T15:45:40.833Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (34, 'DH0132', 'CHO_SAN_XUAT', 'Đặt hàng & thanh toán hoàn tất', 'SL: 5 (S(1), M(2), L(2)). Đã thanh toán 881.500đ.', '2026-12-20T15:45:49.982Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (35, 'DH0132', 'CHO_SAN_XUAT', 'Đã đủ vật tư sản xuất', 'Sau khi nhập Áo polo vải cotton, đơn đã sẵn sàng bấm Bắt đầu sản xuất.', '2026-12-20T15:46:29.642Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (36, 'DH0132', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Phạm Hoàng Nam đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T15:47:30.342Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (37, 'DH0132', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Chuẩn bị phôi & File in (25%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Chuẩn bị phôi & File in.', '2026-12-20T15:47:30.653Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (38, 'DH0132', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Đang in ấn (50%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Đang in ấn.', '2026-12-20T15:47:30.859Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (39, 'DH0132', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Sấy & Ép nhiệt (75%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Sấy & Ép nhiệt.', '2026-12-20T15:47:31.324Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (40, 'DH0132', 'DANG_QC', 'Hoàn tất in ấn (100%) — Chuyển sang QC', 'Phạm Hoàng Nam hoàn thành tất cả công đoạn in, chuyển sang kiểm tra chất lượng (QC).', '2026-12-20T15:47:35.358Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (41, 'DH0132', 'DANG_GIAO_HANG', 'QC Đạt — Đã tạo vận đơn GHN4693756', 'Bàn giao đơn vị vận chuyển GHN.', '2026-12-20T15:47:43.367Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (42, 'DH0132', 'HOAN_TAT', 'Giao hàng thành công — Hoàn tất đơn', 'Khách hàng đã nhận hàng, đơn hàng hoàn tất.', '2026-12-20T16:05:32.384Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0131', '#DH0131', 0, 'KH9TD637', 'ggggggggggg', '0900000000', 'TS01', 'Áo đồng phục polo "FORGET"', 'Áo polo', 'Cotton 100%', 'Trắng', 'In nhiệt', 'Mặt trước', 5, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 0.0, 0, 0, 0.0, NULL, NULL, '2027-01-03', NULL, '123 Đường ABC, Phường DEF, TP.HCM', '', '["assets/images/polo-forget.png"]', 'DA_HUY', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-12-20T15:38:34.141Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (21, 'DH0131', 'S', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (22, 'DH0131', 'M', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (23, 'DH0131', 'L', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (24, 'DH0131', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (25, 'DH0131', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (43, 'DH0131', 'CHO_XAC_NHAN', 'Đã gửi yêu cầu thiết kế mới', 'SL: 5 áo (S(1), M(2), L(2)) · In nhiệt · Mặt trước.', '2026-12-20T15:38:34.141Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (44, 'DH0131', 'CHO_DUYET_HUY', 'Khách hàng gửi yêu cầu hủy đơn', 'Lý do: aaaaaaaaaaa', '2026-12-20T15:38:43.211Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (45, 'DH0131', 'DA_HUY', 'Admin đã duyệt hủy đơn & hoàn tiền', 'Hoàn trả 100% tương đương 0đ.', '2026-12-20T16:06:44.113Z');
INSERT INTO cancel_requests (id, order_id, reason, requested_by, requested_at, refund_percent, refund_amount, sales_proposed, sales_note, admin_status) VALUES (1, 'DH0131', 'aaaaaaaaaaa', 'ggggggggggg', '2026-12-20T15:38:43.211Z', 100.0, 0.0, 0, NULL, 'APPROVED');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0130', '#DH0130', 0, 'KHRVW9QK', 'Lê Netlify KH', '0933111222', 'TS06', 'Áo thun vải cotton đen (Phôi)', 'Áo thun', 'Cotton 100%', 'Đen', 'In nhiệt', 'Mặt trước', 5, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 388500.0, 0, 0, 1295000.0, NULL, NULL, '2027-01-03', NULL, '123 Đường ABC, Phường DEF, TP.HCM', 'Áo polo trắng phối cổ xanh, in logo Netlify trước ngực, size S-XL', '["assets/images/blank-tee-black.png"]', 'CHO_THANH_TOAN_COC', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-12-20T14:35:21.667Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (26, 'DH0130', 'S', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (27, 'DH0130', 'M', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (28, 'DH0130', 'L', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (29, 'DH0130', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (30, 'DH0130', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (46, 'DH0130', 'CHO_XAC_NHAN', 'Đã gửi yêu cầu thiết kế mới', 'SL: 5 áo (S(1), M(2), L(2)) · In nhiệt · Mặt trước.', '2026-12-20T14:35:21.667Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (47, 'DH0130', 'CHO_THANH_TOAN_COC', 'Sales đã lập báo giá & hóa đơn cọc', 'Tổng ước tính 1.295.000đ. Cọc 30%: 388.500đ.', '2026-12-20T14:35:51.328Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0123', '#DH0123', 1, 'KH01', 'Nguyễn Văn A', '0900100001', 'TS06', 'Áo thun vải cotton', 'Áo thun', 'Cotton 100%', 'Đen', 'In nhiệt', 'Mặt trước', 5, 199000.0, 0.0, 0.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 300000.0, 1, 1, 1020000.0, NULL, NULL, '2026-10-05', NULL, '123 Đường ABC, Phường DEF, TP.HCM', 'In sắc nét logo Hà Nội mặt trước.', '["assets/images/mockup-hanoi.png"]', 'HOAN_TAT', 100, 'PASS', 'GHN6392349', 'GHN', 1, 0, 'NV01', 'Trần Thị B', '2026-09-20T09:00:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (31, 'DH0123', 'S', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (32, 'DH0123', 'M', 3);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (33, 'DH0123', 'L', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (34, 'DH0123', 'XL', 0);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (35, 'DH0123', '2XL', 0);
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (5, 'DH0123', 1, 'Phiên bản 1', 'Trần Thị B', 'Bản vẽ nháp mặt trước kích thước A3.', 'DH0123-v1.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/blank-tee-black.png", "right": "assets/images/blank-tee-black.png", "left": "assets/images/blank-tee-black.png"}', 'Tăng kích thước chữ HANOI lên 10%.', NULL, 0, '2026-09-23T10:00:00Z');
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (6, 'DH0123', 2, 'Phiên bản 2', 'Trần Thị B', 'Đã chỉnh theo phản hồi, chuẩn CMYK 300 DPI.', 'DH0123-final-v2.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/blank-tee-black.png", "right": "assets/images/blank-tee-black.png", "left": "assets/images/blank-tee-black.png"}', '', NULL, 1, '2026-09-24T12:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (48, 'DH0123', 'CHO_XAC_NHAN', 'Yêu cầu thiết kế đã được xác nhận', 'Sales đã tiếp nhận và báo giá cọc 30%.', '2026-09-20T09:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (49, 'DH0123', 'CHO_THANH_TOAN_COC', 'Đã thanh toán tiền cọc', 'Nhận 300.000đ qua chuyển khoản QR.', '2026-09-20T12:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (50, 'DH0123', 'DA_DUYET_MAU', 'Đã duyệt mẫu thiết kế (v2)', 'Khách hàng xác nhận khóa file in Is_Final.', '2026-09-24T12:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (51, 'DH0123', 'CHO_SAN_XUAT', 'Đặt hàng & Thanh toán đủ', 'Cảm ơn bạn đã đặt hàng tại DesInk!', '2026-09-26T12:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (52, 'DH0123', 'DANG_SAN_XUAT', 'Đang sản xuất in ấn (70%)', 'Đã xuất 5 áo phôi & 0.08L mực in.', '2026-09-27T08:30:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (53, 'DH0123', 'DANG_QC', 'Hoàn tất in ấn — Chuyển sang QC', 'Tiến độ đạt 100%, chờ kiểm tra chất lượng (QC).', '2026-12-20T14:55:06.660Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (54, 'DH0123', 'DANG_GIAO_HANG', 'QC Đạt — Đã tạo vận đơn GHN6392349', 'Bàn giao đơn vị vận chuyển GHN.', '2026-12-20T15:01:22.904Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (55, 'DH0123', 'HOAN_TAT', 'Giao hàng thành công — Hoàn tất đơn', 'Hệ thống đã mở khóa đánh giá sản phẩm và dịch vụ cho khách hàng.', '2026-12-20T15:01:24.866Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0124', '#DH0124', 1, 'KH01', 'Nguyễn Văn A', '0900100001', 'TS01', 'Áo đồng phục polo "FORGET"', 'Áo polo', 'Cotton 100%', 'Xanh nhạt phối navy', 'In lụa', 'Cả hai mặt', 20, 199000.0, 20000.0, 150000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 1366500.0, 1, 0, 4555000.0, NULL, NULL, '2026-10-12', NULL, '123 Đường ABC, Phường DEF, TP.HCM', 'Đồng phục lớp 11A2, font chữ sắc nét.', '["assets/images/polo-forget.png"]', 'CHO_DUYET_MAU', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-09-24T09:00:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (36, 'DH0124', 'S', 4);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (37, 'DH0124', 'M', 8);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (38, 'DH0124', 'L', 5);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (39, 'DH0124', 'XL', 3);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (40, 'DH0124', '2XL', 0);
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (7, 'DH0124', 1, 'Phiên bản 1', 'Trần Thị B', 'Bản vẽ bố cục chữ FORGET ở ngực.', 'DH0124-v1.ai', '{"front": "assets/images/polo-forget.png", "back": "assets/images/polo-green.png", "right": "assets/images/polo-forget.png", "left": "assets/images/polo-forget.png"}', 'Đổi màu viền cổ đậm hơn một chút.', NULL, 0, '2026-09-25T10:15:00Z');
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (8, 'DH0124', 2, 'Phiên bản 2', 'Trần Thị B', 'Đã chỉnh viền cổ navy đậm hơn theo yêu cầu.', 'DH0124-v2.ai', '{"front": "assets/images/polo-forget.png", "back": "assets/images/polo-burgundy.png", "right": "assets/images/polo-forget.png", "left": "assets/images/polo-forget.png"}', '', NULL, 0, '2026-09-26T16:40:00Z');
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (9, 'DH0124', 3, 'Phiên bản 3', 'Trần Thị B', 'Bản thiết kế hoàn chỉnh 4 góc.', 'DH0124-v3.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/mockup-hanoi.png", "right": "assets/images/mockup-hanoi.png", "left": "assets/images/mockup-hanoi.png"}', '', NULL, 0, '2026-12-20T14:51:02.703Z');
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (10, 'DH0124', 4, 'Phiên bản 4', 'Trần Thị B', 'Bản thiết kế hoàn chỉnh 4 góc.', 'DH0124-v4.ai', '{"front": "assets/images/mockup-hanoi.png", "back": "assets/images/mockup-hanoi.png", "right": "assets/images/mockup-hanoi.png", "left": "assets/images/mockup-hanoi.png"}', '', NULL, 0, '2026-12-20T14:52:24.903Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (56, 'DH0124', 'CHO_XAC_NHAN', 'Khách gửi yêu cầu thiết kế', 'SL: 20 áo polo.', '2026-09-24T09:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (57, 'DH0124', 'CHO_THANH_TOAN_COC', 'Đã lập báo giá & đặt cọc', 'Đã thanh toán cọc 1.366.500đ.', '2026-09-24T14:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (58, 'DH0124', 'CHO_DUYET_MAU', 'Designer đã gửi mẫu v2', 'Chờ khách hàng xem và xác nhận duyệt.', '2026-09-26T16:40:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (59, 'DH0124', 'CHO_DUYET_MAU', 'Designer đã gửi Phiên bản 3', 'File in gốc: DH0124-v3.ai. Chờ khách hàng kiểm duyệt.', '2026-12-20T14:51:02.703Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (60, 'DH0124', 'CHO_DUYET_MAU', 'Designer đã gửi Phiên bản 4', 'File in gốc: DH0124-v4.ai. Chờ khách hàng kiểm duyệt.', '2026-12-20T14:52:24.903Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0125', '#DH0125', 1, 'KH01', 'Nguyễn Văn A', '0900100001', 'TS02', 'Áo đồng phục polo "CRIMSON"', 'Áo polo', 'CVC 65/35', 'Trắng phối đỏ đô', 'In nhiệt', 'Mặt trước', 15, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 1090500.0, 1, 0, 3635000.0, NULL, NULL, '2026-10-18', NULL, '123 Đường ABC, Phường DEF, TP.HCM', 'Cần báo giá gấp cho team marketing.', '["assets/images/polo-burgundy.png"]', 'CHO_THIET_KE', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-09-27T07:45:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (41, 'DH0125', 'S', 3);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (42, 'DH0125', 'M', 6);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (43, 'DH0125', 'L', 4);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (44, 'DH0125', 'XL', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (45, 'DH0125', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (61, 'DH0125', 'CHO_XAC_NHAN', 'Yêu cầu thiết kế mới gửi lên', 'Chờ Sales lập báo giá và hóa đơn cọc.', '2026-09-27T07:45:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (62, 'DH0125', 'CHO_THANH_TOAN_COC', 'Sales đã lập báo giá & hóa đơn cọc', 'Tổng ước tính 3.635.000đ. Cọc 30%: 1.090.500đ.', '2026-12-20T14:40:22.497Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (63, 'DH0125', 'CHO_THIET_KE', 'Đã thanh toán cọc (1.090.500đ)', 'Xác nhận webhook thanh toán thành công qua Chuyển khoản ngân hàng. Tự động phân công cho Trần Thị B.', '2026-12-20T14:48:06.275Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0126', '#DH0126', 1, 'KH01', 'Nguyễn Văn A', '0900100001', 'TS03', 'Áo đồng phục polo "Together FOREVER"', 'Áo polo', 'Cá sấu poly', 'Navy phối kem', 'In lụa', 'Mặt trước', 30, 215000.0, 20000.0, 200000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Ví điện tử', 30.0, 2182500.0, 0, 0, 7275000.0, NULL, NULL, '2026-10-20', NULL, '123 Đường ABC, Phường DEF, TP.HCM', 'Áo kỷ niệm 5 năm ra trường.', '["assets/images/polo-forever.png"]', 'CHO_THANH_TOAN_COC', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-09-26T09:00:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (46, 'DH0126', 'S', 5);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (47, 'DH0126', 'M', 10);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (48, 'DH0126', 'L', 10);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (49, 'DH0126', 'XL', 5);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (50, 'DH0126', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (64, 'DH0126', 'CHO_XAC_NHAN', 'Khách gửi yêu cầu thiết kế', '', '2026-09-26T09:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (65, 'DH0126', 'CHO_THANH_TOAN_COC', 'Sales đã gửi báo giá & hóa đơn cọc 30%', 'Chờ khách thanh toán cọc 2.182.500đ để bắt đầu vẽ mẫu.', '2026-09-26T15:30:00Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0127', '#DH0127', 1, 'KH01', 'Nguyễn Văn A', '0900100001', 'TS05', 'Áo đồng phục polo "A1 SWEET"', 'Áo polo', 'Cotton 100%', 'Hồng pastel phối trắng', 'In nhiệt', 'Mặt trước', 10, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 739500.0, 1, 1, 2465000.0, NULL, NULL, '2026-09-22', NULL, '123 Đường ABC, Phường DEF, TP.HCM', 'Đã nhận đủ hàng và hài lòng.', '["assets/images/polo-pink.png"]', 'DANG_SAN_XUAT', 25, 'FAIL', 'GHN8829103', 'GHN', 1, 0, 'NV01', 'Trần Thị B', '2026-09-10T08:00:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (51, 'DH0127', 'S', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (52, 'DH0127', 'M', 4);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (53, 'DH0127', 'L', 3);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (54, 'DH0127', 'XL', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (55, 'DH0127', '2XL', 0);
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (11, 'DH0127', 1, 'Phiên bản 1', 'Trần Thị B', 'Thiết kế hoàn chỉnh A1 Sweet.', 'DH0127-final.ai', '{"front": "assets/images/polo-pink.png", "back": "assets/images/polo-pink.png", "right": "assets/images/polo-pink.png", "left": "assets/images/polo-pink.png"}', '', NULL, 1, '2026-09-12T10:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (66, 'DH0127', 'CHO_XAC_NHAN', 'Tiếp nhận yêu cầu thiết kế', '', '2026-09-10T08:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (67, 'DH0127', 'DA_DUYET_MAU', 'Đã duyệt mẫu v1', '', '2026-09-13T11:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (68, 'DH0127', 'DANG_SAN_XUAT', 'Hoàn tất sản xuất & QC đạt', '', '2026-09-18T17:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (69, 'DH0127', 'DANG_GIAO_HANG', 'Đã tạo vận đơn GHN8829103', '', '2026-09-19T09:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (70, 'DH0127', 'HOAN_TAT', 'Giao hàng thành công', 'Đơn hàng hoàn tất.', '2026-09-21T15:30:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (71, 'DH0127', 'CHO_SAN_XUAT', 'Đặt hàng & thanh toán hoàn tất', 'SL: 10 (S(2), M(4), L(3), XL(1)). Đã thanh toán 1.725.500đ.', '2026-12-20T14:49:49.120Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (72, 'DH0127', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Phạm Hoàng Nam đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T14:53:34.397Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (73, 'DH0127', 'DANG_QC', 'Hoàn tất in ấn — Chuyển sang QC', 'Tiến độ đạt 100%, chờ kiểm tra chất lượng (QC).', '2026-12-20T15:02:47.799Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (74, 'DH0127', 'LOI_SAN_XUAT_IN_LAI', 'Báo lỗi QC (1 áo - Sai vị trí in)', 'Cần in lại sản phẩm lỗi. Đã tạo lệnh xuất phôi bù để in lại.', '2026-12-20T15:02:58.406Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (75, 'DH0127', 'LOI_SAN_XUAT_IN_LAI', 'Cập nhật tiến độ sản xuất (100%)', 'Nhân viên Phạm Hoàng Nam cập nhật tiến độ.', '2026-12-20T15:03:23.710Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (76, 'DH0127', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Quách Học Kỳ đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T15:50:47.001Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (77, 'DH0127', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Chuẩn bị phôi & File in (25%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Chuẩn bị phôi & File in.', '2026-12-20T16:15:31.571Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0128', '#DH0128', 1, 'KH02', 'Hoàng Việt Anh', '0912345678', 'TS04', 'Áo đồng phục polo "A3 CLASSIC"', 'Áo polo', 'Cotton 100%', 'Kem phối xanh rêu', 'In lụa', 'Cả hai mặt', 600, 165000.0, 12000.0, 0.0, 0.0, 'Nhận tại cửa hàng', 'Chuyển khoản ngân hàng', 30.0, 31860000.0, 1, 1, 106000000.0, NULL, NULL, '2026-10-30', NULL, '45 Nguyễn Đình Chiểu, Quận 1, TP.HCM', 'Đơn hàng số lượng lớn cho trường học (cần nhập thêm phôi polo).', '["assets/images/polo-green.png"]', 'DANG_SAN_XUAT', 25, 'PENDING', '', '', 1, 0, 'NV01', 'Trần Thị B', '2026-09-20T09:00:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (56, 'DH0128', 'S', 100);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (57, 'DH0128', 'M', 200);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (58, 'DH0128', 'L', 180);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (59, 'DH0128', 'XL', 80);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (60, 'DH0128', '2XL', 40);
INSERT INTO design_versions (id, order_id, version_num, label, author, note, vector_file, angles_json, customer_feedback, feedback_image, is_final, created_at) VALUES (12, 'DH0128', 1, 'Phiên bản 1', 'Trần Thị B', 'Bản vẽ chuẩn logo A3.', 'DH0128-final.ai', '{"front": "assets/images/polo-green.png", "back": "assets/images/polo-green.png", "right": "assets/images/polo-green.png", "left": "assets/images/polo-green.png"}', '', NULL, 1, '2026-09-22T14:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (78, 'DH0128', 'CHO_XAC_NHAN', 'Tiếp nhận đơn hàng lớn', '', '2026-09-20T09:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (79, 'DH0128', 'DA_DUYET_MAU', 'Đã duyệt mẫu v1', '', '2026-09-23T10:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (80, 'DH0128', 'CHO_SAN_XUAT', 'Tạm giữ chờ nhập kho vật tư', 'Thiếu 480 áo phôi #VT01. Đã tạo yêu cầu nhập vật tư tự động.', '2026-09-27T08:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (81, 'DH0128', 'CHO_SAN_XUAT', 'Đã đủ vật tư sản xuất', 'Sau khi nhập Áo polo vải cotton, đơn đã sẵn sàng bấm Bắt đầu sản xuất.', '2026-12-20T14:53:14.712Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (82, 'DH0128', 'DANG_SAN_XUAT', 'Bắt đầu sản xuất & xuất kho vật tư', 'Phạm Hoàng Nam đã tiếp nhận file chuẩn in và bắt đầu sản xuất.', '2026-12-20T14:56:05.113Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (83, 'DH0128', 'DANG_SAN_XUAT', 'Hoàn thành công đoạn: Chuẩn bị phôi & File in (25%)', 'Phạm Hoàng Nam xác nhận hoàn tất công đoạn Chuẩn bị phôi & File in.', '2026-12-20T15:13:53.033Z');
INSERT INTO orders (id, code, is_demo_data, customer_id, customer_name, customer_phone, product_id, product_name, product_category, fabric, color, print_type, print_position, total_qty, unit_price, print_fee_per_unit, design_fee, shipping_fee, shipping_method, payment_method, deposit_percent, deposit_amount, deposit_paid, remaining_paid, total_amount, quote_code, quoted_at, due_date, delivered_at, address, note, reference_images_json, status, progress, qc_status, tracking_code, carrier, material_reserved, thieu_vat_tu, assigned_designer_id, assigned_designer_name, created_at) VALUES ('DH0129', '#DH0129', 1, 'KH02', 'Hoàng Việt Anh', '0912345678', 'TS06', 'Áo thun vải cotton đen', 'Áo thun', 'Cotton 100%', 'Đen', 'In nhiệt', 'Mặt trước', 8, 199000.0, 35000.0, 100000.0, 25000.0, 'Giao hàng tiêu chuẩn', 'Chuyển khoản ngân hàng', 30.0, 599100.0, 1, 0, 1997000.0, NULL, NULL, '2026-10-10', NULL, '45 Nguyễn Đình Chiểu, Quận 1, TP.HCM', 'Đổi kế hoạch sự kiện nên xin hủy đơn.', '["assets/images/blank-tee-black.png"]', 'CHO_DUYET_HUY', 0, 'PENDING', '', '', 0, 0, 'NV01', 'Trần Thị B', '2026-09-23T11:00:00Z');
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (61, 'DH0129', 'S', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (62, 'DH0129', 'M', 3);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (63, 'DH0129', 'L', 2);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (64, 'DH0129', 'XL', 1);
INSERT INTO order_sizes (id, order_id, size_label, quantity) VALUES (65, 'DH0129', '2XL', 0);
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (84, 'DH0129', 'CHO_XAC_NHAN', 'Khách gửi yêu cầu', '', '2026-09-23T11:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (85, 'DH0129', 'CHO_THIET_KE', 'Đã thanh toán cọc 599.100đ', '', '2026-09-24T09:00:00Z');
INSERT INTO order_history (id, order_id, status, label, note, event_time) VALUES (86, 'DH0129', 'CHO_DUYET_HUY', 'Khách yêu cầu hủy đơn', 'Lý do: Thay đổi lịch sự kiện công ty.', '2026-09-27T10:20:00Z');
INSERT INTO cancel_requests (id, order_id, reason, requested_by, requested_at, refund_percent, refund_amount, sales_proposed, sales_note, admin_status) VALUES (2, 'DH0129', 'Thay đổi lịch sự kiện công ty, chưa thể tổ chức trong tháng 10.', 'Hoàng Việt Anh', '2026-09-27T10:20:00Z', 80.0, 479280.0, 0, NULL, 'PENDING');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAYVGBE9N', 'HD-F-0134', 'DH0134', '#DH0134', 906500.0, 'Thanh toán còn lại', 'Chuyển khoản ngân hàng', 'PAID', 0, '2026-12-20T16:05:18.774Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAYP8MC6F', 'HD-C-0134', 'DH0134', '#DH0134', 388500.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 0, '2026-12-20T16:03:59.759Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAYUEUE7H', 'HD-F-0132', 'DH0132', '#DH0132', 881500.0, 'Thanh toán còn lại', 'Ví điện tử', 'PAID', 0, '2026-12-20T15:45:49.982Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAYTDUN94', 'HD-C-0132', 'DH0132', '#DH0132', 388500.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 0, '2026-12-20T15:41:10.608Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY5RDHPY', 'HD-F-0127', 'DH0127', '#DH0127', 1725500.0, 'Thanh toán còn lại', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-12-20T14:49:49.120Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY8ILXS3', 'HD-C-0125', 'DH0125', '#DH0125', 1090500.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-12-20T14:48:06.275Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY01', 'HD-C-0123', 'DH0123', '#DH0123', 300000.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-20T12:00:00Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY02', 'HD-F-0123', 'DH0123', '#DH0123', 720000.0, 'Thanh toán còn lại', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-26T12:00:00Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY03', 'HD-C-0124', 'DH0124', '#DH0124', 1366500.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-24T14:00:00Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY04', 'HD-C-0127', 'DH0127', '#DH0127', 739500.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-11T10:00:00Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY05', 'HD-F-0127', 'DH0127', '#DH0127', 1525500.0, 'Thanh toán còn lại', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-14T10:00:00Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY06', 'HD-C-0128', 'DH0128', '#DH0128', 31860000.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-21T09:00:00Z');
INSERT INTO payments (id, invoice_code, order_id, order_code, amount, type, method, status, is_demo_data, created_at) VALUES ('PAY07', 'HD-C-0129', 'DH0129', '#DH0129', 599100.0, 'Cọc thiết kế', 'Chuyển khoản ngân hàng', 'PAID', 1, '2026-09-24T09:00:00Z');
INSERT INTO incidents (id, order_id, order_code, reporter, error_type, defect_qty, description, status, resolution, is_demo_data, created_at) VALUES ('INC8VZHAS', 'DH0134', '#DH0134', 'Phạm Hoàng Nam', 'Bong tróc mực', 5, 'Cần in lại sản phẩm lỗi.', 'PENDING', '', 0, '2026-12-20T16:15:29.295Z');
INSERT INTO incidents (id, order_id, order_code, reporter, error_type, defect_qty, description, status, resolution, is_demo_data, created_at) VALUES ('INC10HMY3', 'DH0134', '#DH0134', 'Quách Học Kỳ', 'Bong tróc mực', 39, 'Cần in lại sản phẩm lỗi.', 'RESOLVED', 'Đã duyệt xuất bù phôi và kiểm tra máy in.', 0, '2026-12-20T16:07:03.023Z');
INSERT INTO incidents (id, order_id, order_code, reporter, error_type, defect_qty, description, status, resolution, is_demo_data, created_at) VALUES ('INCRLVO9Y', 'DH0134', '#DH0134', 'Phạm Hoàng Nam', 'Sai vị trí in', 1, 'Cần in lại sản phẩm lỗi.', 'RESOLVED', 'Đã duyệt xuất bù phôi và kiểm tra máy in.', 0, '2026-12-20T16:05:50.619Z');
INSERT INTO incidents (id, order_id, order_code, reporter, error_type, defect_qty, description, status, resolution, is_demo_data, created_at) VALUES ('INC0P1KIQ', 'DH0127', '#DH0127', 'Phạm Hoàng Nam', 'Sai vị trí in', 1, 'Cần in lại sản phẩm lỗi.', 'RESOLVED', 'Đã duyệt xuất bù phôi và kiểm tra máy in.', 1, '2026-12-20T15:02:58.406Z');
INSERT INTO incidents (id, order_id, order_code, reporter, error_type, defect_qty, description, status, resolution, is_demo_data, created_at) VALUES ('INC01', 'DH0127', '#DH0127', 'Phạm Hoàng Nam', 'Lệch màu nhẹ', 1, 'Phát hiện 1 áo size M bị lệch tông màu hồng nhạt khi ép nhiệt lần 1.', 'RESOLVED', 'Đã tự động xuất bù 1 phôi áo và in lại đạt chuẩn QC.', 1, '2026-09-17T14:00:00Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOG1T5V6L', 'VT02', 'Áo thun vải cotton đen', 'Xuất kho', 5.0, 'In lại #DH0134', 'Phạm Hoàng Nam', 'Tự động xuất phôi bổ sung do lỗi QC (Bong tróc mực)', 0, '2026-12-20T16:15:29.295Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGRV646V', 'VT02', 'Áo thun vải cotton đen', 'Xuất kho', 39.0, 'In lại #DH0134', 'Quách Học Kỳ', 'Tự động xuất phôi bổ sung do lỗi QC (Bong tróc mực)', 0, '2026-12-20T16:07:03.023Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGONQ8V4', 'VT02', 'Áo thun vải cotton đen', 'Xuất kho', 1.0, 'In lại #DH0134', 'Phạm Hoàng Nam', 'Tự động xuất phôi bổ sung do lỗi QC (Sai vị trí in)', 0, '2026-12-20T16:05:50.619Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGBUOXZ1', 'VT04', 'Mực in nhiệt CMYK', 'Xuất kho', 0.07, 'Đơn #DH0134', 'Phạm Hoàng Nam', 'Xuất mực ước tính cho 5 áo', 0, '2026-12-20T16:05:33.460Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGADF8QL', 'VT02', 'Áo thun vải cotton đen', 'Xuất kho', 5.0, 'Đơn #DH0134', 'Phạm Hoàng Nam', 'Xuất phôi tự động cho đơn #DH0134', 0, '2026-12-20T16:05:33.460Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOG5BZKXY', 'VT04', 'Mực in nhiệt CMYK', 'Nhập kho', 200.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung vật tư.', 1, '2026-12-20T15:48:01.275Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGJZ86V5', 'VT01', 'Áo polo vải cotton', 'Nhập kho', 200.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung vật tư.', 1, '2026-12-20T15:47:59.171Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOG61WX50', 'VT05', 'Decal ép nhiệt PU', 'Nhập kho', 10.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung vật tư.', 1, '2026-12-20T15:47:51.166Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOG9RM4PU', 'VT01', 'Áo polo vải cotton', 'Nhập kho', 5.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung vật tư.', 1, '2026-12-20T15:47:49.492Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGB3Y5T8', 'VT04', 'Mực in nhiệt CMYK', 'Xuất kho', 0.07, 'Đơn #DH0132', 'Phạm Hoàng Nam', 'Xuất mực ước tính cho 5 áo', 0, '2026-12-20T15:47:30.341Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGFCRUDY', 'VT01', 'Áo polo vải cotton', 'Xuất kho', 5.0, 'Đơn #DH0132', 'Phạm Hoàng Nam', 'Xuất phôi tự động cho đơn #DH0132', 0, '2026-12-20T15:47:30.341Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGNZYIWK', 'VT01', 'Áo polo vải cotton', 'Nhập kho', 10.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung vật tư.', 1, '2026-12-20T15:46:29.642Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGKDXEOI', 'VT04', 'Mực in nhiệt CMYK', 'Xuất kho', 9.0, 'Đơn #DH0128', 'Phạm Hoàng Nam', 'Xuất mực ước tính cho 600 áo', 0, '2026-12-20T14:56:05.113Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGWJFKQT', 'VT01', 'Áo polo vải cotton', 'Xuất kho', 600.0, 'Đơn #DH0128', 'Phạm Hoàng Nam', 'Xuất phôi tự động cho đơn #DH0128', 0, '2026-12-20T14:56:05.113Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOGG41X5A', 'VT01', 'Áo polo vải cotton', 'Nhập kho', 480.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung vật tư.', 1, '2026-12-20T14:53:14.712Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOG1', 'VT02', 'Áo thun vải cotton đen', 'Xuất kho', 5.0, 'Đơn #DH0123', 'Phạm Hoàng Nam', 'Xuất phôi cho sản xuất #DH0123', 1, '2026-09-27T08:30:00Z');
INSERT INTO inventory_logs (id, material_id, material_name, type, qty, supplier, staff_name, note, is_demo_data, created_at) VALUES ('LOG2', 'VT01', 'Áo polo vải cotton', 'Nhập kho', 150.0, 'Dệt May Hòa Thọ', 'Phạm Hoàng Nam', 'Nhập bổ sung đầu tháng', 1, '2026-09-18T14:20:00Z');
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTHNSUYK', 'CUSTOMER', NULL, 'order', 'Có báo giá mới cho đơn #DH0135', 'Vui lòng thanh toán cọc 1.381.500đ để bắt đầu thiết kế.', '2026-12-21T14:19:54.602Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTUVIQZ2', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã in xong — Đang kiểm tra QC', 'Xưởng đã hoàn thành in ấn và đang kiểm tra chất lượng sản phẩm trước khi giao.', '2026-12-20T16:15:47.204Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTPO8LUC', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T16:15:43.201Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTJ855QQ', 'ADMIN', NULL, 'system', 'Sự cố sản xuất #DH0134', '5 áo lỗi (Bong tróc mực). Chờ theo dõi xử lý.', '2026-12-20T16:15:29.295Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTCJQ6BR', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã in xong — Đang kiểm tra QC', 'Xưởng đã hoàn thành in ấn và đang kiểm tra chất lượng sản phẩm trước khi giao.', '2026-12-20T16:07:09.894Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTDNYHAK', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T16:07:08.733Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT5BG1F3', 'ADMIN', NULL, 'system', 'Sự cố sản xuất #DH0134', '39 áo lỗi (Bong tróc mực). Chờ theo dõi xử lý.', '2026-12-20T16:07:03.023Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTNWSWFK', 'CUSTOMER', 'KH9TD637', 'order', 'Đơn #DH0131 đã được hủy', 'Hoàn tiền 100% (0đ) đang được xử lý.', '2026-12-20T16:06:44.113Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTWCRILA', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã in xong — Đang kiểm tra QC', 'Xưởng đã hoàn thành in ấn và đang kiểm tra chất lượng sản phẩm trước khi giao.', '2026-12-20T16:05:54.921Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT1BBFH6', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T16:05:52.764Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTB32HVF', 'ADMIN', NULL, 'system', 'Sự cố sản xuất #DH0134', '1 áo lỗi (Sai vị trí in). Chờ theo dõi xử lý.', '2026-12-20T16:05:50.619Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTI4M2A8', 'CUSTOMER', 'KHBREXO3', 'order', 'Đơn #DH0134 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T16:05:33.461Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT6FBXE5', 'CUSTOMER', 'KH9TD637', 'order', 'Đơn #DH0132 đã hoàn tất!', 'Cảm ơn bạn đã tin tưởng và đặt đồng phục tại DesInk!', '2026-12-20T16:05:32.384Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTPCB91P', 'CUSTOMER', 'KHBREXO3', 'order', 'Đặt hàng thành công #DH0134', 'Đơn hàng đã chuyển xuống xưởng chờ sản xuất.', '2026-12-20T16:05:18.775Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTPS514X', 'PRODUCE', NULL, 'order', 'Lệnh sản xuất mới #DH0134', 'Kho đủ vật tư cho 5 × Áo thun vải cotton đen (Phôi). Sẵn sàng in ấn!', '2026-12-20T16:05:18.775Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT4V3G6F', 'CUSTOMER', 'KHBREXO3', 'order', 'Đã duyệt mẫu #DH0134', 'Bạn có thể tiến hành đặt hàng sản xuất ngay!', '2026-12-20T16:05:08.399Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTS992G5', 'DESIGNER', NULL, 'order', 'Khách đã duyệt #DH0134', 'Phiên bản 2 đã được chốt để in ấn.', '2026-12-20T16:05:08.399Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT0AR4KG', 'CUSTOMER', 'KHBREXO3', 'order', 'Có mẫu thiết kế mới (Phiên bản 2) cho #DH0134', 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', '2026-12-20T16:05:04.836Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTWO7JLY', 'DESIGNER', NULL, 'order', 'Khách yêu cầu sửa mẫu #DH0134', 'aaaaaaaaaaaaaaaaa', '2026-12-20T16:04:56.035Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTZLNJZS', 'CUSTOMER', 'KHBREXO3', 'order', 'Có mẫu thiết kế mới (Phiên bản 1) cho #DH0134', 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', '2026-12-20T16:04:29.984Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTGUDSBF', 'CUSTOMER', 'KHBREXO3', 'order', 'Thanh toán cọc #DH0134 thành công', 'Đơn đã được chuyển tới nhà thiết kế Trần Thị B.', '2026-12-20T16:03:59.759Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTQUDIID', 'DESIGNER', NULL, 'order', 'Đơn thiết kế mới #DH0134', 'Khách đã thanh toán cọc. Vui lòng lên mẫu mockup 4 góc.', '2026-12-20T16:03:59.759Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTY7HLGP', 'CUSTOMER', 'KHBREXO3', 'order', 'Có báo giá mới cho đơn #DH0134', 'Vui lòng thanh toán cọc 388.500đ để bắt đầu thiết kế.', '2026-12-20T16:03:38.675Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTE8W35Z', 'CUSTOMER', 'KHBREXO3', 'order', 'Đã tiếp nhận yêu cầu #DH0134', 'Bộ phận Sales sẽ sớm kiểm tra và gửi báo giá đặt cọc.', '2026-12-20T16:03:18.049Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTIB24LZ', 'SALES', NULL, 'order', 'Yêu cầu thiết kế mới #DH0134', 'ggggggggggg gửi yêu cầu 5 × Áo thun vải cotton đen (Phôi).', '2026-12-20T16:03:18.049Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT35NJNR', 'CUSTOMER', 'KHSQIYJW', 'order', 'Đã tiếp nhận yêu cầu #DH0133', 'Bộ phận Sales sẽ sớm kiểm tra và gửi báo giá đặt cọc.', '2026-12-20T15:59:02.702Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTPWOSCO', 'SALES', NULL, 'order', 'Yêu cầu thiết kế mới #DH0133', 'Kiểm Thử Flow gửi yêu cầu 5 × Áo thun vải cotton đen (Phôi).', '2026-12-20T15:59:02.702Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT1VCDWK', 'CUSTOMER', 'KH01', 'order', 'Đơn #DH0127 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T15:50:47.001Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT8JJXAP', 'ADMIN', NULL, 'system', 'Tạm giữ sản xuất #DH0127', 'Đơn bị tạm giữ do thiếu nguyên vật liệu trong kho.', '2026-12-20T15:47:44.640Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTK6NMJV', 'PRODUCE', NULL, 'system', 'Cảnh báo thiếu vật tư cho #DH0127', 'Đơn #DH0127 cần 10 Áo polo vải cotton và 0.15L mực. Vui lòng nhập kho!', '2026-12-20T15:47:44.640Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT3L3INF', 'CUSTOMER', 'KH9TD637', 'order', 'Đơn #DH0132 đang được giao!', 'Mã vận đơn GHN: GHN4693756.', '2026-12-20T15:47:43.367Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTL2OWCL', 'CUSTOMER', 'KH9TD637', 'order', 'Đơn #DH0132 đã in xong — Đang kiểm tra QC', 'Xưởng đã hoàn thành in ấn và đang kiểm tra chất lượng sản phẩm trước khi giao.', '2026-12-20T15:47:35.358Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTWG4OWC', 'CUSTOMER', 'KH9TD637', 'order', 'Đơn #DH0132 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T15:47:30.342Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTFS5VRQ', 'PRODUCE', NULL, 'system', 'Vật tư #VT04 sắp hết', 'Tồn kho Mực in nhiệt CMYK còn 8.93 Lít.', '2026-12-20T15:47:30.341Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT9EG8OF', 'ADMIN', NULL, 'system', 'Cảnh báo tồn kho #VT01', 'Áo polo vải cotton dưới ngưỡng tối thiểu (5/200).', '2026-12-20T15:47:30.341Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTHEMS8I', 'PRODUCE', NULL, 'system', 'Vật tư #VT01 sắp hết', 'Tồn kho Áo polo vải cotton còn 5 Áo (tối thiểu 200).', '2026-12-20T15:47:30.341Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT5VI8M0', 'PRODUCE', NULL, 'system', 'Đã đủ vật tư cho #DH0132', 'Các đơn hàng chờ đã được mở khóa sẵn sàng sản xuất.', '2026-12-20T15:46:29.642Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTJ6UP2E', 'ADMIN', NULL, 'system', 'Tạm giữ sản xuất #DH0127', 'Đơn bị tạm giữ do thiếu nguyên vật liệu trong kho.', '2026-12-20T15:46:03.384Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTTASQK4', 'PRODUCE', NULL, 'system', 'Cảnh báo thiếu vật tư cho #DH0127', 'Đơn #DH0127 cần 10 Áo polo vải cotton và 0.15L mực. Vui lòng nhập kho!', '2026-12-20T15:46:03.384Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT8ILLTH', 'CUSTOMER', 'KH9TD637', 'order', 'Đặt hàng thành công #DH0132', 'Đơn đang chờ xưởng bổ sung phôi áo và sẽ sớm sản xuất.', '2026-12-20T15:45:49.983Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTF5EJWF', 'ADMIN', NULL, 'system', 'Tạm giữ sản xuất #DH0132', 'Đơn bị tạm giữ do thiếu nguyên vật liệu trong kho.', '2026-12-20T15:45:49.982Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTGHRYB5', 'PRODUCE', NULL, 'system', 'Cảnh báo thiếu vật tư cho #DH0132', 'Đơn #DH0132 cần 5 Áo polo vải cotton và 0.07L mực. Vui lòng nhập kho!', '2026-12-20T15:45:49.982Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTC3ERH0', 'CUSTOMER', 'KH9TD637', 'order', 'Đã duyệt mẫu #DH0132', 'Bạn có thể tiến hành đặt hàng sản xuất ngay!', '2026-12-20T15:45:40.833Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTVA727Y', 'DESIGNER', NULL, 'order', 'Khách đã duyệt #DH0132', 'Phiên bản 2 đã được chốt để in ấn.', '2026-12-20T15:45:40.833Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTU8KYC6', 'CUSTOMER', 'KH9TD637', 'order', 'Có mẫu thiết kế mới (Phiên bản 2) cho #DH0132', 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', '2026-12-20T15:42:30.883Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT5MT847', 'DESIGNER', NULL, 'order', 'Khách yêu cầu sửa mẫu #DH0132', 'ffffffffffffffffffff', '2026-12-20T15:42:12.832Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTJ1E6Q3', 'CUSTOMER', 'KH9TD637', 'order', 'Có mẫu thiết kế mới (Phiên bản 1) cho #DH0132', 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', '2026-12-20T15:41:30.824Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTCIBG9W', 'CUSTOMER', 'KH9TD637', 'order', 'Thanh toán cọc #DH0132 thành công', 'Đơn đã được chuyển tới nhà thiết kế Trần Thị B.', '2026-12-20T15:41:10.608Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTWX0ORB', 'DESIGNER', NULL, 'order', 'Đơn thiết kế mới #DH0132', 'Khách đã thanh toán cọc. Vui lòng lên mẫu mockup 4 góc.', '2026-12-20T15:41:10.608Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT2OGX94', 'CUSTOMER', 'KH9TD637', 'order', 'Có báo giá mới cho đơn #DH0132', 'Vui lòng thanh toán cọc 388.500đ để bắt đầu thiết kế.', '2026-12-20T15:40:50.357Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT8JYXAY', 'CUSTOMER', 'KH9TD637', 'order', 'Đã tiếp nhận yêu cầu #DH0132', 'Bộ phận Sales sẽ sớm kiểm tra và gửi báo giá đặt cọc.', '2026-12-20T15:40:15.306Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTKC1QC4', 'SALES', NULL, 'order', 'Yêu cầu thiết kế mới #DH0132', 'ggggggggggg gửi yêu cầu 5 × Áo đồng phục polo "FORGET".', '2026-12-20T15:40:15.306Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT7IBPKF', 'ADMIN', NULL, 'system', 'Đơn #DH0131 chờ duyệt hủy', 'Đề xuất hoàn dự kiến: 100%', '2026-12-20T15:38:43.211Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTOK631Y', 'SALES', NULL, 'order', 'Yêu cầu hủy đơn #DH0131', 'aaaaaaaaaaa', '2026-12-20T15:38:43.211Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTHU2WQ0', 'CUSTOMER', 'KH9TD637', 'order', 'Đã tiếp nhận yêu cầu #DH0131', 'Bộ phận Sales sẽ sớm kiểm tra và gửi báo giá đặt cọc.', '2026-12-20T15:38:34.141Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTFH71V7', 'SALES', NULL, 'order', 'Yêu cầu thiết kế mới #DH0131', 'ggggggggggg gửi yêu cầu 5 × Áo đồng phục polo "FORGET".', '2026-12-20T15:38:34.141Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTQUII5S', 'ADMIN', NULL, 'system', 'Tạm giữ sản xuất #DH0127', 'Đơn bị tạm giữ do thiếu nguyên vật liệu trong kho.', '2026-12-20T15:03:01.931Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTLC89KH', 'PRODUCE', NULL, 'system', 'Cảnh báo thiếu vật tư cho #DH0127', 'Đơn #DH0127 cần 10 Áo polo vải cotton và 0.15L mực. Vui lòng nhập kho!', '2026-12-20T15:03:01.931Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTJ3E4E3', 'ADMIN', NULL, 'system', 'Sự cố sản xuất #DH0127', '1 áo lỗi (Sai vị trí in). Chờ theo dõi xử lý.', '2026-12-20T15:02:58.406Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTMPBEQ7', 'CUSTOMER', 'KH01', 'order', 'Đơn #DH0123 đã hoàn tất!', 'Hãy để lại đánh giá để DesInk phục vụ bạn tốt hơn nhé.', '2026-12-20T15:01:24.866Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT0QIM11', 'CUSTOMER', 'KH01', 'order', 'Đơn #DH0123 đang được giao!', 'Mã vận đơn GHN: GHN6392349.', '2026-12-20T15:01:22.904Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTWGGXMP', 'CUSTOMER', 'KH02', 'order', 'Đơn #DH0128 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T14:56:05.113Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTT1454C', 'PRODUCE', NULL, 'system', 'Vật tư #VT04 sắp hết', 'Tồn kho Mực in nhiệt CMYK còn 9 Lít.', '2026-12-20T14:56:05.113Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTC2VZX9', 'ADMIN', NULL, 'system', 'Cảnh báo tồn kho #VT01', 'Áo polo vải cotton dưới ngưỡng tối thiểu (0/200).', '2026-12-20T14:56:05.113Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTRQRGYV', 'PRODUCE', NULL, 'system', 'Vật tư #VT01 sắp hết', 'Tồn kho Áo polo vải cotton còn 0 Áo (tối thiểu 200).', '2026-12-20T14:56:05.113Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT782518', 'CUSTOMER', 'KH01', 'order', 'Đơn #DH0127 đã bắt đầu sản xuất', 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', '2026-12-20T14:53:34.397Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTGRFXA3', 'PRODUCE', NULL, 'system', 'Đã đủ vật tư cho #DH0128', 'Các đơn hàng chờ đã được mở khóa sẵn sàng sản xuất.', '2026-12-20T14:53:14.712Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT27FZCI', 'CUSTOMER', 'KH01', 'order', 'Có mẫu thiết kế mới (Phiên bản 4) cho #DH0124', 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', '2026-12-20T14:52:24.903Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT5X0OHV', 'CUSTOMER', 'KH01', 'order', 'Có mẫu thiết kế mới (Phiên bản 3) cho #DH0124', 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', '2026-12-20T14:51:02.703Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTPIKP2A', 'CUSTOMER', 'KH01', 'order', 'Đặt hàng thành công #DH0127', 'Đơn hàng đã chuyển xuống xưởng chờ sản xuất.', '2026-12-20T14:49:49.122Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTWNEY29', 'PRODUCE', NULL, 'order', 'Lệnh sản xuất mới #DH0127', 'Kho đủ vật tư cho 10 × Áo đồng phục polo "A1 SWEET". Sẵn sàng in ấn!', '2026-12-20T14:49:49.122Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT5QABVO', 'CUSTOMER', 'KH01', 'order', 'Thanh toán cọc #DH0125 thành công', 'Đơn đã được chuyển tới nhà thiết kế Trần Thị B.', '2026-12-20T14:48:06.275Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTE654B9', 'DESIGNER', NULL, 'order', 'Đơn thiết kế mới #DH0125', 'Khách đã thanh toán cọc. Vui lòng lên mẫu mockup 4 góc.', '2026-12-20T14:48:06.275Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTAI4NR0', 'CUSTOMER', 'KH01', 'order', 'Có báo giá mới cho đơn #DH0125', 'Vui lòng thanh toán cọc 1.090.500đ để bắt đầu thiết kế.', '2026-12-20T14:40:22.497Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTQ2AN3N', 'CUSTOMER', 'KHRVW9QK', 'order', 'Có báo giá mới cho đơn #DH0130', 'Vui lòng thanh toán cọc 388.500đ để bắt đầu thiết kế.', '2026-12-20T14:35:51.328Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTQ9KFVU', 'CUSTOMER', 'KHRVW9QK', 'order', 'Đã tiếp nhận yêu cầu #DH0130', 'Bộ phận Sales sẽ sớm kiểm tra và gửi báo giá đặt cọc.', '2026-12-20T14:35:21.667Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NTZCAG6F', 'SALES', NULL, 'order', 'Yêu cầu thiết kế mới #DH0130', 'Lê Netlify KH gửi yêu cầu 5 × Áo thun vải cotton đen (Phôi).', '2026-12-20T14:35:21.667Z', 0, 0);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT1', 'CUSTOMER', 'KH01', 'order', 'Đơn hàng #DH0123 đang sản xuất', 'Xưởng đã xuất kho vật tư và đạt 70% tiến độ in ấn.', '2026-09-27T08:30:00Z', 0, 1);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT2', 'CUSTOMER', 'KH01', 'order', 'Mẫu thiết kế #DH0124 đã sẵn sàng', 'Nhân viên thiết kế Trần Thị B đã gửi Phiên bản 2. Vui lòng xem và xác nhận duyệt.', '2026-09-26T16:40:00Z', 0, 1);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT4', 'SALES', NULL, 'order', 'Yêu cầu báo giá mới #DH0125', 'Khách hàng Nguyễn Văn A vừa gửi yêu cầu 15 áo polo "CRIMSON".', '2026-09-27T07:45:00Z', 0, 1);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT5', 'SALES', NULL, 'order', 'Yêu cầu hủy đơn #DH0129', 'Khách hàng Hoàng Việt Anh đề nghị hủy đơn và hoàn tiền cọc.', '2026-09-27T10:20:00Z', 0, 1);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT6', 'DESIGNER', NULL, 'order', 'Đợi duyệt mẫu #DH0124', 'Phiên bản 2 của đơn #DH0124 đang chờ khách phản hồi.', '2026-09-26T16:40:00Z', 0, 1);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT7', 'PRODUCE', NULL, 'system', 'Cảnh báo thiếu vật tư #VT01', 'Đơn #DH0128 cần 600 áo polo vải cotton nhưng kho chỉ còn 120 áo.', '2026-09-27T08:00:00Z', 0, 1);
INSERT INTO notifications (id, role, user_id, category, title, body, event_time, is_read, is_demo_data) VALUES ('NT8', 'ADMIN', NULL, 'system', 'Cảnh báo kho & đơn hủy', 'Có 2 vật tư chạm ngưỡng tối thiểu và 1 yêu cầu hủy đơn chờ phê duyệt.', '2026-09-27T10:25:00Z', 0, 1);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDPG2QAR', 'Lê Minh Tuấn', 'Lập báo giá & cọc', '#DH0135', 'Tổng 4.605.000đ, cọc 30% (1.381.500đ).', '2026-12-21T14:19:54.602Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDGP0KLV', 'Lê Minh Tuấn', 'Tạo công việc/đơn mới', '#DH0135', 'yyyyyyyyyyyyy · 20 × Áo đồng phục polo "FORGET"', '2026-12-21T14:19:49.886Z', 1);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDCLVG20', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0134', 'Hoàn tất in — Chuyển sang QC (100%)', '2026-12-20T16:15:47.204Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD00AL4P', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0134', 'Sấy & Ép nhiệt (75%)', '2026-12-20T16:15:44.691Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDZU9B1G', 'Phạm Hoàng Nam', 'Bắt đầu sản xuất', '#DH0134', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T16:15:43.201Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD01TGH5', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0127', 'Chuẩn bị phôi & File in (25%)', '2026-12-20T16:15:31.571Z', 1);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDDGCIRI', 'Phạm Hoàng Nam', 'Báo lỗi QC', '#DH0134', '5 áo lỗi - Bong tróc mực', '2026-12-20T16:15:29.295Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDHNL0PK', 'Quách Học Kỳ', 'Duyệt xử lý sự cố', '#DH0127', 'Đã duyệt xuất bù phôi và kiểm tra máy in.', '2026-12-20T16:12:10.294Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD8XCBIP', 'Quách Học Kỳ', 'Duyệt xử lý sự cố', '#DH0134', 'Đã duyệt xuất bù phôi và kiểm tra máy in.', '2026-12-20T16:12:09.747Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDJ4BJ2U', 'Quách Học Kỳ', 'Duyệt xử lý sự cố', '#DH0134', 'Đã duyệt xuất bù phôi và kiểm tra máy in.', '2026-12-20T16:12:08.960Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD04F2WH', 'Quách Học Kỳ', 'Cập nhật công đoạn SX', '#DH0134', 'Hoàn tất in — Chuyển sang QC (100%)', '2026-12-20T16:07:09.894Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDMKNPJI', 'Quách Học Kỳ', 'Cập nhật công đoạn SX', '#DH0134', 'Sấy & Ép nhiệt (75%)', '2026-12-20T16:07:09.328Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDL5BOFR', 'Quách Học Kỳ', 'Bắt đầu sản xuất', '#DH0134', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T16:07:08.733Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD76B71S', 'Quách Học Kỳ', 'Báo lỗi QC', '#DH0134', '39 áo lỗi - Bong tróc mực', '2026-12-20T16:07:03.023Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDKGOBJE', 'Quách Học Kỳ', 'Duyệt hủy đơn', '#DH0131', 'Hoàn 100% (0đ).', '2026-12-20T16:06:44.113Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD4KIEXN', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0134', 'Hoàn tất in — Chuyển sang QC (100%)', '2026-12-20T16:05:54.921Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDEDLYMS', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0134', 'Sấy & Ép nhiệt (75%)', '2026-12-20T16:05:54.326Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDZRITPG', 'Phạm Hoàng Nam', 'Bắt đầu sản xuất', '#DH0134', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T16:05:52.764Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD2KA89W', 'Phạm Hoàng Nam', 'Báo lỗi QC', '#DH0134', '1 áo lỗi - Sai vị trí in', '2026-12-20T16:05:50.619Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDTI170A', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0134', 'Đang in ấn (50%)', '2026-12-20T16:05:35.257Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD4S5WWR', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0134', 'Chuẩn bị phôi & File in (25%)', '2026-12-20T16:05:34.854Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDU3P86I', 'Phạm Hoàng Nam', 'Bắt đầu sản xuất', '#DH0134', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T16:05:33.461Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD7TIJJT', 'Phạm Hoàng Nam', 'Hoàn tất giao hàng', '#DH0132', 'Đơn vị vận chuyển báo giao thành công.', '2026-12-20T16:05:32.384Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD8RZBVT', 'ggggggggggg', 'Chốt đơn & Thanh toán', '#DH0134', 'Tổng 1.295.000đ.', '2026-12-20T16:05:18.775Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDST6C1H', 'ggggggggggg', 'Duyệt mẫu thiết kế', '#DH0134', 'Khóa phiên bản Phiên bản 2.', '2026-12-20T16:05:08.399Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDER0XI8', 'Trần Thị B', 'Gửi mẫu thiết kế', '#DH0134', 'Tải lên Phiên bản 2 (DH0134-v2.ai).', '2026-12-20T16:05:04.836Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDQV0ZW8', 'ggggggggggg', 'Yêu cầu chỉnh sửa mẫu', '#DH0134', 'aaaaaaaaaaaaaaaaa', '2026-12-20T16:04:56.035Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD6QCFXC', 'Trần Thị B', 'Gửi mẫu thiết kế', '#DH0134', 'Tải lên Phiên bản 1 (DH0134-v1.ai).', '2026-12-20T16:04:29.984Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD4JIQTF', 'ggggggggggg', 'Thanh toán cọc (Webhook)', '#DH0134', 'Thu 388.500đ qua Chuyển khoản ngân hàng.', '2026-12-20T16:03:59.759Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD90MRN0', 'Lê Minh Tuấn', 'Lập báo giá & cọc', '#DH0134', 'Tổng 1.295.000đ, cọc 30% (388.500đ).', '2026-12-20T16:03:38.675Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDVRP3RL', 'ggggggggggg', 'Gửi yêu cầu thiết kế', '#DH0134', 'Sản phẩm Áo thun vải cotton đen (Phôi), SL: 5', '2026-12-20T16:03:18.049Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDLG5ZSQ', 'ggggggggggg', 'Đăng ký tài khoản mới', '#KH06', 'Xác thực OTP thành công (Khách hàng - 0901111111).', '2026-12-20T16:02:18.526Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDDDYR2R', 'Kiểm Thử Flow', 'Gửi yêu cầu thiết kế', '#DH0133', 'Sản phẩm Áo thun vải cotton đen (Phôi), SL: 5', '2026-12-20T15:59:02.702Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDC0M54J', 'Kiểm Thử Flow', 'Đăng ký tài khoản mới', '#KH05', 'Xác thực OTP thành công (Khách hàng - 0987612345).', '2026-12-20T15:58:52.942Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD51FGSA', 'Quách Học Kỳ', 'Bắt đầu sản xuất', '#DH0127', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T15:50:47.001Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDT3ILGE', 'Quách Học Kỳ', 'Cập nhật sản phẩm', '#TS01', 'Áo đồng phục polo "FORGET" - 199.000đ', '2026-12-20T15:49:41.013Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDT33K3F', 'Phạm Hoàng Nam', 'Nhập kho vật tư', '#VT04', '+200 Lít từ Dệt May Hòa Thọ.', '2026-12-20T15:48:01.275Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDGBB8IF', 'Phạm Hoàng Nam', 'Nhập kho vật tư', '#VT01', '+200 Áo từ Dệt May Hòa Thọ.', '2026-12-20T15:47:59.171Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDPHRPEP', 'Phạm Hoàng Nam', 'Nhập kho vật tư', '#VT05', '+10 Cuộn từ Dệt May Hòa Thọ.', '2026-12-20T15:47:51.166Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDQG6CAH', 'Phạm Hoàng Nam', 'Nhập kho vật tư', '#VT01', '+5 Áo từ Dệt May Hòa Thọ.', '2026-12-20T15:47:49.492Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDTYC8U9', 'Phạm Hoàng Nam', 'QC Đạt & Tạo vận đơn', '#DH0132', 'GHN - GHN4693756', '2026-12-20T15:47:43.367Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDS8GDVI', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0132', 'Hoàn tất in — Chuyển sang QC (100%)', '2026-12-20T15:47:35.358Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDL8GLF0', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0132', 'Sấy & Ép nhiệt (75%)', '2026-12-20T15:47:31.324Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD0MBMUV', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0132', 'Đang in ấn (50%)', '2026-12-20T15:47:30.859Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDV58M8F', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0132', 'Chuẩn bị phôi & File in (25%)', '2026-12-20T15:47:30.653Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDT6PZVQ', 'Phạm Hoàng Nam', 'Bắt đầu sản xuất', '#DH0132', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T15:47:30.342Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDPNMPVW', 'Phạm Hoàng Nam', 'Nhập kho vật tư', '#VT01', '+10 Áo từ Dệt May Hòa Thọ.', '2026-12-20T15:46:29.642Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDZ0S4UY', 'ggggggggggg', 'Chốt đơn & Thanh toán', '#DH0132', 'Tổng 1.270.000đ.', '2026-12-20T15:45:49.983Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDSM5UH2', 'ggggggggggg', 'Duyệt mẫu thiết kế', '#DH0132', 'Khóa phiên bản Phiên bản 2.', '2026-12-20T15:45:40.833Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDTIH7YZ', 'Trần Thị B', 'Gửi mẫu thiết kế', '#DH0132', 'Tải lên Phiên bản 2 (DH0132-v2.ai).', '2026-12-20T15:42:30.883Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDNQXO3W', 'ggggggggggg', 'Yêu cầu chỉnh sửa mẫu', '#DH0132', 'ffffffffffffffffffff', '2026-12-20T15:42:12.832Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDJKTDR5', 'Trần Thị B', 'Gửi mẫu thiết kế', '#DH0132', 'Tải lên Phiên bản 1 (DH0132-v1.ai).', '2026-12-20T15:41:30.824Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDCAH6CL', 'ggggggggggg', 'Thanh toán cọc (Webhook)', '#DH0132', 'Thu 388.500đ qua Chuyển khoản ngân hàng.', '2026-12-20T15:41:10.608Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDXJROMJ', 'Lê Minh Tuấn', 'Lập báo giá & cọc', '#DH0132', 'Tổng 1.295.000đ, cọc 30% (388.500đ).', '2026-12-20T15:40:50.357Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDRMS6KU', 'ggggggggggg', 'Gửi yêu cầu thiết kế', '#DH0132', 'Sản phẩm Áo đồng phục polo "FORGET", SL: 5', '2026-12-20T15:40:15.306Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDNKHBW1', 'ggggggggggg', 'Yêu cầu hủy đơn', '#DH0131', 'aaaaaaaaaaa', '2026-12-20T15:38:43.211Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD1Y1LHU', 'ggggggggggg', 'Gửi yêu cầu thiết kế', '#DH0131', 'Sản phẩm Áo đồng phục polo "FORGET", SL: 5', '2026-12-20T15:38:34.141Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD6WU19U', 'ggggggggggg', 'Đăng ký tài khoản mới', '#KH04', 'Xác thực OTP thành công (Khách hàng - 0900000000).', '2026-12-20T15:37:07.827Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDBPW2U9', 'Phạm Hoàng Nam', 'Cập nhật công đoạn SX', '#DH0128', 'Chuẩn bị phôi & File in (25%)', '2026-12-20T15:13:53.034Z', 1);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD5EU4TI', 'Phạm Hoàng Nam', 'Cập nhật tiến độ', '#DH0127', 'Tiến độ: 100%', '2026-12-20T15:03:23.710Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD2FQT3O', 'Phạm Hoàng Nam', 'Báo lỗi QC', '#DH0127', '1 áo lỗi - Sai vị trí in', '2026-12-20T15:02:58.406Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD51L6D4', 'Phạm Hoàng Nam', 'Cập nhật tiến độ', '#DH0127', 'Tiến độ: 100%', '2026-12-20T15:02:47.799Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDK4ODPM', 'Phạm Hoàng Nam', 'Hoàn tất giao hàng', '#DH0123', 'Đơn vị vận chuyển báo giao thành công.', '2026-12-20T15:01:24.866Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDZSZVKL', 'Phạm Hoàng Nam', 'QC Đạt & Tạo vận đơn', '#DH0123', 'GHN - GHN6392349', '2026-12-20T15:01:22.904Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDOZYYXD', 'Quách Học Kỳ', 'Phân loại đánh giá', '#DH0122', 'Đánh dấu: Tích cực', '2026-12-20T15:00:28.854Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDO69KYV', 'Quách Học Kỳ', 'Phân loại đánh giá', '#DH0122', 'Đánh dấu: Tiêu cực', '2026-12-20T15:00:26.633Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDBQTI9Y', 'Phạm Hoàng Nam', 'Bắt đầu sản xuất', '#DH0128', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T14:56:05.113Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD6Z53XG', 'Phạm Hoàng Nam', 'Cập nhật tiến độ', '#DH0123', 'Tiến độ: 100%', '2026-12-20T14:55:06.660Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDX8PJ1G', 'Phạm Hoàng Nam', 'Bắt đầu sản xuất', '#DH0127', 'Xuất kho phôi & mực, chuyển trạng thái Đang sản xuất.', '2026-12-20T14:53:34.397Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDQ25N7Z', 'Phạm Hoàng Nam', 'Nhập kho vật tư', '#VT01', '+480 Áo từ Dệt May Hòa Thọ.', '2026-12-20T14:53:14.712Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDV2OVM0', 'Trần Thị B', 'Gửi mẫu thiết kế', '#DH0124', 'Tải lên Phiên bản 4 (DH0124-v4.ai).', '2026-12-20T14:52:24.903Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDYBO5KC', 'Trần Thị B', 'Gửi mẫu thiết kế', '#DH0124', 'Tải lên Phiên bản 3 (DH0124-v3.ai).', '2026-12-20T14:51:02.703Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDOBXZUD', 'Nguyễn Văn A', 'Chốt đơn & Thanh toán', '#DH0127', 'Tổng 2.465.000đ, Voucher: Không.', '2026-12-20T14:49:49.122Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD3KWYPF', 'Nguyễn Văn A', 'Thanh toán cọc (Webhook)', '#DH0125', 'Thu 1.090.500đ qua Chuyển khoản ngân hàng.', '2026-12-20T14:48:06.275Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDCBFD1O', 'Lê Minh Tuấn', 'Lập báo giá & cọc', '#DH0125', 'Tổng 3.635.000đ, cọc 30% (1.090.500đ).', '2026-12-20T14:40:22.497Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD97B1X5', 'Lê Netlify Sales', 'Lập báo giá & cọc', '#DH0130', 'Tổng 1.295.000đ, cọc 30% (388.500đ).', '2026-12-20T14:35:51.328Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUDM68CKW', 'Lê Netlify Sales', 'Đăng ký tài khoản mới', '#NV05', 'Xác thực OTP thành công (Nhân viên Sales - nl.sales@test.vn).', '2026-12-20T14:35:43.238Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD1NY3SW', 'Lê Netlify KH', 'Gửi yêu cầu thiết kế', '#DH0130', 'Sản phẩm Áo thun vải cotton đen (Phôi), SL: 5', '2026-12-20T14:35:21.667Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD81D2Z5', 'Lê Netlify KH', 'Đăng ký tài khoản mới', '#KH03', 'Xác thực OTP thành công (Khách hàng - nl.kh@test.vn).', '2026-12-20T14:35:12.671Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD3JEJS0', 'Cronjob Worker', 'Tự động hết hạn Voucher', '1 mã', '[CRONJOB] Auto-Expired 1 Vouchers', '2026-12-20T14:35:00.830Z', 0);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD1', 'Hệ thống', 'Khởi tạo dữ liệu', 'DesInk DB', 'Nạp dữ liệu mẫu 5 vai trò & 7 đơn hàng.', '2026-09-27T07:00:00Z', 1);
INSERT INTO audit_logs (id, actor, action, target, detail, event_time, is_demo_data) VALUES ('AUD2', 'Phạm Hoàng Nam', 'Xuất kho sản xuất', '#DH0123', 'Xuất 5 áo thun đen #VT02 & 0.08L mực #VT04.', '2026-09-27T08:30:00Z', 1);
