(function () {
  'use strict';

  window.DesInk = window.DesInk || {};

  const STORAGE_KEY = 'desink_db_v1';
  const SESSION_CUSTOMER_KEY = 'desink_session_customer_v1';
  const SESSION_STAFF_KEY = 'desink_session_staff_v1';
  const PENDING_OTP_KEY = 'desink_pending_otp_v1';
  const CLIENT_ID = 'tab_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const isServerMode = /^https?:$/.test(window.location.protocol);

  let localVersion = 0;
  let realtimeStatus = isServerMode ? 'reconnecting' : 'local';
  let eventSource = null;
  let pollTimer = null;
  let remoteUpdateHandler = null;
  let statusChangeHandler = null;
  let pushQueue = Promise.resolve();
  let lastSavedLabel = 'Cập nhật dữ liệu';

  function getPendingOtp() {
    try {
      const raw = localStorage.getItem(PENDING_OTP_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setPendingOtp(otp) {
    try {
      if (!otp) localStorage.removeItem(PENDING_OTP_KEY);
      else localStorage.setItem(PENDING_OTP_KEY, JSON.stringify(otp));
    } catch (e) {}
  }

  function setRealtimeStatus(status) {
    realtimeStatus = status;
    if (typeof statusChangeHandler === 'function') {
      statusChangeHandler(status);
    }
  }

  function getRealtimeStatus() {
    return realtimeStatus;
  }

  function getPortal() {
    return window.DESINK_PORTAL === 'STAFF' ? 'STAFF' : 'CUSTOMER';
  }

  function getSessionKey() {
    return getPortal() === 'STAFF' ? SESSION_STAFF_KEY : SESSION_CUSTOMER_KEY;
  }

  function isRoleAllowedInPortal(role, portal) {
    const p = portal || getPortal();
    if (p === 'CUSTOMER') return role === 'CUSTOMER';
    return ['STAFF', 'ADMIN', 'SALES', 'DESIGNER', 'PRODUCE'].includes(role);
  }
  const INK_PER_SHIRT_LITER = 0.015;
  const OTP_TTL_SECONDS = 180; // 3 phút (thống nhất Doc 1.1)
  const OTP_RESEND_SECONDS = 30;
  const OTP_MAX_ATTEMPTS = 5;
  const LOGIN_MAX_FAILS = 5;
  const LOGIN_LOCK_MS = 3 * 60 * 1000; // 3 phút

  const ROLE_LABELS = {
    CUSTOMER: 'Khách hàng',
    STAFF: 'Nhân viên',
    ADMIN: 'Quản lý'
  };

  const ROLE_DEFAULT_VIEW = {
    CUSTOMER: 'customer-home',
    STAFF: 'staff-home',
    ADMIN: 'admin-home'
  };

  const ORDER_STATUS = {
    CHO_XAC_NHAN: { label: 'Chờ xác nhận', cls: 'badge-orange', step: 0, canCancel: true },
    CHO_THANH_TOAN_COC: { label: 'Thanh toán cọc', cls: 'badge-red', step: 0, canCancel: true },
    CHO_THIET_KE: { label: 'Chờ thiết kế', cls: 'badge-purple', step: 1, canCancel: true },
    CHO_DUYET_MAU: { label: 'Chờ duyệt mẫu', cls: 'badge-yellow', step: 1, canCancel: true },
    YEU_CAU_CHINH_SUA: { label: 'Cần chỉnh sửa', cls: 'badge-orange', step: 1, canCancel: true },
    DA_DUYET_MAU: { label: 'Đã duyệt mẫu', cls: 'badge-blue', step: 1, canCancel: true },
    CHO_SAN_XUAT: { label: 'Chờ sản xuất', cls: 'badge-cyan', step: 2, canCancel: true },
    DANG_SAN_XUAT: { label: 'Đang sản xuất', cls: 'badge-blue', step: 2, canCancel: false },
    DANG_QC: { label: 'Đang QC', cls: 'badge-purple', step: 2, canCancel: false },
    LOI_SAN_XUAT_IN_LAI: { label: 'Lỗi SX / In lại', cls: 'badge-red', step: 2, canCancel: false },
    DANG_GIAO_HANG: { label: 'Đang giao hàng', cls: 'badge-cyan', step: 3, canCancel: false },
    HOAN_TAT: { label: 'Hoàn tất', cls: 'badge-green', step: 4, canCancel: false },
    CHO_DUYET_HUY: { label: 'Chờ duyệt hủy', cls: 'badge-red', step: -1, canCancel: false },
    DA_HUY: { label: 'Đã hủy', cls: 'badge-gray', step: -1, canCancel: false }
  };

  const SIZES = ['S', 'M', 'L', 'XL', '2XL'];
  const PRINT_TYPES = ['In nhiệt', 'In lụa', 'In kỹ thuật số (DTG)', 'In decal phản quang'];
  const PRINT_POSITIONS = ['Mặt trước', 'Mặt sau', 'Cả hai mặt', 'Tay trái và Ngực trái', 'Đầy đủ 4 vị trí'];

  function uid(prefix) {
    return prefix + Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function formatDateTime(iso) {
    if (!iso) return '--';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} - ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDate(iso) {
    if (!iso) return '--';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function formatCurrency(val) {
    const num = Math.round(Number(val) || 0);
    return num.toLocaleString('vi-VN') + 'đ';
  }

  function formatNumber(val) {
    return Math.round(Number(val) || 0).toLocaleString('vi-VN');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
  }

  function validatePhone(phone) {
    return /^0\d{9}$/.test(normalizePhone(phone));
  }

  function validatePassword(pw) {
    // Tối thiểu 8 ký tự bất kỳ (đồng bộ Figma & dễ tạo tài khoản)
    return String(pw || '').length >= 8;
  }

  function sumSizes(sizesObj) {
    return SIZES.reduce((acc, s) => acc + (parseInt((sizesObj && sizesObj[s]) || 0, 10) || 0), 0);
  }

  function sizesText(sizesObj) {
    const parts = SIZES.filter((s) => (sizesObj && sizesObj[s] > 0)).map((s) => `${s}(${sizesObj[s]})`);
    return parts.length ? parts.join(', ') : 'Chưa phân bổ';
  }

  function hashPw(pw) {
    // Mô phỏng mã hóa Bcrypt ở client-side để không lưu plaintext trực tiếp trong UI
    let h = 5381;
    const s = 'desink$' + String(pw);
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) + h) + s.charCodeAt(i);
      h = h & h;
    }
    return '$2b$10$' + Math.abs(h).toString(36) + 'dsnk';
  }

  function buildSeedData() {
    const demoHash = hashPw('Desink@123');
    return {
      users: [
        {
          id: 'KH01',
          code: '#KH01',
          name: 'Nguyễn Văn A',
          email: 'nguyenvana@gmail.com',
          phone: '0900100001',
          passwordHash: demoHash,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          position: 'Khách hàng',
          failedLoginCount: 0,
          lockedUntil: null,
          createdAt: '2026-08-12T08:00:00Z',
          addresses: [
            { id: 'ADDR1', receiver: 'Nguyễn Văn A', phone: '0900100001', detail: '123 Đường ABC, Phường DEF, TP.HCM', isDefault: true },
            { id: 'ADDR2', receiver: 'Nguyễn Văn A (Công ty)', phone: '0900100001', detail: '97 Man Thiện, Hiệp Phú, Thủ Đức, TP.HCM', isDefault: false }
          ]
        },
        {
          id: 'NV01',
          code: '#NV01',
          name: 'Lê Minh Tuấn',
          email: 'staff@desink.vn',
          phone: '0900200001',
          passwordHash: demoHash,
          role: 'STAFF',
          status: 'ACTIVE',
          position: 'Nhân viên',
          failedLoginCount: 0,
          lockedUntil: null,
          createdAt: '2026-05-01T08:00:00Z',
          addresses: []
        },
        {
          id: 'NV00',
          code: '#NV00',
          name: 'Quách Học Kỳ',
          email: 'admin@desink.vn',
          phone: '0900500001',
          passwordHash: demoHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          position: 'Quản lý',
          failedLoginCount: 0,
          lockedUntil: null,
          createdAt: '2026-04-01T08:00:00Z',
          addresses: []
        },
        {
          id: 'KH02',
          code: '#KH02',
          name: 'Hoàng Việt Anh',
          email: 'vietanh@gmail.com',
          phone: '0912345678',
          passwordHash: demoHash,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          position: 'Khách hàng',
          failedLoginCount: 0,
          lockedUntil: null,
          createdAt: '2026-08-20T09:30:00Z',
          addresses: [
            { id: 'ADDR3', receiver: 'Hoàng Việt Anh', phone: '0912345678', detail: '45 Nguyễn Đình Chiểu, Quận 1, TP.HCM', isDefault: true }
          ]
        }
      ],

      products: [
        {
          id: 'TS01',
          sku: '#TS01',
          name: 'Áo đồng phục polo "FORGET"',
          category: 'Áo polo',
          fabric: 'Cotton 100%',
          color: 'Xanh nhạt phối xanh navy',
          price: 199000,
          status: 'Còn hàng',
          isActive: true,
          featured: true,
          materialId: 'VT01',
          image: 'assets/images/polo-forget.png',
          description: 'Form oversize trẻ trung, cổ polo bo dệt chắc chắn, thấm hút mồ hôi tốt phù hợp đồng phục lớp và sự kiện.'
        },
        {
          id: 'TS02',
          sku: '#TS02',
          name: 'Áo đồng phục polo "CRIMSON"',
          category: 'Áo polo',
          fabric: 'CVC 65/35',
          color: 'Trắng phối đỏ đô',
          price: 199000,
          status: 'Còn hàng',
          isActive: true,
          featured: true,
          materialId: 'VT01',
          image: 'assets/images/polo-burgundy.png',
          description: 'Thiết kế raglan tay đỏ đô nổi bật, logo in sắc nét bền màu sau nhiều lần giặt.'
        },
        {
          id: 'TS03',
          sku: '#TS03',
          name: 'Áo đồng phục polo "Together FOREVER"',
          category: 'Áo polo',
          fabric: 'Cá sấu poly',
          color: 'Navy phối kem',
          price: 215000,
          status: 'Còn hàng',
          isActive: true,
          featured: true,
          materialId: 'VT01',
          image: 'assets/images/polo-forever.png',
          description: 'Dải ngang ngực phối màu kem hiện đại, thích hợp in typo kỷ niệm nhóm hoặc câu lạc bộ.'
        },
        {
          id: 'TS04',
          sku: '#TS04',
          name: 'Áo đồng phục polo "A3 CLASSIC"',
          category: 'Áo polo',
          fabric: 'Cotton 100%',
          color: 'Kem phối xanh rêu',
          price: 199000,
          status: 'Còn hàng',
          isActive: true,
          featured: true,
          materialId: 'VT01',
          image: 'assets/images/polo-green.png',
          description: 'Phong cách retro tối giản, chất vải mịn nhẹ không nhăn, giữ form tốt.'
        },
        {
          id: 'TS05',
          sku: '#TS05',
          name: 'Áo đồng phục polo "A1 SWEET"',
          category: 'Áo polo',
          fabric: 'Cotton 100%',
          color: 'Hồng pastel phối trắng',
          price: 199000,
          status: 'Còn hàng',
          isActive: true,
          featured: true,
          materialId: 'VT01',
          image: 'assets/images/polo-pink.png',
          description: 'Cổ chữ V năng động, tông hồng pastel nổi bật khi chụp ảnh kỷ yếu hoặc team building.'
        },
        {
          id: 'TS06',
          sku: '#TS06',
          name: 'Áo thun vải cotton đen',
          category: 'Áo thun',
          fabric: 'Cotton 100%',
          color: 'Đen',
          price: 199000,
          status: 'Còn hàng',
          isActive: true,
          featured: false,
          materialId: 'VT02',
          image: 'assets/images/blank-tee-black.png',
          description: 'Sản phẩm áo thun cotton 2 chiều dày dặn 250gsm, tối ưu cho in DTG, in lụa và in chuyển nhiệt.'
        },
        {
          id: 'TS07',
          sku: '#TS07',
          name: 'Áo thun thiết kế "HÀ NỘI STREET"',
          category: 'Áo thun',
          fabric: 'Cotton 100%',
          color: 'Đen',
          price: 239000,
          status: 'Còn hàng',
          isActive: true,
          featured: false,
          materialId: 'VT02',
          image: 'assets/images/mockup-hanoi.png',
          description: 'Mẫu áo minh họa công nghệ in DTG đa sắc độ nét cao 300 DPI chuẩn màu CMYK.'
        },
        {
          id: 'TS08',
          sku: '#TS08',
          name: 'Áo thun sự kiện Cotton PE',
          category: 'Áo thun',
          fabric: 'PE',
          color: 'Trắng',
          price: 129000,
          status: 'Còn hàng',
          isActive: true,
          featured: false,
          materialId: 'VT03',
          image: 'assets/images/hero-banner.png',
          description: 'Sản phẩm tiết kiệm chi phí cho đơn số lượng lớn, chạy sự kiện hoặc hội trại.'
        },
        {
          id: 'TS09',
          sku: '#TS09',
          name: 'Áo polo đồng phục cao cấp',
          category: 'Áo polo',
          fabric: 'Cá sấu poly',
          color: 'Xanh dương',
          price: 360000,
          status: 'Còn hàng',
          isActive: true,
          featured: false,
          materialId: 'VT01',
          image: 'assets/images/polo-forget.png',
          description: 'Phiên bản polo cao cấp may đo theo yêu cầu doanh nghiệp, có sẵn bo cổ chống giãn.'
        },
        {
          id: 'TS10',
          sku: '#TS10',
          name: 'Áo thun mẫu thử (Chưa phát sinh đơn)',
          category: 'Áo thun',
          fabric: 'CVC 65/35',
          color: 'Xám tiêu',
          price: 155000,
          status: 'Còn hàng',
          isActive: true,
          featured: false,
          materialId: 'VT03',
          image: 'assets/images/blank-tee-black.png',
          description: 'Sản phẩm mẫu mới tạo chưa có đơn hàng nào để minh họa cơ chế Hard Delete vs Soft Delete.'
        }
      ],

      materials: [
        { id: 'VT01', code: '#VT01', name: 'Áo polo vải cotton', type: 'Sản phẩm', unit: 'Áo', stock: 120, minThreshold: 200 },
        { id: 'VT02', code: '#VT02', name: 'Áo thun vải cotton đen', type: 'Sản phẩm', unit: 'Áo', stock: 450, minThreshold: 100 },
        { id: 'VT03', code: '#VT03', name: 'Áo thun PE trắng', type: 'Sản phẩm', unit: 'Áo', stock: 320, minThreshold: 80 },
        { id: 'VT04', code: '#VT04', name: 'Mực in nhiệt CMYK', type: 'Mực in', unit: 'Lít', stock: 18, minThreshold: 10 },
        { id: 'VT05', code: '#VT05', name: 'Decal ép nhiệt PU', type: 'Decal', unit: 'Cuộn', stock: 6, minThreshold: 8 },
        { id: 'VT06', code: '#VT06', name: 'Túi zip đóng gói DesInk', type: 'Đóng gói', unit: 'Cái', stock: 800, minThreshold: 150 }
      ],

      restockRequests: [
        {
          id: 'RS01',
          materialId: 'VT01',
          materialCode: '#VT01',
          materialName: 'Áo polo vải cotton',
          neededQty: 480,
          orderCodes: ['#DH0128'],
          createdAt: '2026-09-27T08:00:00Z'
        },
        {
          id: 'RS02',
          materialId: 'VT05',
          materialCode: '#VT05',
          materialName: 'Decal ép nhiệt PU',
          neededQty: 10,
          orderCodes: [],
          createdAt: '2026-09-27T09:15:00Z'
        }
      ],

      inventoryLogs: [
        { id: 'LOG1', materialId: 'VT02', materialName: 'Áo thun vải cotton đen', type: 'Xuất kho', qty: 5, supplier: 'Đơn #DH0123', staffName: 'Lê Minh Tuấn', note: 'Xuất vật liệu cho sản xuất #DH0123', createdAt: '2026-09-27T08:30:00Z' },
        { id: 'LOG2', materialId: 'VT01', materialName: 'Áo polo vải cotton', type: 'Nhập kho', qty: 150, supplier: 'Dệt May Hòa Thọ', staffName: 'Lê Minh Tuấn', note: 'Nhập bổ sung đầu tháng', createdAt: '2026-09-18T14:20:00Z' }
      ],

      pricingRules: [
        { id: 'PR1', printType: 'In nhiệt', minQty: 1, maxQty: 19, unitPrintFee: 35000 },
        { id: 'PR2', printType: 'In nhiệt', minQty: 20, maxQty: 99, unitPrintFee: 25000 },
        { id: 'PR3', printType: 'In nhiệt', minQty: 100, maxQty: 9999, unitPrintFee: 18000 },
        { id: 'PR4', printType: 'In lụa', minQty: 1, maxQty: 19, unitPrintFee: 30000 },
        { id: 'PR5', printType: 'In lụa', minQty: 20, maxQty: 99, unitPrintFee: 20000 },
        { id: 'PR6', printType: 'In lụa', minQty: 100, maxQty: 9999, unitPrintFee: 12000 },
        { id: 'PR7', printType: 'In kỹ thuật số (DTG)', minQty: 1, maxQty: 19, unitPrintFee: 55000 },
        { id: 'PR8', printType: 'In kỹ thuật số (DTG)', minQty: 20, maxQty: 99, unitPrintFee: 42000 },
        { id: 'PR9', printType: 'In kỹ thuật số (DTG)', minQty: 100, maxQty: 9999, unitPrintFee: 32000 },
        { id: 'PR10', printType: 'In decal phản quang', minQty: 1, maxQty: 9999, unitPrintFee: 45000 }
      ],

      orders: [
        {
          id: 'DH0123',
          code: '#DH0123',
          customerId: 'KH01',
          customerName: 'Nguyễn Văn A',
          customerPhone: '0900100001',
          productId: 'TS06',
          productName: 'Áo thun vải cotton',
          productCategory: 'Áo thun',
          fabric: 'Cotton 100%',
          color: 'Đen',
          printType: 'In nhiệt',
          printPosition: 'Mặt trước',
          sizes: { S: 1, M: 3, L: 1, XL: 0, '2XL': 0 },
          totalQty: 5,
          unitPrice: 199000,
          printFeePerUnit: 0,
          designFee: 0,
          shippingFee: 25000,
          shippingMethod: 'Giao hàng tiêu chuẩn',
          paymentMethod: 'Chuyển khoản ngân hàng',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 30,
          depositAmount: 300000,
          depositPaid: true,
          remainingPaid: true,
          totalAmount: 1020000,
          dueDate: '2026-10-05',
          address: '123 Đường ABC, Phường DEF, TP.HCM',
          note: 'In sắc nét logo Hà Nội mặt trước.',
          referenceImages: ['assets/images/mockup-hanoi.png'],
          status: 'DANG_SAN_XUAT',
          progress: 70,
          qcStatus: 'PENDING',
          trackingCode: '',
          carrier: '',
          materialReserved: true,
          thieuVatTu: false,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [
            {
              version: 1,
              label: 'Phiên bản 1',
              createdAt: '2026-09-23T10:00:00Z',
              author: 'Lê Minh Tuấn',
              note: 'Bản vẽ nháp mặt trước kích thước A3.',
              vectorFile: 'DH0123-v1.ai',
              angles: { front: 'assets/images/mockup-hanoi.png', back: 'assets/images/blank-tee-black.png', right: 'assets/images/blank-tee-black.png', left: 'assets/images/blank-tee-black.png' },
              customerFeedback: 'Tăng kích thước chữ HANOI lên 10%.',
              isFinal: false
            },
            {
              version: 2,
              label: 'Phiên bản 2',
              createdAt: '2026-09-24T12:00:00Z',
              author: 'Lê Minh Tuấn',
              note: 'Đã chỉnh theo phản hồi, chuẩn CMYK 300 DPI.',
              vectorFile: 'DH0123-final-v2.ai',
              angles: { front: 'assets/images/mockup-hanoi.png', back: 'assets/images/blank-tee-black.png', right: 'assets/images/blank-tee-black.png', left: 'assets/images/blank-tee-black.png' },
              customerFeedback: '',
              isFinal: true
            }
          ],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Yêu cầu thiết kế đã được xác nhận', time: '2026-09-20T09:00:00Z', note: 'Nhân viên đã tiếp nhận và báo giá cọc 30%.' },
            { status: 'CHO_THANH_TOAN_COC', label: 'Đã thanh toán tiền cọc', time: '2026-09-20T12:00:00Z', note: 'Nhận 300.000đ qua chuyển khoản QR.' },
            { status: 'DA_DUYET_MAU', label: 'Đã duyệt mẫu thiết kế (v2)', time: '2026-09-24T12:00:00Z', note: 'Khách hàng xác nhận khóa file in Is_Final.' },
            { status: 'CHO_SAN_XUAT', label: 'Đặt hàng và Thanh toán đủ', time: '2026-09-26T12:00:00Z', note: 'Cảm ơn bạn đã đặt hàng tại DesInk!' },
            { status: 'DANG_SAN_XUAT', label: 'Đang sản xuất in ấn (70%)', time: '2026-09-27T08:30:00Z', note: 'Đã xuất 5 sản phẩm và 0.08L mực in.' }
          ],
          cancelRequest: null,
          reviewed: false,
          createdAt: '2026-09-20T09:00:00Z'
        },
        {
          id: 'DH0124',
          code: '#DH0124',
          customerId: 'KH01',
          customerName: 'Nguyễn Văn A',
          customerPhone: '0900100001',
          productId: 'TS01',
          productName: 'Áo đồng phục polo "FORGET"',
          productCategory: 'Áo polo',
          fabric: 'Cotton 100%',
          color: 'Xanh nhạt phối navy',
          printType: 'In lụa',
          printPosition: 'Cả hai mặt',
          sizes: { S: 4, M: 8, L: 5, XL: 3, '2XL': 0 },
          totalQty: 20,
          unitPrice: 199000,
          printFeePerUnit: 20000,
          designFee: 150000,
          shippingFee: 25000,
          shippingMethod: 'Giao hàng tiêu chuẩn',
          paymentMethod: 'Chuyển khoản ngân hàng',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 30,
          depositAmount: 1366500,
          depositPaid: true,
          remainingPaid: false,
          totalAmount: 4555000,
          dueDate: '2026-10-12',
          address: '123 Đường ABC, Phường DEF, TP.HCM',
          note: 'Đồng phục lớp 11A2, font chữ sắc nét.',
          referenceImages: ['assets/images/polo-forget.png'],
          status: 'CHO_DUYET_MAU',
          progress: 0,
          qcStatus: 'PENDING',
          trackingCode: '',
          carrier: '',
          materialReserved: false,
          thieuVatTu: false,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [
            {
              version: 1,
              label: 'Phiên bản 1',
              createdAt: '2026-09-25T10:15:00Z',
              author: 'Lê Minh Tuấn',
              note: 'Bản vẽ bố cục chữ FORGET ở ngực.',
              vectorFile: 'DH0124-v1.ai',
              angles: { front: 'assets/images/polo-forget.png', back: 'assets/images/polo-green.png', right: 'assets/images/polo-forget.png', left: 'assets/images/polo-forget.png' },
              customerFeedback: 'Đổi màu viền cổ đậm hơn một chút.',
              isFinal: false
            },
            {
              version: 2,
              label: 'Phiên bản 2',
              createdAt: '2026-09-26T16:40:00Z',
              author: 'Lê Minh Tuấn',
              note: 'Đã chỉnh viền cổ navy đậm hơn theo yêu cầu.',
              vectorFile: 'DH0124-v2.ai',
              angles: { front: 'assets/images/polo-forget.png', back: 'assets/images/polo-burgundy.png', right: 'assets/images/polo-forget.png', left: 'assets/images/polo-forget.png' },
              customerFeedback: '',
              isFinal: false
            }
          ],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Khách gửi yêu cầu thiết kế', time: '2026-09-24T09:00:00Z', note: 'SL: 20 áo polo.' },
            { status: 'CHO_THANH_TOAN_COC', label: 'Đã lập báo giá và đặt cọc', time: '2026-09-24T14:00:00Z', note: 'Đã thanh toán cọc 1.366.500đ.' },
            { status: 'CHO_DUYET_MAU', label: 'Nhân viên đã gửi mẫu v2', time: '2026-09-26T16:40:00Z', note: 'Chờ khách hàng xem và xác nhận duyệt.' }
          ],
          cancelRequest: null,
          reviewed: false,
          createdAt: '2026-09-24T09:00:00Z'
        },
        {
          id: 'DH0125',
          code: '#DH0125',
          customerId: 'KH01',
          customerName: 'Nguyễn Văn A',
          customerPhone: '0900100001',
          productId: 'TS02',
          productName: 'Áo đồng phục polo "CRIMSON"',
          productCategory: 'Áo polo',
          fabric: 'CVC 65/35',
          color: 'Trắng phối đỏ đô',
          printType: 'In nhiệt',
          printPosition: 'Mặt trước',
          sizes: { S: 3, M: 6, L: 4, XL: 2, '2XL': 0 },
          totalQty: 15,
          unitPrice: 199000,
          printFeePerUnit: 0,
          designFee: 0,
          shippingFee: 25000,
          shippingMethod: 'Giao hàng tiêu chuẩn',
          paymentMethod: 'Chuyển khoản ngân hàng',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 0,
          depositAmount: 0,
          depositPaid: false,
          remainingPaid: false,
          totalAmount: 0,
          dueDate: '2026-10-18',
          address: '123 Đường ABC, Phường DEF, TP.HCM',
          note: 'Cần báo giá gấp cho team marketing.',
          referenceImages: ['assets/images/polo-burgundy.png'],
          status: 'CHO_XAC_NHAN',
          progress: 0,
          qcStatus: 'PENDING',
          trackingCode: '',
          carrier: '',
          materialReserved: false,
          thieuVatTu: false,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Yêu cầu thiết kế mới gửi lên', time: '2026-09-27T07:45:00Z', note: 'Chờ Nhân viên lập báo giá và hóa đơn cọc.' }
          ],
          cancelRequest: null,
          reviewed: false,
          createdAt: '2026-09-27T07:45:00Z'
        },
        {
          id: 'DH0126',
          code: '#DH0126',
          customerId: 'KH01',
          customerName: 'Nguyễn Văn A',
          customerPhone: '0900100001',
          productId: 'TS03',
          productName: 'Áo đồng phục polo "Together FOREVER"',
          productCategory: 'Áo polo',
          fabric: 'Cá sấu poly',
          color: 'Navy phối kem',
          printType: 'In lụa',
          printPosition: 'Mặt trước',
          sizes: { S: 5, M: 10, L: 10, XL: 5, '2XL': 0 },
          totalQty: 30,
          unitPrice: 215000,
          printFeePerUnit: 20000,
          designFee: 200000,
          shippingFee: 25000,
          shippingMethod: 'Giao hàng tiêu chuẩn',
          paymentMethod: 'Ví điện tử',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 30,
          depositAmount: 2182500,
          depositPaid: false,
          remainingPaid: false,
          totalAmount: 7275000,
          dueDate: '2026-10-20',
          address: '123 Đường ABC, Phường DEF, TP.HCM',
          note: 'Áo kỷ niệm 5 năm ra trường.',
          referenceImages: ['assets/images/polo-forever.png'],
          status: 'CHO_THANH_TOAN_COC',
          progress: 0,
          qcStatus: 'PENDING',
          trackingCode: '',
          carrier: '',
          materialReserved: false,
          thieuVatTu: false,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Khách gửi yêu cầu thiết kế', time: '2026-09-26T09:00:00Z', note: '' },
            { status: 'CHO_THANH_TOAN_COC', label: 'Nhân viên đã gửi báo giá và hóa đơn cọc 30%', time: '2026-09-26T15:30:00Z', note: 'Chờ khách thanh toán cọc 2.182.500đ để bắt đầu vẽ mẫu.' }
          ],
          cancelRequest: null,
          reviewed: false,
          createdAt: '2026-09-26T09:00:00Z'
        },
        {
          id: 'DH0127',
          code: '#DH0127',
          customerId: 'KH01',
          customerName: 'Nguyễn Văn A',
          customerPhone: '0900100001',
          productId: 'TS05',
          productName: 'Áo đồng phục polo "A1 SWEET"',
          productCategory: 'Áo polo',
          fabric: 'Cotton 100%',
          color: 'Hồng pastel phối trắng',
          printType: 'In nhiệt',
          printPosition: 'Mặt trước',
          sizes: { S: 2, M: 4, L: 3, XL: 1, '2XL': 0 },
          totalQty: 10,
          unitPrice: 199000,
          printFeePerUnit: 35000,
          designFee: 100000,
          shippingFee: 25000,
          shippingMethod: 'Giao hàng tiêu chuẩn',
          paymentMethod: 'Chuyển khoản ngân hàng',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 30,
          depositAmount: 739500,
          depositPaid: true,
          remainingPaid: true,
          totalAmount: 2465000,
          dueDate: '2026-09-22',
          address: '123 Đường ABC, Phường DEF, TP.HCM',
          note: 'Đã nhận đủ hàng và hài lòng.',
          referenceImages: ['assets/images/polo-pink.png'],
          status: 'HOAN_TAT',
          progress: 100,
          qcStatus: 'PASS',
          trackingCode: 'GHN8829103',
          carrier: 'GHN',
          materialReserved: true,
          thieuVatTu: false,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [
            {
              version: 1,
              label: 'Phiên bản 1',
              createdAt: '2026-09-12T10:00:00Z',
              author: 'Lê Minh Tuấn',
              note: 'Thiết kế hoàn chỉnh A1 Sweet.',
              vectorFile: 'DH0127-final.ai',
              angles: { front: 'assets/images/polo-pink.png', back: 'assets/images/polo-pink.png', right: 'assets/images/polo-pink.png', left: 'assets/images/polo-pink.png' },
              customerFeedback: '',
              isFinal: true
            }
          ],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Tiếp nhận yêu cầu thiết kế', time: '2026-09-10T08:00:00Z', note: '' },
            { status: 'DA_DUYET_MAU', label: 'Đã duyệt mẫu v1', time: '2026-09-13T11:00:00Z', note: '' },
            { status: 'DANG_SAN_XUAT', label: 'Hoàn tất sản xuất và QC đạt', time: '2026-09-18T17:00:00Z', note: '' },
            { status: 'DANG_GIAO_HANG', label: 'Đã tạo vận đơn GHN8829103', time: '2026-09-19T09:00:00Z', note: '' },
            { status: 'HOAN_TAT', label: 'Giao hàng thành công', time: '2026-09-21T15:30:00Z', note: 'Đơn hàng hoàn tất.' }
          ],
          cancelRequest: null,
          reviewed: false,
          createdAt: '2026-09-10T08:00:00Z'
        },
        {
          id: 'DH0128',
          code: '#DH0128',
          customerId: 'KH02',
          customerName: 'Hoàng Việt Anh',
          customerPhone: '0912345678',
          productId: 'TS04',
          productName: 'Áo đồng phục polo "A3 CLASSIC"',
          productCategory: 'Áo polo',
          fabric: 'Cotton 100%',
          color: 'Kem phối xanh rêu',
          printType: 'In lụa',
          printPosition: 'Cả hai mặt',
          sizes: { S: 100, M: 200, L: 180, XL: 80, '2XL': 40 },
          totalQty: 600,
          unitPrice: 165000,
          printFeePerUnit: 12000,
          designFee: 0,
          shippingFee: 0,
          shippingMethod: 'Nhận tại cửa hàng',
          paymentMethod: 'Chuyển khoản ngân hàng',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 30,
          depositAmount: 31860000,
          depositPaid: true,
          remainingPaid: true,
          totalAmount: 106200000,
          dueDate: '2026-10-30',
          address: '45 Nguyễn Đình Chiểu, Quận 1, TP.HCM',
          note: 'Đơn hàng số lượng lớn cho trường học (cần nhập thêm vật liệu polo).',
          referenceImages: ['assets/images/polo-green.png'],
          status: 'CHO_SAN_XUAT',
          progress: 0,
          qcStatus: 'PENDING',
          trackingCode: '',
          carrier: '',
          materialReserved: false,
          thieuVatTu: true,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [
            {
              version: 1,
              label: 'Phiên bản 1',
              createdAt: '2026-09-22T14:00:00Z',
              author: 'Lê Minh Tuấn',
              note: 'Bản vẽ chuẩn logo A3.',
              vectorFile: 'DH0128-final.ai',
              angles: { front: 'assets/images/polo-green.png', back: 'assets/images/polo-green.png', right: 'assets/images/polo-green.png', left: 'assets/images/polo-green.png' },
              customerFeedback: '',
              isFinal: true
            }
          ],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Tiếp nhận đơn hàng lớn', time: '2026-09-20T09:00:00Z', note: '' },
            { status: 'DA_DUYET_MAU', label: 'Đã duyệt mẫu v1', time: '2026-09-23T10:00:00Z', note: '' },
            { status: 'CHO_SAN_XUAT', label: 'Tạm giữ chờ nhập kho vật liệu', time: '2026-09-27T08:00:00Z', note: 'Thiếu 480 sản phẩm #VT01. Đã tạo yêu cầu nhập vật liệu tự động.' }
          ],
          cancelRequest: null,
          reviewed: false,
          createdAt: '2026-09-20T09:00:00Z'
        },
        {
          id: 'DH0129',
          code: '#DH0129',
          customerId: 'KH02',
          customerName: 'Hoàng Việt Anh',
          customerPhone: '0912345678',
          productId: 'TS06',
          productName: 'Áo thun vải cotton đen',
          productCategory: 'Áo thun',
          fabric: 'Cotton 100%',
          color: 'Đen',
          printType: 'In nhiệt',
          printPosition: 'Mặt trước',
          sizes: { S: 2, M: 3, L: 2, XL: 1, '2XL': 0 },
          totalQty: 8,
          unitPrice: 199000,
          printFeePerUnit: 35000,
          designFee: 100000,
          shippingFee: 25000,
          shippingMethod: 'Giao hàng tiêu chuẩn',
          paymentMethod: 'Chuyển khoản ngân hàng',
          discountAmount: 0,
          voucherCode: '',
          depositPercent: 30,
          depositAmount: 599100,
          depositPaid: true,
          remainingPaid: false,
          totalAmount: 1997000,
          dueDate: '2026-10-10',
          address: '45 Nguyễn Đình Chiểu, Quận 1, TP.HCM',
          note: 'Đổi kế hoạch sự kiện nên xin hủy đơn.',
          referenceImages: ['assets/images/blank-tee-black.png'],
          status: 'CHO_DUYET_HUY',
          progress: 0,
          qcStatus: 'PENDING',
          trackingCode: '',
          carrier: '',
          materialReserved: false,
          thieuVatTu: false,
          assignedDesignerId: 'NV01',
          assignedDesignerName: 'Lê Minh Tuấn',
          versions: [],
          history: [
            { status: 'CHO_XAC_NHAN', label: 'Khách gửi yêu cầu', time: '2026-09-23T11:00:00Z', note: '' },
            { status: 'CHO_THIET_KE', label: 'Đã thanh toán cọc 599.100đ', time: '2026-09-24T09:00:00Z', note: '' },
            { status: 'CHO_DUYET_HUY', label: 'Khách yêu cầu hủy đơn', time: '2026-09-27T10:20:00Z', note: 'Lý do: Thay đổi lịch sự kiện công ty.' }
          ],
          cancelRequest: {
            reason: 'Thay đổi lịch sự kiện công ty, chưa thể tổ chức trong tháng 10.',
            requestedBy: 'Hoàng Việt Anh',
            requestedAt: '2026-09-27T10:20:00Z',
            refundPercent: 80,
            refundAmount: 479280,
            salesProposed: false,
            adminStatus: 'PENDING'
          },
          reviewed: false,
          createdAt: '2026-09-23T11:00:00Z'
        }
      ],

      payments: [
        { id: 'PAY01', invoiceCode: 'HD-C-0123', orderId: 'DH0123', orderCode: '#DH0123', amount: 300000, type: 'Cọc thiết kế', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-20T12:00:00Z' },
        { id: 'PAY02', invoiceCode: 'HD-F-0123', orderId: 'DH0123', orderCode: '#DH0123', amount: 720000, type: 'Thanh toán còn lại', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-26T12:00:00Z' },
        { id: 'PAY03', invoiceCode: 'HD-C-0124', orderId: 'DH0124', orderCode: '#DH0124', amount: 1366500, type: 'Cọc thiết kế', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-24T14:00:00Z' },
        { id: 'PAY04', invoiceCode: 'HD-C-0127', orderId: 'DH0127', orderCode: '#DH0127', amount: 739500, type: 'Cọc thiết kế', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-11T10:00:00Z' },
        { id: 'PAY05', invoiceCode: 'HD-F-0127', orderId: 'DH0127', orderCode: '#DH0127', amount: 1525500, type: 'Thanh toán còn lại', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-14T10:00:00Z' },
        { id: 'PAY06', invoiceCode: 'HD-C-0128', orderId: 'DH0128', orderCode: '#DH0128', amount: 31860000, type: 'Cọc thiết kế', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-21T09:00:00Z' },
        { id: 'PAY07', invoiceCode: 'HD-C-0129', orderId: 'DH0129', orderCode: '#DH0129', amount: 599100, type: 'Cọc thiết kế', method: 'Chuyển khoản ngân hàng', status: 'PAID', createdAt: '2026-09-24T09:00:00Z' }
      ],

      incidents: [
        {
          id: 'INC01',
          orderId: 'DH0127',
          orderCode: '#DH0127',
          reporter: 'Lê Minh Tuấn',
          errorType: 'Lệch màu nhẹ',
          defectQty: 1,
          description: 'Phát hiện 1 áo size M bị lệch tông màu hồng nhạt khi ép nhiệt lần 1.',
          status: 'RESOLVED',
          resolution: 'Đã tự động xuất bù 1 sản phẩm và in lại đạt chuẩn QC.',
          createdAt: '2026-09-17T14:00:00Z'
        }
      ],

      notifications: [
        { id: 'NT1', role: 'CUSTOMER', userId: 'KH01', category: 'order', title: 'Đơn hàng #DH0123 đang sản xuất', body: 'Xưởng đã xuất kho vật liệu và đạt 70% tiến độ in ấn.', time: '2026-09-27T08:30:00Z', read: false },
        { id: 'NT2', role: 'CUSTOMER', userId: 'KH01', category: 'order', title: 'Mẫu thiết kế #DH0124 đã sẵn sàng', body: 'Nhân viên đã gửi Phiên bản 2. Vui lòng xem và xác nhận duyệt.', time: '2026-09-26T16:40:00Z', read: false },
        { id: 'NT4', role: 'STAFF', userId: null, category: 'order', title: 'Yêu cầu báo giá mới #DH0125', body: 'Khách hàng Nguyễn Văn A vừa gửi yêu cầu 15 áo polo "CRIMSON".', time: '2026-09-27T07:45:00Z', read: false },
        { id: 'NT5', role: 'STAFF', userId: null, category: 'order', title: 'Yêu cầu hủy đơn #DH0129', body: 'Khách hàng Hoàng Việt Anh đề nghị hủy đơn và hoàn tiền cọc.', time: '2026-09-27T10:20:00Z', read: false },
        { id: 'NT6', role: 'STAFF', userId: null, category: 'order', title: 'Đợi duyệt mẫu #DH0124', body: 'Phiên bản 2 của đơn #DH0124 đang chờ khách phản hồi.', time: '2026-09-26T16:40:00Z', read: false },
        { id: 'NT7', role: 'STAFF', userId: null, category: 'system', title: 'Cảnh báo thiếu vật liệu #VT01', body: 'Đơn #DH0128 cần 600 áo polo vải cotton nhưng kho chỉ còn 120 áo.', time: '2026-09-27T08:00:00Z', read: false },
        { id: 'NT8', role: 'ADMIN', userId: null, category: 'system', title: 'Cảnh báo kho và đơn hủy', body: 'Có 2 vật liệu chạm ngưỡng tối thiểu và 1 yêu cầu hủy đơn chờ phê duyệt.', time: '2026-09-27T10:25:00Z', read: false }
      ],

      auditLogs: [
        { id: 'AUD1', actor: 'Hệ thống', action: 'Khởi tạo dữ liệu', target: 'DesInk DB', detail: 'Nạp dữ liệu mẫu 3 vai trò (Khách hàng, Nhân viên, Quản lý) và 7 đơn hàng.', time: '2026-09-27T07:00:00Z' },
        { id: 'AUD2', actor: 'Lê Minh Tuấn', action: 'Xuất kho sản xuất', target: '#DH0123', detail: 'Xuất 5 áo thun đen #VT02 và 0.08L mực #VT04.', time: '2026-09-27T08:30:00Z' }
      ],

      contactMessages: [],
      pendingOtp: null // { purpose, target, code, expiresAt, resendAt, attempts, payload }
    };
  }

  const DEMO_USER_IDS = new Set(['KH01', 'KH02', 'NV00', 'NV01']);
  const LEGACY_DEMO_STAFF_DROP = new Set(['NV02', 'NV03']);
  const LEGACY_STAFF_ROLES = new Set(['SALES', 'DESIGNER', 'PRODUCE']);
  const DEMO_ORDER_IDS = new Set(['DH0123', 'DH0124', 'DH0125', 'DH0126', 'DH0127', 'DH0128', 'DH0129']);
  const DEMO_PAYMENT_IDS = new Set(['PAY01', 'PAY02', 'PAY03', 'PAY04', 'PAY05', 'PAY06', 'PAY07']);
  const DEMO_INCIDENT_IDS = new Set(['INC01']);
  const DEMO_REVIEW_IDS = new Set(['REV01', 'REV02']);
  const DEMO_NOTIF_IDS = new Set(['NT1', 'NT2', 'NT4', 'NT5', 'NT6', 'NT7', 'NT8']);
  const DEMO_RESTOCK_IDS = new Set(['RS01', 'RS02']);
  const DEMO_INVLOG_IDS = new Set(['LOG1', 'LOG2']);
  const DEMO_AUDIT_IDS = new Set(['AUD1', 'AUD2']);

  function markDemoFlags(data) {
    if (!data) return data;
    (data.products || []).forEach((p) => {
      if (p.category === 'Áo thiết kế theo yêu cầu') {
        const isPolo = p.id === 'TS09' || String(p.name || '').toLowerCase().includes('polo');
        p.category = isPolo ? 'Áo polo' : 'Áo thun';
      }
      if (p.name) p.name = String(p.name).replace(/\s*\(Phôi\)/gi, '');
      if (p.description) p.description = String(p.description).replace(/Phôi áo/g, 'Sản phẩm').replace(/phôi áo/g, 'sản phẩm');
    });
    (data.materials || []).forEach((m) => {
      if (m.type === 'Phôi áo') m.type = 'Sản phẩm';
      if (m.name === 'Áo thun phôi PE trắng') m.name = 'Áo thun PE trắng';
    });
    (data.inventoryLogs || []).forEach((l) => {
      if (l.staffName === 'Phạm Hoàng Nam') l.staffName = 'Lê Minh Tuấn';
      if (l.note) l.note = String(l.note).replace(/Xuất phôi/g, 'Xuất vật liệu').replace(/vật tư/g, 'vật liệu');
    });
    (data.incidents || []).forEach((inc) => {
      if (inc.reporter === 'Phạm Hoàng Nam') inc.reporter = 'Lê Minh Tuấn';
      if (inc.resolution) inc.resolution = String(inc.resolution).replace(/phôi áo/g, 'sản phẩm').replace(/phôi/g, 'vật liệu');
    });
    (data.orders || []).forEach((o) => {
      if (o.productName) o.productName = String(o.productName).replace(/\s*\(Phôi\)/gi, '');
      if (o.assignedDesignerName === 'Trần Thị B') o.assignedDesignerName = 'Lê Minh Tuấn';
      if (o.note) o.note = String(o.note).replace(/phôi polo/g, 'vật liệu polo').replace(/phôi áo/g, 'sản phẩm');
      (o.versions || []).forEach((v) => {
        if (v.author === 'Trần Thị B') v.author = 'Lê Minh Tuấn';
      });
      (o.history || []).forEach((h) => {
        if (h.label) {
          h.label = String(h.label)
            .replace(/Sales/g, 'Nhân viên')
            .replace(/Designer/g, 'Nhân viên')
            .replace(/Admin/g, 'Quản lý')
            .replace(/vật tư/g, 'vật liệu')
            .replace(/phôi áo/g, 'sản phẩm')
            .replace(/ & /g, ' và ');
        }
        if (h.note) {
          h.note = String(h.note)
            .replace(/Sales/g, 'Nhân viên')
            .replace(/Designer/g, 'Nhân viên')
            .replace(/Admin/g, 'Quản lý')
            .replace(/vật tư/g, 'vật liệu')
            .replace(/áo phôi/g, 'sản phẩm')
            .replace(/phôi áo/g, 'sản phẩm')
            .replace(/phôi/g, 'vật liệu')
            .replace(/ & /g, ' và ');
        }
      });
    });
    if (Array.isArray(data.notifications)) {
      data.notifications = data.notifications.filter(
        (n) => n.id !== 'NT3' && !/DESINK10|mã giảm giá|voucher/i.test(String(n.title || '') + ' ' + String(n.body || ''))
      );
      data.notifications.forEach((n) => {
        if (n.title) n.title = String(n.title).replace(/nguyên vật liệu/gi, 'vật liệu').replace(/vật tư/gi, 'vật liệu');
        if (n.body) n.body = String(n.body).replace(/nguyên vật liệu/gi, 'vật liệu').replace(/vật tư/gi, 'vật liệu');
      });
    }
    if (Array.isArray(data.users)) {
      data.users.forEach((u) => {
        if (typeof u.isDemo !== 'boolean') {
          u.isDemo = DEMO_USER_IDS.has(u.id) || LEGACY_DEMO_STAFF_DROP.has(u.id);
        }
      });
      // Gộp các tài khoản demo nhân viên cũ (NV01/NV02/NV03) thành duy nhất 1 tài khoản demo Nhân viên NV01
      data.users = data.users.filter((u) => !(u.isDemo && LEGACY_DEMO_STAFF_DROP.has(u.id)));
      data.users.forEach((u) => {
        if (LEGACY_STAFF_ROLES.has(u.role)) {
          u.role = 'STAFF';
          u.position = 'Nhân viên';
        }
        if (u.id === 'NV01' && u.isDemo) {
          u.code = '#NV01';
          u.name = 'Lê Minh Tuấn';
          u.email = 'staff@desink.vn';
          u.phone = '0900200001';
          u.role = 'STAFF';
          u.position = 'Nhân viên';
        }
        if (u.id === 'NV00' && u.isDemo) {
          u.position = 'Quản lý';
        }
      });
      // Đảm bảo vẫn tồn tại NV01 demo nếu dữ liệu cũ chỉ còn NV02/NV03
      if (!data.users.some((u) => u.role === 'STAFF' && u.isDemo)) {
        const adminDemo = data.users.find((u) => u.id === 'NV00');
        data.users.push({
          id: 'NV01',
          code: '#NV01',
          name: 'Lê Minh Tuấn',
          email: 'staff@desink.vn',
          phone: '0900200001',
          passwordHash: adminDemo ? adminDemo.passwordHash : hashPw('Desink@123'),
          role: 'STAFF',
          isDemo: true,
          status: 'ACTIVE',
          position: 'Nhân viên',
          failedLoginCount: 0,
          lockedUntil: null,
          createdAt: '2026-05-01T08:00:00Z',
          addresses: []
        });
      }
    }
    if (Array.isArray(data.notifications)) {
      data.notifications.forEach((n) => {
        if (LEGACY_STAFF_ROLES.has(n.role)) n.role = 'STAFF';
      });
    }
    (data.orders || []).forEach((o) => {
      if (typeof o.isDemoData !== 'boolean') o.isDemoData = DEMO_ORDER_IDS.has(o.id);
    });
    (data.payments || []).forEach((p) => {
      if (typeof p.isDemoData !== 'boolean') p.isDemoData = DEMO_PAYMENT_IDS.has(p.id);
    });
    (data.incidents || []).forEach((i) => {
      if (typeof i.isDemoData !== 'boolean') i.isDemoData = DEMO_INCIDENT_IDS.has(i.id);
    });
    delete data.vouchers;
    delete data.reviews;
    (data.notifications || []).forEach((n) => {
      if (typeof n.isDemoData !== 'boolean') n.isDemoData = DEMO_NOTIF_IDS.has(n.id);
    });
    (data.restockRequests || []).forEach((r) => {
      if (typeof r.isDemoData !== 'boolean') r.isDemoData = DEMO_RESTOCK_IDS.has(r.id);
    });
    (data.inventoryLogs || []).forEach((l) => {
      if (typeof l.isDemoData !== 'boolean') l.isDemoData = DEMO_INVLOG_IDS.has(l.id);
    });
    (data.auditLogs || []).forEach((a) => {
      if (typeof a.isDemoData !== 'boolean') a.isDemoData = DEMO_AUDIT_IDS.has(a.id);
    });
    return data;
  }

  function sweepExpiredQuotes(targetDb) {
    if (!targetDb || !Array.isArray(targetDb.orders)) return false;
    const nowMs = Date.now();
    const limitMs = 48 * 3600 * 1000;
    let changed = false;
    targetDb.orders.forEach((o) => {
      if (!o || o.isDemoData) return;
      if (o.status !== 'CHO_THANH_TOAN_COC' || o.depositPaid || !o.quotedAt) return;
      const quotedMs = Date.parse(o.quotedAt);
      if (Number.isNaN(quotedMs) || (nowMs - quotedMs) <= limitMs) return;
      o.status = 'DA_HUY';
      o.history = Array.isArray(o.history) ? o.history : [];
      o.history.push({
        status: 'DA_HUY',
        label: 'Tự động hủy do quá hạn 48 giờ thanh toán cọc',
        time: nowISO(),
        note: `Báo giá ${o.quoteCode || o.code} đã quá thời hạn 48 giờ nhưng chưa nhận được tiền đặt cọc.`
      });
      if (Array.isArray(targetDb.notifications)) {
        targetDb.notifications.unshift({
          id: uid('NT'),
          role: 'CUSTOMER',
          userId: o.customerId || null,
          category: 'order',
          title: `Đơn ${o.code} tự động hủy (quá hạn 48h)`,
          body: 'Đã quá 48 giờ kể từ khi lập báo giá mà chưa thanh toán tiền cọc.',
          time: nowISO(),
          read: false,
          isDemoData: false
        });
        targetDb.notifications.unshift({
          id: uid('NT'),
          role: 'STAFF',
          userId: null,
          category: 'order',
          title: `Đơn ${o.code} quá hạn cọc 48h`,
          body: 'Hệ thống đã tự động hủy đơn chờ cọc quá hạn 48 giờ.',
          time: nowISO(),
          read: false,
          isDemoData: false
        });
      }
      if (Array.isArray(targetDb.auditLogs)) {
        targetDb.auditLogs.unshift({
          id: uid('AUD'),
          actor: 'Hệ thống',
          action: 'Tự động hủy quá hạn 48h',
          target: o.code,
          detail: `Quá hạn thanh toán cọc 48 giờ kể từ ${o.quotedAt}.`,
          time: nowISO(),
          isDemoData: false
        });
      }
      changed = true;
    });
    return changed;
  }

  function isOrderOverdue(order) {
    if (!order || !order.dueDate) return false;
    if (['HOAN_TAT', 'DA_HUY'].includes(order.status)) return false;
    return String(order.dueDate).slice(0, 10) < nowISO().slice(0, 10);
  }

  let db = loadDb();

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.orders)) {
          const normalized = markDemoFlags(parsed);
          if (sweepExpiredQuotes(normalized)) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); } catch (e) {}
          }
          return normalized;
        }
      }
    } catch (e) {
      console.warn('Resetting corrupted storage', e);
    }
    const seed = markDemoFlags(buildSeedData());
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch (e) {}
    return seed;
  }

  function persistLocalMirror() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Failed to save db to localStorage', e);
    }
  }

  function pushStateToServer(eventLabel) {
    if (!isServerMode) return Promise.resolve();
    const label = String(eventLabel || lastSavedLabel || 'Cập nhật dữ liệu').trim();
    const payload = JSON.stringify({
      db,
      clientId: CLIENT_ID,
      eventLabel: label
    });
    pushQueue = pushQueue.then(async () => {
      try {
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.version === 'number') {
            localVersion = Math.max(localVersion, data.version);
          }
          setRealtimeStatus('connected');
        }
      } catch (err) {
        console.warn('[DesInk Realtime] Push failed:', err);
        setRealtimeStatus('reconnecting');
      }
    });
    return pushQueue;
  }

  function saveDb(eventLabel) {
    if (eventLabel) lastSavedLabel = eventLabel;
    persistLocalMirror();
    if (isServerMode) {
      pushStateToServer(eventLabel || lastSavedLabel);
    }
  }

  async function pullStateFromServer(eventLabel, shouldNotify) {
    if (!isServerMode) return false;
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return false;
      const data = await res.json();
      if (data && data.db && typeof data.version === 'number' && data.version >= localVersion) {
        const changed = data.version > localVersion;
        localVersion = data.version;
        db = markDemoFlags(data.db);
        persistLocalMirror();
        if (changed && shouldNotify && typeof remoteUpdateHandler === 'function') {
          remoteUpdateHandler(eventLabel || 'Đồng bộ dữ liệu realtime');
        }
        return changed;
      }
    } catch (err) {
      console.warn('[DesInk Realtime] Pull failed:', err);
      setRealtimeStatus('reconnecting');
    }
    return false;
  }

  function connectSSE() {
    const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!isServerMode || !isLocalHost || !('EventSource' in window)) return;
    if (eventSource) {
      try { eventSource.close(); } catch (e) {}
      eventSource = null;
    }
    try {
      const es = new EventSource('/api/events');
      eventSource = es;

      es.addEventListener('connected', (e) => {
        setRealtimeStatus('connected');
        try {
          const info = JSON.parse(e.data || '{}');
          if (typeof info.version === 'number' && info.version > localVersion) {
            pullStateFromServer('Đồng bộ dữ liệu mới nhất', true);
          }
        } catch (err) {}
      });

      es.addEventListener('state_update', (e) => {
        setRealtimeStatus('connected');
        try {
          const info = JSON.parse(e.data || '{}');
          if (typeof info.version === 'number' && info.version > localVersion) {
            if (info.clientId === CLIENT_ID) {
              localVersion = info.version;
              return;
            }
            pullStateFromServer(info.eventLabel || 'Cập nhật mới từ hệ thống', true);
          }
        } catch (err) {}
      });

      es.onerror = () => {
        setRealtimeStatus('reconnecting');
      };
    } catch (err) {
      setRealtimeStatus('reconnecting');
    }
  }

  async function initRealtime(onRemoteUpdate, onStatusChange) {
    remoteUpdateHandler = onRemoteUpdate || null;
    statusChangeHandler = onStatusChange || null;
    if (!isServerMode) {
      setRealtimeStatus('local');
      return;
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 3000) : null;
    try {
      const res = await fetch('/api/state', {
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      });
      if (timeoutId) clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && data.db && data.version > 0) {
          localVersion = data.version;
          db = markDemoFlags(data.db);
          persistLocalMirror();
        } else {
          // Server trống -> đẩy dữ liệu khởi tạo (giữ cả tài khoản đã tạo trên localStorage nếu có)
          await pushStateToServer('Khởi tạo dữ liệu máy chủ DesInk');
        }
        setRealtimeStatus('connected');
      }
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      console.warn('[DesInk Realtime] Initial sync timeout/offline, using local fallback.');
      setRealtimeStatus('reconnecting');
    }

    connectSSE();

    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      try {
        const res = await fetch('/api/version', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        setRealtimeStatus('connected');
        if (data && typeof data.version === 'number' && data.version > localVersion) {
          if (data.clientId && data.clientId === CLIENT_ID) {
            localVersion = data.version;
            return;
          }
          await pullStateFromServer(data.eventLabel || 'Đồng bộ dữ liệu realtime', true);
        }
      } catch (err) {
        setRealtimeStatus('reconnecting');
      }
    }, 2500);
  }

  function reloadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.orders)) {
          db = markDemoFlags(parsed);
          return true;
        }
      }
    } catch (e) {
      console.warn('Failed to reload db from storage', e);
    }
    return false;
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(getSessionKey());
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(userId) {
    const key = getSessionKey();
    if (!userId) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify({ userId, portal: getPortal(), loginAt: nowISO() }));
    }
  }

  function getCurrentUser() {
    const sess = getSession();
    if (!sess) return null;
    const u = db.users.find((x) => x.id === sess.userId);
    if (!u || u.status === 'LOCKED' || !isRoleAllowedInPortal(u.role, getPortal())) {
      setSession(null);
      return null;
    }
    return u;
  }

  function pushNotification(role, title, body, category, userId, isDemoData) {
    db.notifications.unshift({
      id: uid('NT'),
      role: role || 'CUSTOMER',
      userId: userId || null,
      category: category || 'order',
      title,
      body,
      time: nowISO(),
      read: false,
      isDemoData: !!isDemoData
    });
  }

  function logAudit(actor, action, target, detail, isDemoData) {
    db.auditLogs.unshift({
      id: uid('AUD'),
      actor: actor || 'Hệ thống',
      action,
      target,
      detail,
      time: nowISO(),
      isDemoData: !!isDemoData
    });
  }

  function getPrintFeePerUnit(printType, qty) {
    const q = Math.max(1, Number(qty) || 1);
    const rule = db.pricingRules.find(
      (r) => r.printType === printType && q >= r.minQty && q <= r.maxQty
    );
    if (rule) return rule.unitPrintFee;
    const fallback = db.pricingRules.find((r) => r.printType === printType);
    return fallback ? fallback.unitPrintFee : 25000;
  }

  function calculateOrderTotals(opts) {
    const qty = Math.max(0, Number(opts.qty) || 0);
    const unitPrice = Math.max(0, Number(opts.unitPrice) || 0);
    const printFeePerUnit = opts.printFeePerUnit != null ? Number(opts.printFeePerUnit) : getPrintFeePerUnit(opts.printType, qty);
    const designFee = Math.max(0, Number(opts.designFee) || 0);
    const shippingFee = Math.max(0, Number(opts.shippingFee) || 0);
    const depositPaidAmount = Math.max(0, Number(opts.depositPaidAmount) || 0);

    const blankTotal = qty * unitPrice;
    const printTotal = qty * printFeePerUnit;
    const subtotal = blankTotal + printTotal + designFee;

    const discountAmount = 0;
    const voucherError = '';
    const totalAmount = Math.max(0, subtotal + shippingFee);
    const remainingAmount = Math.max(0, totalAmount - depositPaidAmount);

    return {
      qty,
      blankTotal,
      printFeePerUnit,
      printTotal,
      designFee,
      subtotal,
      shippingFee,
      discountAmount,
      voucherCode: '',
      voucherError,
      totalAmount,
      depositPaidAmount,
      remainingAmount
    };
  }

  function findMaterialForOrder(order) {
    const prod = db.products.find((p) => p.id === order.productId);
    if (prod && prod.materialId) {
      const m = db.materials.find((x) => x.id === prod.materialId);
      if (m) return m;
    }
    if ((order.productCategory || '').toLowerCase().includes('polo') || (order.productName || '').toLowerCase().includes('polo')) {
      return db.materials.find((m) => m.id === 'VT01') || db.materials[0];
    }
    return db.materials.find((m) => m.id === 'VT02') || db.materials[0];
  }

  function upsertRestockRequest(material, deficitQty, orderCode) {
    let req = db.restockRequests.find((r) => r.materialId === material.id);
    if (!req) {
      req = {
        id: uid('RS'),
        materialId: material.id,
        materialCode: material.code,
        materialName: material.name,
        neededQty: Math.ceil(deficitQty),
        orderCodes: orderCode ? [orderCode] : [],
        createdAt: nowISO()
      };
      db.restockRequests.unshift(req);
    } else {
      req.neededQty = Math.max(req.neededQty, Math.ceil(deficitQty));
      if (orderCode && !req.orderCodes.includes(orderCode)) {
        req.orderCodes.push(orderCode);
      }
    }
  }

  function checkAndReserveMaterialsForOrder(order, actorName, autoDeduct) {
    const shirtMat = findMaterialForOrder(order);
    const inkMat = db.materials.find((m) => m.id === 'VT04');
    const needShirts = order.totalQty;
    const needInk = Number((order.totalQty * INK_PER_SHIRT_LITER).toFixed(2));

    let missing = false;
    if (shirtMat && shirtMat.stock < needShirts) {
      missing = true;
      upsertRestockRequest(shirtMat, needShirts - shirtMat.stock, order.code);
    }
    if (inkMat && inkMat.stock < needInk) {
      missing = true;
      upsertRestockRequest(inkMat, needInk - inkMat.stock, order.code);
    }

    order.thieuVatTu = missing;
    if (missing) {
      pushNotification(
        'STAFF',
        `Cảnh báo thiếu vật liệu cho ${order.code}`,
        `Đơn ${order.code} cần ${needShirts} ${shirtMat.name} và ${needInk}L mực. Vui lòng nhập kho!`,
        'system'
      );
      pushNotification(
        'ADMIN',
        `Tạm giữ sản xuất ${order.code}`,
        `Đơn bị tạm giữ do thiếu vật liệu trong kho.`,
        'system'
      );
      saveDb();
      return { ok: false, missing: true, message: `Thiếu vật liệu (${shirtMat.name}: cần ${needShirts}, tồn ${shirtMat.stock}). Đã tạo yêu cầu nhập kho tự động!` };
    }

    if (autoDeduct && !order.materialReserved) {
      shirtMat.stock = Math.max(0, shirtMat.stock - needShirts);
      db.inventoryLogs.unshift({
        id: uid('LOG'),
        materialId: shirtMat.id,
        materialName: shirtMat.name,
        type: 'Xuất kho',
        qty: needShirts,
        supplier: `Đơn ${order.code}`,
        staffName: actorName || 'Hệ thống',
        note: `Xuất sản phẩm tự động cho đơn ${order.code}`,
        createdAt: nowISO()
      });
      if (inkMat) {
        inkMat.stock = Math.max(0, Number((inkMat.stock - needInk).toFixed(2)));
        db.inventoryLogs.unshift({
          id: uid('LOG'),
          materialId: inkMat.id,
          materialName: inkMat.name,
          type: 'Xuất kho',
          qty: needInk,
          supplier: `Đơn ${order.code}`,
          staffName: actorName || 'Hệ thống',
          note: `Xuất mực ước tính cho ${needShirts} áo`,
          createdAt: nowISO()
        });
      }
      order.materialReserved = true;

      if (shirtMat.stock <= shirtMat.minThreshold) {
        pushNotification('STAFF', `Vật liệu ${shirtMat.code} sắp hết`, `Tồn kho ${shirtMat.name} còn ${shirtMat.stock} ${shirtMat.unit} (tối thiểu ${shirtMat.minThreshold}).`, 'system');
        pushNotification('ADMIN', `Cảnh báo tồn kho ${shirtMat.code}`, `${shirtMat.name} dưới ngưỡng tối thiểu (${shirtMat.stock}/${shirtMat.minThreshold}).`, 'system');
      }
      if (inkMat && inkMat.stock <= inkMat.minThreshold) {
        pushNotification('STAFF', `Vật liệu ${inkMat.code} sắp hết`, `Tồn kho ${inkMat.name} còn ${inkMat.stock} ${inkMat.unit}.`, 'system');
      }
    }

    saveDb();
    return { ok: true, missing: false };
  }

  function reconcileWaitingOrdersAfterImport(materialId) {
    const mat = db.materials.find((m) => m.id === materialId);
    if (!mat) return [];
    const unlockedCodes = [];
    db.orders.forEach((o) => {
      if (o.status === 'CHO_SAN_XUAT' && o.thieuVatTu) {
        const sMat = findMaterialForOrder(o);
        const inkMat = db.materials.find((m) => m.id === 'VT04');
        const needInk = Number((o.totalQty * INK_PER_SHIRT_LITER).toFixed(2));
        if (sMat.stock >= o.totalQty && (!inkMat || inkMat.stock >= needInk)) {
          o.thieuVatTu = false;
          o.history.push({
            status: 'CHO_SAN_XUAT',
            label: 'Đã đủ vật liệu sản xuất',
            time: nowISO(),
            note: `Sau khi nhập ${mat.name}, đơn đã sẵn sàng bấm Bắt đầu sản xuất.`
          });
          unlockedCodes.push(o.code);
        }
      }
    });

    // Cập nhật / xóa restockRequest nếu đã đủ
    db.restockRequests = db.restockRequests.filter((req) => {
      if (req.materialId !== materialId) return true;
      const relatedShort = db.orders.some(
        (o) => o.status === 'CHO_SAN_XUAT' && o.thieuVatTu && findMaterialForOrder(o).id === materialId
      );
      if (relatedShort) {
        const maxNeed = db.orders
          .filter((o) => o.status === 'CHO_SAN_XUAT' && o.thieuVatTu && findMaterialForOrder(o).id === materialId)
          .reduce((s, o) => s + o.totalQty, 0);
        req.neededQty = Math.max(0, maxNeed - mat.stock);
        return req.neededQty > 0;
      }
      return mat.stock <= mat.minThreshold && req.orderCodes.length === 0;
    });

    if (unlockedCodes.length) {
      pushNotification('STAFF', `Đã đủ vật liệu cho ${unlockedCodes.join(', ')}`, `Các đơn hàng chờ đã được mở khóa sẵn sàng sản xuất.`, 'system');
    }
    return unlockedCodes;
  }

  // --- Auth & OTP Actions (Phân hệ 1) ---
  function login(identifier, password) {
    reloadFromStorage();
    const id = String(identifier || '').trim();
    const idLower = id.toLowerCase();
    const idPhone = normalizePhone(id);
    const idCode = id.replace(/^#/, '').toUpperCase();
    const portal = getPortal();
    const user =
      (idPhone && db.users.find((u) => normalizePhone(u.phone) === idPhone)) ||
      (idLower && db.users.find((u) => u.email && normalizeEmail(u.email) === idLower)) ||
      (idCode && db.users.find((u) => u.role !== 'CUSTOMER' && u.code && String(u.code).replace(/^#/, '').toUpperCase() === idCode));
    if (!user) {
      return {
        ok: false,
        error: portal === 'STAFF'
          ? 'Thông tin đăng nhập không chính xác. Vui lòng kiểm tra lại số điện thoại hoặc mã nhân viên/quản lý.'
          : 'Thông tin đăng nhập không chính xác. Vui lòng kiểm tra lại số điện thoại đã đăng ký.'
      };
    }
    if (user.status === 'LOCKED') {
      if (user.lockedUntil && Date.now() > new Date(user.lockedUntil).getTime()) {
        user.status = 'ACTIVE';
        user.failedLoginCount = 0;
        user.lockedUntil = null;
        saveDb();
      } else {
        return { ok: false, error: user.lockedUntil ? 'Tài khoản tạm bị khóa 3 phút do nhập sai mật khẩu quá 5 lần.' : 'Tài khoản của bạn đã bị Quản lý khóa.' };
      }
    }
    if (user.passwordHash !== hashPw(password)) {
      user.failedLoginCount = (user.failedLoginCount || 0) + 1;
      if (user.failedLoginCount >= LOGIN_MAX_FAILS) {
        user.status = 'LOCKED';
        user.lockedUntil = new Date(Date.now() + LOGIN_LOCK_MS).toISOString();
        saveDb();
        return { ok: false, error: 'Bạn đã nhập sai 5 lần liên tiếp. Tài khoản bị khóa tạm trong 3 phút.' };
      }
      saveDb();
      return { ok: false, error: `Thông tin đăng nhập không chính xác. (Còn ${LOGIN_MAX_FAILS - user.failedLoginCount} lần thử)` };
    }
    user.failedLoginCount = 0;
    user.lockedUntil = null;
    saveDb();
    if (!isRoleAllowedInPortal(user.role, portal)) {
      return {
        ok: false,
        error: portal === 'CUSTOMER'
          ? 'Tài khoản nhân viên/quản trị không thể đăng nhập tại Cổng Khách hàng. Vui lòng truy cập Cổng Nội bộ (staff.html).'
          : 'Tài khoản Khách hàng không có quyền truy cập Hệ thống Nội bộ. Vui lòng đăng nhập tại Cổng Khách hàng (index.html).'
      };
    }
    setSession(user.id);
    return { ok: true, user };
  }

  function quickDemoLogin(role, specificUserId) {
    const portal = getPortal();
    if (!isRoleAllowedInPortal(role, portal)) {
      return {
        ok: false,
        error: portal === 'CUSTOMER'
          ? 'Không thể đăng nhập vai trò nội bộ tại Cổng Khách hàng.'
          : 'Không thể đăng nhập vai trò Khách hàng tại Hệ thống Nội bộ.'
      };
    }
    const user = specificUserId
      ? db.users.find((u) => u.id === specificUserId && u.role === role)
      : (db.users.find((u) => u.role === role && u.status === 'ACTIVE') || db.users.find((u) => u.role === role));
    if (!user) return { ok: false, error: 'Không tìm thấy tài khoản demo cho vai trò này.' };
    user.status = 'ACTIVE';
    user.failedLoginCount = 0;
    user.lockedUntil = null;
    saveDb();
    setSession(user.id);
    return { ok: true, user };
  }

  function logout() {
    setSession(null);
  }

  function issueOtp(purpose, target, payload) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const otp = {
      purpose,
      target,
      code,
      expiresAt: Date.now() + OTP_TTL_SECONDS * 1000,
      resendAt: Date.now() + OTP_RESEND_SECONDS * 1000,
      attempts: 0,
      payload: payload || {}
    };
    setPendingOtp(otp);
    return otp;
  }

  function startRegister(form) {
    reloadFromStorage();
    const portal = getPortal();
    if (portal === 'STAFF') {
      return { ok: false, error: 'Chức năng đăng ký tài khoản chỉ dành cho Khách hàng. Tài khoản Nhân viên do Quản lý cấp phát.' };
    }
    const name = String(form.name || '').trim();
    const phone = normalizePhone(form.phone);
    const password = String(form.password || '');
    const confirmPassword = String(form.confirmPassword || '');
    const role = 'CUSTOMER';

    if (!name) return { ok: false, error: 'Vui lòng nhập họ và tên.' };
    if (!validatePhone(phone)) return { ok: false, error: 'Số điện thoại phải gồm đúng 10 chữ số bắt đầu bằng 0.' };
    if (!validatePassword(password)) return { ok: false, error: 'Mật khẩu phải có ít nhất 8 ký tự.' };
    if (password !== confirmPassword) return { ok: false, error: 'Mật khẩu xác nhận không khớp.' };
    if (!form.agreeTerms) return { ok: false, error: 'Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.' };

    if (db.users.some((u) => normalizePhone(u.phone) === phone)) {
      return { ok: false, error: 'Số điện thoại này đã được đăng ký tài khoản. Vui lòng chuyển sang Đăng nhập hoặc dùng SĐT khác.' };
    }

    const email = '';
    const position = 'Khách hàng';
    const otp = issueOtp('REGISTER', phone, { name, email, phone, passwordHash: hashPw(password), role, position });
    return { ok: true, otp };
  }

  function startForgotPassword(identifier) {
    reloadFromStorage();
    const id = String(identifier || '').trim();
    const idPhone = normalizePhone(id);
    const idEmail = normalizeEmail(id);
    const idCode = id.replace(/^#/, '').toUpperCase();
    const portal = getPortal();
    const user =
      (idPhone && db.users.find((u) => normalizePhone(u.phone) === idPhone)) ||
      (idEmail && db.users.find((u) => u.email && normalizeEmail(u.email) === idEmail)) ||
      (idCode && db.users.find((u) => u.role !== 'CUSTOMER' && u.code && String(u.code).replace(/^#/, '').toUpperCase() === idCode));
    if (!user) {
      return {
        ok: false,
        error: portal === 'STAFF'
          ? 'Không tìm thấy tài khoản tương ứng với số điện thoại hoặc mã nhân viên/quản lý này.'
          : 'Không tìm thấy tài khoản tương ứng với số điện thoại này.'
      };
    }
    const otp = issueOtp('RESET', user.phone, { userId: user.id });
    return { ok: true, otp, user };
  }

  function resendOtp() {
    const pending = getPendingOtp();
    if (!pending) return { ok: false, error: 'Không có phiên OTP nào đang hoạt động.' };
    if (Date.now() < pending.resendAt) {
      const wait = Math.ceil((pending.resendAt - Date.now()) / 1000);
      return { ok: false, error: `Vui lòng đợi ${wait}s trước khi gửi lại OTP.` };
    }
    const { purpose, target, payload } = pending;
    const otp = issueOtp(purpose, target, payload);
    return { ok: true, otp };
  }

  function verifyOtp(inputCode) {
    const otp = getPendingOtp();
    if (!otp) return { ok: false, error: 'Phiên OTP không tồn tại. Vui lòng yêu cầu mã mới.' };
    if (Date.now() > otp.expiresAt) {
      setPendingOtp(null);
      return { ok: false, error: 'Mã OTP đã hết hạn (quá 3 phút). Vui lòng thực hiện lại.' };
    }
    if (String(inputCode).trim() !== otp.code) {
      otp.attempts += 1;
      if (otp.attempts >= OTP_MAX_ATTEMPTS) {
        setPendingOtp(null);
        return { ok: false, error: 'Bạn đã nhập sai OTP quá 5 lần. Mã đã bị hủy, vui lòng gửi lại.' };
      }
      setPendingOtp(otp);
      return { ok: false, error: `Mã OTP không chính xác. (Còn ${OTP_MAX_ATTEMPTS - otp.attempts} lần thử)` };
    }

    if (otp.purpose === 'REGISTER') {
      const p = otp.payload;
      const role = p.role || 'CUSTOMER';
      const isCust = role === 'CUSTOMER';
      const prefix = isCust ? 'KH' : 'NV';
      const count = db.users.filter((u) => (isCust ? u.role === 'CUSTOMER' : u.role !== 'CUSTOMER')).length + 1;
      const newUser = {
        id: uid(prefix),
        code: `#${prefix}${String(count).padStart(2, '0')}`,
        name: p.name,
        email: p.email,
        phone: p.phone,
        passwordHash: p.passwordHash,
        role,
        isDemo: false,
        status: 'ACTIVE',
        position: p.position || ROLE_LABELS[role] || 'Khách hàng',
        failedLoginCount: 0,
        lockedUntil: null,
        createdAt: nowISO(),
        addresses: []
      };
      db.users.push(newUser);
      logAudit(newUser.name, 'Đăng ký tài khoản mới', newUser.code, `Xác thực OTP thành công (${ROLE_LABELS[role]} - ${newUser.phone}).`, false);
      setPendingOtp(null);
      saveDb(`Tài khoản mới: ${newUser.name} (${ROLE_LABELS[role]})`);
      return { ok: true, purpose: 'REGISTER', user: newUser };
    }

    if (otp.purpose === 'RESET') {
      otp.verified = true;
      otp.resetExpiresAt = Date.now() + 10 * 60 * 1000;
      setPendingOtp(otp);
      return { ok: true, purpose: 'RESET', userId: otp.payload.userId };
    }

    return { ok: false, error: 'Loại OTP không hợp lệ.' };
  }

  function completePasswordReset(password, confirmPassword) {
    const otp = getPendingOtp();
    if (!otp || otp.purpose !== 'RESET' || !otp.verified || Date.now() > otp.resetExpiresAt) {
      return { ok: false, error: 'Phiên đặt lại mật khẩu đã hết hạn. Vui lòng thử lại.' };
    }
    if (!validatePassword(password)) return { ok: false, error: 'Mật khẩu mới tối thiểu 8 ký tự.' };
    if (password !== confirmPassword) return { ok: false, error: 'Mật khẩu xác nhận không khớp.' };
    const user = db.users.find((u) => u.id === otp.payload.userId);
    if (!user) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    user.passwordHash = hashPw(password);
    user.status = 'ACTIVE';
    user.failedLoginCount = 0;
    user.lockedUntil = null;
    setPendingOtp(null);
    logAudit(user.name, 'Đặt lại mật khẩu', user.code, 'Đã đổi mật khẩu qua xác thực OTP.', !!user.isDemo);
    saveDb(`Đặt lại mật khẩu: ${user.name}`);
    return { ok: true };
  }

  // --- Customer Profile ---
  function updateProfile(userId, data) {
    const u = db.users.find((x) => x.id === userId);
    if (!u) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    const phone = normalizePhone(data.phone);
    if (!String(data.name || '').trim()) return { ok: false, error: 'Họ tên không được để trống.' };
    if (!validatePhone(phone)) return { ok: false, error: 'Số điện thoại phải đủ 10 số.' };
    if (db.users.some((x) => x.id !== userId && normalizePhone(x.phone) === phone)) {
      return { ok: false, error: 'Số điện thoại đã được tài khoản khác sử dụng.' };
    }
    u.name = data.name.trim();
    u.phone = phone;
    // Nhân viên/Admin KHÔNG thể tự thay đổi email công vụ; Khách hàng bỏ dùng email.
    if (data.addressDetail !== undefined && u.role === 'CUSTOMER') {
      const detail = String(data.addressDetail || '').trim();
      if (detail) {
        if (u.addresses && u.addresses.length) {
          u.addresses[0].detail = detail;
          u.addresses[0].receiver = u.name;
          u.addresses[0].phone = u.phone;
        } else {
          u.addresses = [{ id: uid('ADDR'), receiver: u.name, phone: u.phone, detail, isDefault: true }];
        }
      }
    }
    saveDb(`Cập nhật hồ sơ ${u.name}`);
    return { ok: true, user: u };
  }

  function changePassword(userId, oldPw, newPw, confirmPw) {
    const u = db.users.find((x) => x.id === userId);
    if (!u) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    if (u.passwordHash !== hashPw(oldPw)) return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
    if (!validatePassword(newPw)) return { ok: false, error: 'Mật khẩu mới phải có ít nhất 8 ký tự.' };
    if (newPw !== confirmPw) return { ok: false, error: 'Mật khẩu xác nhận không khớp.' };
    u.passwordHash = hashPw(newPw);
    saveDb();
    return { ok: true };
  }

  // --- Order & Design Lifecycle ---
  function generateOrderCode() {
    let maxNum = 129;
    db.orders.forEach((o) => {
      const m = String(o.id).match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    });
    const next = String(maxNum + 1).padStart(4, '0');
    return { id: 'DH' + next, code: '#DH' + next };
  }

  function createDesignRequest(user, form) {
    const product = db.products.find((p) => p.id === form.productId && p.isActive !== false);
    if (!product) return { ok: false, error: 'Vui lòng chọn mẫu sản phẩm.' };
    const color = String(form.color || '').trim();
    if (!color) return { ok: false, error: 'Vui lòng chọn màu sắc yêu cầu.' };
    const sizes = form.sizes || { S: 0, M: 0, L: 0, XL: 0, '2XL': 0 };
    const totalQty = sumSizes(sizes);
    if (totalQty <= 0) return { ok: false, error: 'Vui lòng nhập ít nhất 1 áo trong bảng Size.' };
    const printType = String(form.printType || '').trim();
    if (!printType) return { ok: false, error: 'Vui lòng chọn kiểu in.' };
    const printPosition = String(form.printPosition || '').trim();
    if (!printPosition) return { ok: false, error: 'Vui lòng chọn vị trí in.' };
    const hasUploadedImg = Array.isArray(form.referenceImages) && form.referenceImages.length > 0;
    const hasNote = String(form.note || '').trim().length > 0;
    if (!hasUploadedImg && !hasNote) {
      return { ok: false, error: 'Vui lòng tải lên ít nhất 1 ảnh tham khảo HOẶC nhập mô tả chi tiết yêu cầu.' };
    }
    const { id, code } = generateOrderCode();
    const estPrint = getPrintFeePerUnit(printType, totalQty);
    const due = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

    const newOrder = {
      id,
      code,
      isDemoData: !!user.isDemo,
      customerId: user.id,
      customerName: user.name,
      customerPhone: user.phone,
      productId: product.id,
      productName: product.name,
      productCategory: product.category,
      fabric: product.fabric,
      color: form.color || product.color,
      printType: form.printType || 'In nhiệt',
      printPosition: form.printPosition || 'Mặt trước',
      sizes,
      totalQty,
      unitPrice: product.price,
      printFeePerUnit: estPrint,
      designFee: 100000,
      shippingFee: 25000,
      shippingMethod: 'Giao hàng tiêu chuẩn',
      paymentMethod: 'Chuyển khoản ngân hàng',
      depositPercent: 30,
      depositAmount: 0,
      depositPaid: false,
      remainingPaid: false,
      totalAmount: 0,
      dueDate: due,
      address: (user.addresses && user.addresses[0] && user.addresses[0].detail) || '123 Đường ABC, Phường DEF, TP.HCM',
      note: String(form.note || '').trim(),
      referenceImages: form.referenceImages && form.referenceImages.length ? form.referenceImages : [product.image],
      status: 'CHO_XAC_NHAN',
      progress: 0,
      qcStatus: 'PENDING',
      trackingCode: '',
      carrier: '',
      materialReserved: false,
      thieuVatTu: false,
      assignedDesignerId: 'NV01',
      assignedDesignerName: 'Lê Minh Tuấn',
      versions: [],
      history: [
        {
          status: 'CHO_XAC_NHAN',
          label: 'Đã gửi yêu cầu thiết kế mới',
          time: nowISO(),
          note: `SL: ${totalQty} áo (${sizesText(sizes)}) · ${printType} · ${printPosition}.`
        }
      ],
      cancelRequest: null,
      createdAt: nowISO()
    };

    db.orders.unshift(newOrder);
    pushNotification('STAFF', `Yêu cầu thiết kế mới ${code}`, `${user.name} gửi yêu cầu ${totalQty} × ${product.name}.`, 'order', null, !!user.isDemo);
    pushNotification('CUSTOMER', `Đã tiếp nhận yêu cầu ${code}`, 'Nhân viên xưởng sẽ sớm kiểm tra và gửi báo giá đặt cọc.', 'order', user.id, !!user.isDemo);
    logAudit(user.name, 'Gửi yêu cầu thiết kế', code, `Sản phẩm ${product.name}, SL: ${totalQty}`, !!user.isDemo);
    saveDb(`Khách gửi yêu cầu thiết kế ${code}`);
    return { ok: true, order: newOrder };
  }

  function staffCreateOrder(actor, form) {
    const product = db.products.find((p) => p.id === form.productId) || db.products[0];
    const customerName = String(form.customerName || '').trim();
    const customerPhone = normalizePhone(form.customerPhone);
    const totalQty = Math.max(1, parseInt(form.totalQty, 10) || 1);
    if (!customerName) return { ok: false, error: 'Vui lòng nhập tên khách hàng.' };
    if (!validatePhone(customerPhone)) return { ok: false, error: 'Số điện thoại khách hàng phải đủ 10 số.' };
    const { id, code } = generateOrderCode();
    const printType = form.printType || 'In nhiệt';
    const estPrint = getPrintFeePerUnit(printType, totalQty);
    const unitPrice = Math.max(1000, Number(form.unitPrice) || product.price);
    const designFee = Math.max(0, Number(form.designFee) || 100000);
    const totalAmount = totalQty * (unitPrice + estPrint) + designFee + 25000;
    const status = form.status || 'CHO_XAC_NHAN';
    const sizes = { S: 0, M: totalQty, L: 0, XL: 0, '2XL': 0 };

    const newOrder = {
      id,
      code,
      isDemoData: !!actor.isDemo,
      customerId: 'EXT-' + id,
      customerName,
      customerPhone,
      productId: product.id,
      productName: product.name,
      productCategory: product.category,
      fabric: product.fabric,
      color: form.color || product.color,
      printType,
      printPosition: form.printPosition || 'Mặt trước',
      sizes,
      totalQty,
      unitPrice,
      printFeePerUnit: estPrint,
      designFee,
      shippingFee: 25000,
      shippingMethod: 'Giao hàng tiêu chuẩn',
      paymentMethod: 'Chuyển khoản ngân hàng',
      discountAmount: 0,
      voucherCode: '',
      depositPercent: 30,
      depositAmount: Math.round(totalAmount * 0.3),
      depositPaid: status !== 'CHO_XAC_NHAN',
      remainingPaid: status === 'CHO_SAN_XUAT',
      totalAmount,
      dueDate: form.dueDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      address: String(form.address || 'TP.HCM').trim(),
      note: String(form.note || '').trim(),
      referenceImages: [product.image],
      status,
      progress: 0,
      qcStatus: 'PENDING',
      trackingCode: '',
      carrier: '',
      materialReserved: false,
      thieuVatTu: false,
      assignedDesignerId: actor.role === 'STAFF' ? actor.id : 'NV01',
      assignedDesignerName: actor.role === 'STAFF' ? actor.name : 'Lê Minh Tuấn',
      versions: [],
      history: [{
        status,
        label: `Khởi tạo bởi ${actor.name} (${ROLE_LABELS[actor.role]})`,
        time: nowISO(),
        note: `SL: ${totalQty} · ${product.name}`
      }],
      cancelRequest: null,
      reviewed: false,
      createdAt: nowISO()
    };

    db.orders.unshift(newOrder);
    logAudit(actor.name, 'Tạo công việc/đơn mới', code, `${customerName} · ${totalQty} × ${product.name}`, !!actor.isDemo);
    saveDb();
    return { ok: true, order: newOrder };
  }

  function addMaterial(actor, form) {
    const name = String(form.name || '').trim();
    const stock = Math.max(0, Number(form.stock) || 0);
    const minThreshold = Math.max(1, Number(form.minThreshold) || 50);
    if (!name) return { ok: false, error: 'Vui lòng nhập tên vật liệu.' };
    const codeNum = db.materials.length + 1;
    const id = 'VT' + String(codeNum).padStart(2, '0');
    const mat = {
      id: uid('VT'),
      code: '#' + id,
      name,
      type: form.type || 'Sản phẩm',
      unit: String(form.unit || 'Cái').trim(),
      stock,
      minThreshold
    };
    db.materials.unshift(mat);
    logAudit(actor.name, 'Thêm vật liệu mới', mat.code, `${name} (Tồn: ${stock} ${mat.unit})`, !!actor.isDemo);
    saveDb();
    return { ok: true, material: mat };
  }

  function salesSendQuote(orderId, actor, quote) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    const unitPrice = Math.max(0, Number(quote.unitPrice) || 0);
    const designFee = Math.max(0, Number(quote.designFee) || 0);
    const depositPercent = Math.min(100, Math.max(10, Number(quote.depositPercent) || 30));
    const printFeePerUnit = quote.printFeePerUnit != null ? Number(quote.printFeePerUnit) : getPrintFeePerUnit(o.printType, o.totalQty);
    if (unitPrice <= 0) return { ok: false, error: 'Đơn giá áo phải lớn hơn 0.' };

    o.unitPrice = unitPrice;
    o.printFeePerUnit = printFeePerUnit;
    o.designFee = designFee;
    o.depositPercent = depositPercent;
    const subtotal = o.totalQty * (unitPrice + printFeePerUnit) + designFee;
    o.totalAmount = subtotal + (o.shippingFee || 0);
    o.depositAmount = Math.round((o.totalAmount * depositPercent) / 100);
    o.quoteCode = o.quoteCode || ('BG-' + String(o.code || o.id).replace(/[^0-9A-Z]/gi, ''));
    o.quotedAt = nowISO();
    o.status = 'CHO_THANH_TOAN_COC';
    o.history.push({
      status: 'CHO_THANH_TOAN_COC',
      label: `Nhân viên đã lập báo giá ${o.quoteCode} và hóa đơn cọc`,
      time: o.quotedAt,
      note: `Tổng ước tính ${formatCurrency(o.totalAmount)}. Cọc ${depositPercent}%: ${formatCurrency(o.depositAmount)}. Hạn thanh toán cọc: 48 giờ.`
    });
    pushNotification('CUSTOMER', `Có báo giá ${o.quoteCode} cho đơn ${o.code}`, `Vui lòng thanh toán cọc ${formatCurrency(o.depositAmount)} trong vòng 48 giờ để bắt đầu thiết kế (quá hạn đơn tự động hủy).`, 'order', o.customerId);
    logAudit(actor.name, 'Lập báo giá và cọc', o.code, `Mã BG: ${o.quoteCode}, tổng ${formatCurrency(o.totalAmount)}, cọc ${depositPercent}% (${formatCurrency(o.depositAmount)}).`);
    saveDb(`Nhân viên đã báo giá và cọc ${o.code}`);
    return { ok: true, order: o };
  }

  function payDeposit(orderId, actor, method) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (o.depositPaid) return { ok: false, error: 'Đơn hàng này đã thanh toán cọc.' };
    o.depositPaid = true;
    o.paymentMethod = method || o.paymentMethod;
    o.status = 'CHO_THIET_KE';
    o.history.push({
      status: 'CHO_THIET_KE',
      label: `Đã thanh toán cọc (${formatCurrency(o.depositAmount)})`,
      time: nowISO(),
      note: `Xác nhận webhook thanh toán thành công qua ${o.paymentMethod}. Tự động phân công cho ${o.assignedDesignerName}.`
    });
      db.payments.unshift({
        id: uid('PAY'),
        invoiceCode: 'HD-C-' + o.id.replace('DH', ''),
        orderId: o.id,
        orderCode: o.code,
        amount: o.depositAmount,
        type: 'Cọc thiết kế',
        method: o.paymentMethod,
        status: 'PAID',
        isDemoData: !!o.isDemoData,
        createdAt: nowISO()
      });
    pushNotification('STAFF', `Đơn thiết kế mới ${o.code}`, `Khách đã thanh toán cọc. Vui lòng lên mẫu mockup 4 góc.`, 'order');
    pushNotification('CUSTOMER', `Thanh toán cọc ${o.code} thành công`, `Đơn đã được chuyển tới nhân viên phụ trách thiết kế.`, 'order', o.customerId);
    logAudit(actor.name, 'Thanh toán cọc (Webhook)', o.code, `Thu ${formatCurrency(o.depositAmount)} qua ${o.paymentMethod}.`);
    saveDb(`Đã thanh toán cọc ${o.code}`);
    return { ok: true, order: o };
  }

  function designerUploadMockup(orderId, actor, payload) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (o.status === 'CHO_DUYET_MAU') {
      return { ok: false, error: 'Đơn đang ở trạng thái Chờ duyệt mẫu, chưa thể gửi thêm mẫu mới.' };
    }
    const nextVer = (o.versions.length || 0) + 1;
    const defaultImg = payload.front || 'assets/images/mockup-hanoi.png';
    const ver = {
      version: nextVer,
      label: `Phiên bản ${nextVer}`,
      createdAt: nowISO(),
      author: actor.name,
      note: String(payload.note || 'Bản thiết kế hoàn chỉnh 4 góc.').trim(),
      vectorFile: String(payload.vectorFile || `${o.id}-v${nextVer}.ai`).trim(),
      angles: {
        front: defaultImg,
        back: payload.back || defaultImg,
        right: payload.right || defaultImg,
        left: payload.left || defaultImg
      },
      customerFeedback: '',
      isFinal: false
    };
    o.versions.push(ver);
    o.status = 'CHO_DUYET_MAU';
    o.history.push({
      status: 'CHO_DUYET_MAU',
      label: `Nhân viên đã gửi ${ver.label}`,
      time: nowISO(),
      note: `File in gốc: ${ver.vectorFile}. Chờ khách hàng kiểm duyệt.`
    });
    pushNotification('CUSTOMER', `Có mẫu thiết kế mới (${ver.label}) cho ${o.code}`, 'Nhấn "Xem mẫu" để kiểm tra 4 góc và xác nhận hoặc yêu cầu sửa.', 'order', o.customerId);
    logAudit(actor.name, 'Gửi mẫu thiết kế', o.code, `Tải lên ${ver.label} (${ver.vectorFile}).`);
    saveDb(`Nhân viên đã gửi ${ver.label} cho ${o.code}`);
    return { ok: true, order: o, version: ver };
  }

  function customerRequestRevision(orderId, actor, feedback, refImage) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (!['CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA', 'DA_DUYET_MAU'].includes(o.status)) {
      return { ok: false, error: 'Đơn hàng đã chuyển sang giai đoạn sản xuất nên không thể yêu cầu chỉnh sửa mẫu.' };
    }
    if (!String(feedback || '').trim()) return { ok: false, error: 'Vui lòng nhập nội dung cần chỉnh sửa.' };
    const wasApproved = o.status === 'DA_DUYET_MAU';
    if (Array.isArray(o.versions)) {
      o.versions.forEach((v) => { v.isFinal = false; });
    }
    const latest = o.versions[o.versions.length - 1];
    if (latest) {
      latest.customerFeedback = feedback.trim();
      if (refImage) latest.feedbackImage = refImage;
    }
    o.status = 'YEU_CAU_CHINH_SUA';
    o.history.push({
      status: 'YEU_CAU_CHINH_SUA',
      label: `Khách yêu cầu chỉnh sửa ${latest ? latest.label : 'mẫu'}${wasApproved ? ' (Mở khóa duyệt)' : ''}`,
      time: nowISO(),
      note: feedback.trim()
    });
    pushNotification('STAFF', `Khách yêu cầu sửa mẫu ${o.code}`, feedback.trim(), 'order');
    logAudit(actor.name, 'Yêu cầu chỉnh sửa mẫu', o.code, feedback.trim());
    saveDb(`Khách yêu cầu chỉnh sửa ${o.code}`);
    return { ok: true, order: o };
  }

  function customerApproveDesign(orderId, actor) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (!o.versions.length) return { ok: false, error: 'Chưa có phiên bản thiết kế nào để duyệt.' };
    o.versions.forEach((v) => { v.isFinal = false; });
    const finalVer = o.versions[o.versions.length - 1];
    finalVer.isFinal = true;
    o.status = 'DA_DUYET_MAU';
    o.history.push({
      status: 'DA_DUYET_MAU',
      label: `Khách hàng đã duyệt mẫu (${finalVer.label})`,
      time: nowISO(),
      note: `Đã khóa file chuẩn in Is_Final = TRUE (${finalVer.vectorFile}). Chờ khách xác nhận đặt hàng sản xuất.`
    });
    pushNotification('STAFF', `Khách đã duyệt ${o.code}`, `${finalVer.label} đã được chốt để in ấn.`, 'order');
    pushNotification('CUSTOMER', `Đã duyệt mẫu ${o.code}`, 'Bạn có thể tiến hành đặt hàng sản xuất ngay!', 'order', o.customerId);
    logAudit(actor.name, 'Duyệt mẫu thiết kế', o.code, `Khóa phiên bản ${finalVer.label}.`);
    saveDb(`Khách đã duyệt mẫu ${o.code}`);
    return { ok: true, order: o };
  }

  function customerPlaceFinalOrder(orderId, actor, form) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    const sizes = form.sizes || o.sizes;
    const totalQty = sumSizes(sizes);
    if (totalQty <= 0) return { ok: false, error: 'Tổng số lượng áo phải lớn hơn 0.' };
    if (!String(form.receiver || '').trim() || !validatePhone(form.phone) || !String(form.address || '').trim()) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ họ tên, SĐT (10 số) và địa chỉ nhận hàng.' };
    }
    const shippingFee = form.shippingMethod === 'Nhận tại cửa hàng' ? 0 : 25000;
    const calc = calculateOrderTotals({
      qty: totalQty,
      unitPrice: o.unitPrice,
      printType: o.printType,
      designFee: o.designFee,
      shippingFee,
      depositPaidAmount: o.depositPaid ? o.depositAmount : 0
    });

    o.sizes = sizes;
    o.totalQty = totalQty;
    o.printFeePerUnit = calc.printFeePerUnit;
    o.shippingMethod = form.shippingMethod;
    o.shippingFee = shippingFee;
    o.paymentMethod = form.paymentMethod;
    o.address = form.address.trim();
    o.note = String(form.note || o.note || '').trim();
    o.voucherCode = '';
    o.discountAmount = 0;
    o.totalAmount = calc.totalAmount;
    o.remainingPaid = true;
    o.status = 'CHO_SAN_XUAT';

    if (calc.remainingAmount > 0) {
      db.payments.unshift({
        id: uid('PAY'),
        invoiceCode: 'HD-F-' + o.id.replace('DH', ''),
        orderId: o.id,
        orderCode: o.code,
        amount: calc.remainingAmount,
        type: 'Thanh toán còn lại',
        method: o.paymentMethod,
        status: 'PAID',
        isDemoData: !!o.isDemoData,
        createdAt: nowISO()
      });
    }

    o.history.push({
      status: 'CHO_SAN_XUAT',
      label: 'Đặt hàng và thanh toán hoàn tất',
      time: nowISO(),
      note: `SL: ${totalQty} (${sizesText(sizes)}). Đã thanh toán ${formatCurrency(calc.remainingAmount)}.`
    });

    const invCheck = checkAndReserveMaterialsForOrder(o, 'Hệ thống', false);
    if (!invCheck.missing) {
      pushNotification('STAFF', `Lệnh sản xuất mới ${o.code}`, `Kho đủ vật liệu cho ${totalQty} × ${o.productName}. Sẵn sàng in ấn!`, 'order');
    }
    pushNotification('CUSTOMER', `Đặt hàng thành công ${o.code}`, invCheck.missing ? 'Đơn đang chờ xưởng bổ sung vật liệu và sẽ sớm sản xuất.' : 'Đơn hàng đã chuyển xuống xưởng chờ sản xuất.', 'order', o.customerId);
    logAudit(actor.name, 'Chốt đơn và Thanh toán', o.code, `Tổng ${formatCurrency(o.totalAmount)}.`);
    saveDb(`Đã đặt hàng và thanh toán ${o.code}`);
    return { ok: true, order: o, invCheck };
  }

  function startProduction(orderId, actor) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (o.status !== 'CHO_SAN_XUAT' && o.status !== 'LOI_SAN_XUAT_IN_LAI') {
      return { ok: false, error: 'Đơn hàng không ở trạng thái sẵn sàng sản xuất.' };
    }
    const res = checkAndReserveMaterialsForOrder(o, actor.name, true);
    if (!res.ok) return res;
    o.status = 'DANG_SAN_XUAT';
    o.progress = o.progress > 0 && o.progress < 100 ? o.progress : 0;
    o.history.push({
      status: 'DANG_SAN_XUAT',
      label: 'Bắt đầu sản xuất và xuất kho vật liệu',
      time: nowISO(),
      note: `${actor.name} đã tiếp nhận file chuẩn in và bắt đầu sản xuất.`
    });
    pushNotification('CUSTOMER', `Đơn ${o.code} đã bắt đầu sản xuất`, 'Xưởng DesInk đang tiến hành in ấn theo đúng mẫu đã duyệt.', 'order', o.customerId);
    logAudit(actor.name, 'Bắt đầu sản xuất', o.code, 'Xuất kho vật liệu và mực in, chuyển trạng thái Đang sản xuất.');
    saveDb(`Bắt đầu sản xuất ${o.code}`);
    return { ok: true, order: o };
  }

  const PRODUCTION_STAGES = [
    { pct: 25, label: 'Chuẩn bị sản phẩm và File in', shortLabel: 'Chuẩn bị' },
    { pct: 50, label: 'Đang in ấn', shortLabel: 'In ấn' },
    { pct: 75, label: 'Sấy và Ép nhiệt', shortLabel: 'Sấy/Ép' },
    { pct: 100, label: 'Hoàn tất in — Chuyển sang QC', shortLabel: 'QC' }
  ];

  function getNextProductionStage(progress) {
    const p = Number(progress) || 0;
    return PRODUCTION_STAGES.find((s) => p < s.pct) || PRODUCTION_STAGES[PRODUCTION_STAGES.length - 1];
  }

  function advanceProductionStage(orderId, actor) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (o.status !== 'DANG_SAN_XUAT') {
      return { ok: false, error: 'Đơn hàng hiện không ở trạng thái Đang sản xuất.' };
    }
    const next = getNextProductionStage(o.progress);
    o.progress = next.pct;
    if (next.pct >= 100) {
      o.status = 'DANG_QC';
      o.history.push({
        status: 'DANG_QC',
        label: `Hoàn tất in ấn (100%) — Chuyển sang QC`,
        time: nowISO(),
        note: `${actor.name} hoàn thành tất cả công đoạn in, chuyển sang kiểm tra chất lượng (QC).`
      });
      pushNotification('CUSTOMER', `Đơn ${o.code} đã in xong — Đang kiểm tra QC`, 'Xưởng đã hoàn thành in ấn và đang kiểm tra chất lượng sản phẩm trước khi giao.', 'order', o.customerId, !!o.isDemoData);
    } else {
      o.history.push({
        status: o.status,
        label: `Hoàn thành công đoạn: ${next.label} (${next.pct}%)`,
        time: nowISO(),
        note: `${actor.name} xác nhận hoàn tất công đoạn ${next.label}.`
      });
    }
    logAudit(actor.name, 'Cập nhật công đoạn SX', o.code, `${next.label} (${next.pct}%)`, !!o.isDemoData);
    saveDb(`Cập nhật tiến độ ${o.code}: ${next.pct}% (${next.shortLabel})`);
    return { ok: true, order: o, stage: next };
  }

  function updateProductionProgress(orderId, actor, progress, note) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    const p = Math.min(100, Math.max(0, parseInt(progress, 10) || 0));
    o.progress = p;
    if (p >= 100 && o.status === 'DANG_SAN_XUAT') {
      o.status = 'DANG_QC';
      o.history.push({
        status: 'DANG_QC',
        label: 'Hoàn tất in ấn — Chuyển sang QC',
        time: nowISO(),
        note: note || 'Tiến độ đạt 100%, chờ kiểm tra chất lượng (QC).'
      });
    } else {
      o.history.push({
        status: o.status,
        label: `Cập nhật tiến độ sản xuất (${p}%)`,
        time: nowISO(),
        note: note || `Nhân viên ${actor.name} cập nhật tiến độ.`
      });
    }
    logAudit(actor.name, 'Cập nhật tiến độ', o.code, `Tiến độ: ${p}%`);
    saveDb(`Cập nhật tiến độ ${o.code} (${p}%)`);
    return { ok: true, order: o };
  }

  function submitQcResult(orderId, actor, payload) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (payload.result === 'PASS') {
      o.qcStatus = 'PASS';
      o.progress = 100;
      const carrier = payload.carrier || 'GHN';
      const tracking = carrier + Math.floor(1000000 + Math.random() * 8999999);
      o.carrier = carrier;
      o.trackingCode = tracking;
      o.status = 'DANG_GIAO_HANG';
      o.history.push({
        status: 'DANG_GIAO_HANG',
        label: `QC Đạt — Đã tạo vận đơn ${tracking}`,
        time: nowISO(),
        note: `Bàn giao đơn vị vận chuyển ${carrier}.`
      });
      pushNotification('CUSTOMER', `Đơn ${o.code} đang được giao!`, `Mã vận đơn ${carrier}: ${tracking}.`, 'order', o.customerId);
      logAudit(actor.name, 'QC Đạt và Tạo vận đơn', o.code, `${carrier} - ${tracking}`);
      saveDb();
      return { ok: true, order: o, tracking };
    } else {
      const rawQty = parseInt(payload.defectQty, 10);
      const maxQty = Math.max(1, Number(o.totalQty) || sumSizes(o.sizes) || 1);
      if (!Number.isFinite(rawQty) || rawQty < 1) {
        return { ok: false, error: 'Số lượng áo lỗi phải từ 1 trở lên.' };
      }
      if (rawQty > maxQty) {
        return { ok: false, error: `Số lượng áo lỗi (${rawQty}) không được vượt quá số lượng áo trong đơn (${maxQty}).` };
      }
      const defectQty = rawQty;
      const errType = payload.errorType || 'Lỗi kỹ thuật in';
      const desc = String(payload.description || 'Cần in lại sản phẩm lỗi.').trim();
      o.qcStatus = 'FAIL';
      o.status = 'LOI_SAN_XUAT_IN_LAI';
      o.progress = 60;

      const mat = findMaterialForOrder(o);
      if (mat.stock >= defectQty) {
        mat.stock -= defectQty;
      db.inventoryLogs.unshift({
        id: uid('LOG'),
        materialId: mat.id,
        materialName: mat.name,
        type: 'Xuất kho',
        qty: defectQty,
        supplier: `In lại ${o.code}`,
        staffName: actor.name,
        note: `Tự động xuất vật liệu bổ sung do lỗi QC (${errType})`,
        isDemoData: !!o.isDemoData,
        createdAt: nowISO()
      });
      } else {
        upsertRestockRequest(mat, defectQty - mat.stock, o.code);
      }

      db.incidents.unshift({
        id: uid('INC'),
        orderId: o.id,
        orderCode: o.code,
        reporter: actor.name,
        errorType: errType,
        defectQty,
        description: desc,
        status: 'PENDING',
        resolution: '',
        isDemoData: !!o.isDemoData,
        createdAt: nowISO()
      });

      o.history.push({
        status: 'LOI_SAN_XUAT_IN_LAI',
        label: `Báo lỗi QC (${defectQty} áo - ${errType})`,
        time: nowISO(),
        note: `${desc} Đã tạo lệnh xuất vật liệu bù để in lại.`
      });
      pushNotification('ADMIN', `Sự cố sản xuất ${o.code}`, `${defectQty} áo lỗi (${errType}). Chờ theo dõi xử lý.`, 'system');
      logAudit(actor.name, 'Báo lỗi QC', o.code, `${defectQty} áo lỗi - ${errType}`);
      saveDb();
      return { ok: true, order: o };
    }
  }

  function confirmDelivered(orderId, actor) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    if (o.status !== 'DANG_GIAO_HANG') {
      return { ok: false, error: 'Chỉ có thể xác nhận nhận hàng khi đơn đang được giao.' };
    }
    const isCustomer = actor && actor.role === 'CUSTOMER';
    o.status = 'HOAN_TAT';
    o.progress = 100;
    o.deliveredAt = nowISO();
    o.history.push({
      status: 'HOAN_TAT',
      label: isCustomer ? 'Khách hàng xác nhận đã nhận hàng — Hoàn tất' : 'Giao hàng thành công — Hoàn tất đơn',
      time: o.deliveredAt,
      note: isCustomer ? `Khách hàng (${actor.name}) đã xác nhận nhận đủ sản phẩm.` : 'Đơn vị vận chuyển / Bộ phận SX xác nhận giao thành công.'
    });
    pushNotification('CUSTOMER', `Đơn ${o.code} đã hoàn tất!`, 'Cảm ơn bạn đã tin tưởng và đặt đồng phục tại DesInk!', 'order', o.customerId);
    logAudit(actor ? actor.name : 'Hệ thống', isCustomer ? 'Khách xác nhận nhận hàng' : 'Hoàn tất giao hàng', o.code, `Hoàn tất lúc ${formatDateTime(o.deliveredAt)}.`);
    saveDb(`Hoàn tất giao hàng ${o.code}`);
    return { ok: true, order: o };
  }

  function requestCancelOrder(orderId, actor, reason) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false, error: 'Không tìm thấy đơn hàng.' };
    const meta = ORDER_STATUS[o.status];
    if (!meta || !meta.canCancel) {
      return { ok: false, error: 'Đơn hàng đã bước vào sản xuất/giao hàng nên không thể yêu cầu hủy.' };
    }
    if (!String(reason || '').trim()) return { ok: false, error: 'Vui lòng nhập lý do hủy đơn.' };
    const refundPercent = o.status === 'CHO_XAC_NHAN' || o.status === 'CHO_THANH_TOAN_COC' ? 100 : 80;
    const paidTotal = (o.depositPaid ? o.depositAmount : 0) + (o.remainingPaid ? Math.max(0, o.totalAmount - o.depositAmount) : 0);
    o.cancelRequest = {
      reason: reason.trim(),
      requestedBy: actor.name,
      requestedAt: nowISO(),
      refundPercent,
      refundAmount: Math.round((paidTotal * refundPercent) / 100),
      salesProposed: false,
      adminStatus: 'PENDING'
    };
    o.status = 'CHO_DUYET_HUY';
    o.history.push({
      status: 'CHO_DUYET_HUY',
      label: 'Khách hàng gửi yêu cầu hủy đơn',
      time: nowISO(),
      note: `Lý do: ${reason.trim()}`
    });
    pushNotification('STAFF', `Yêu cầu hủy đơn ${o.code}`, reason.trim(), 'order');
    pushNotification('ADMIN', `Đơn ${o.code} chờ duyệt hủy`, `Đề xuất hoàn dự kiến: ${refundPercent}%`, 'system');
    logAudit(actor.name, 'Yêu cầu hủy đơn', o.code, reason.trim());
    saveDb(`Yêu cầu hủy đơn ${o.code}`);
    return { ok: true, order: o };
  }

  function salesProposeRefund(orderId, actor, refundPercent, note) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o || !o.cancelRequest) return { ok: false, error: 'Không tìm thấy yêu cầu hủy.' };
    const pct = Math.min(100, Math.max(0, Number(refundPercent) || 0));
    const paidTotal = (o.depositPaid ? o.depositAmount : 0) + (o.remainingPaid ? Math.max(0, o.totalAmount - o.depositAmount) : 0);
    o.cancelRequest.refundPercent = pct;
    o.cancelRequest.refundAmount = Math.round((paidTotal * pct) / 100);
    o.cancelRequest.salesProposed = true;
    o.cancelRequest.salesNote = String(note || '').trim();
    pushNotification('ADMIN', `Nhân viên đề xuất hoàn tiền ${o.code}`, `Mức hoàn: ${pct}% (${formatCurrency(o.cancelRequest.refundAmount)}).`, 'system');
    logAudit(actor.name, 'Đề xuất hoàn tiền', o.code, `${pct}% (${formatCurrency(o.cancelRequest.refundAmount)})`);
    saveDb();
    return { ok: true, order: o };
  }

  function adminDecideCancel(orderId, actor, decision, refundPercent) {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o || !o.cancelRequest) return { ok: false, error: 'Không tìm thấy yêu cầu hủy.' };
    if (decision === 'APPROVE') {
      const pct = refundPercent != null ? Math.min(100, Math.max(0, Number(refundPercent))) : o.cancelRequest.refundPercent;
      const paidTotal = (o.depositPaid ? o.depositAmount : 0) + (o.remainingPaid ? Math.max(0, o.totalAmount - o.depositAmount) : 0);
      o.cancelRequest.refundPercent = pct;
      o.cancelRequest.refundAmount = Math.round((paidTotal * pct) / 100);
      o.cancelRequest.adminStatus = 'APPROVED';
      o.status = 'DA_HUY';
      o.history.push({
        status: 'DA_HUY',
        label: 'Quản lý đã duyệt hủy đơn và hoàn tiền',
        time: nowISO(),
        note: `Hoàn trả ${pct}% tương đương ${formatCurrency(o.cancelRequest.refundAmount)}.`
      });
      pushNotification('CUSTOMER', `Đơn ${o.code} đã được hủy`, `Hoàn tiền ${pct}% (${formatCurrency(o.cancelRequest.refundAmount)}) đang được xử lý.`, 'order', o.customerId);
      logAudit(actor.name, 'Duyệt hủy đơn', o.code, `Hoàn ${pct}% (${formatCurrency(o.cancelRequest.refundAmount)}).`);
    } else {
      o.cancelRequest.adminStatus = 'REJECTED';
      o.status = o.remainingPaid ? 'CHO_SAN_XUAT' : (o.depositPaid ? 'CHO_THIET_KE' : 'CHO_XAC_NHAN');
      o.history.push({
        status: o.status,
        label: 'Quản lý từ chối yêu cầu hủy đơn',
        time: nowISO(),
        note: 'Đơn hàng tiếp tục được xử lý theo tiến độ.'
      });
      pushNotification('CUSTOMER', `Yêu cầu hủy ${o.code} bị từ chối`, 'Đơn hàng sẽ tiếp tục được xử lý.', 'order', o.customerId);
      logAudit(actor.name, 'Từ chối hủy đơn', o.code, 'Khôi phục trạng thái trước đó.');
    }
    saveDb();
    return { ok: true, order: o };
  }

  // --- Inventory ---
  function importMaterial(materialId, actor, qty, supplier, note) {
    const mat = db.materials.find((m) => m.id === materialId);
    if (!mat) return { ok: false, error: 'Không tìm thấy vật liệu.' };
    const amount = Number(qty) || 0;
    if (amount <= 0) return { ok: false, error: 'Số lượng nhập phải lớn hơn 0.' };
    mat.stock = Number((mat.stock + amount).toFixed(2));
    db.inventoryLogs.unshift({
      id: uid('LOG'),
      materialId: mat.id,
      materialName: mat.name,
      type: 'Nhập kho',
      qty: amount,
      supplier: String(supplier || 'Nhà cung cấp mặc định').trim(),
      staffName: actor.name,
      note: String(note || 'Nhập bổ sung vật liệu.').trim(),
      isDemoData: !!actor.isDemo,
      createdAt: nowISO()
    });
    const unlocked = reconcileWaitingOrdersAfterImport(materialId);
    logAudit(actor.name, 'Nhập kho vật liệu', mat.code, `+${amount} ${mat.unit} từ ${supplier || 'NCC'}.`);
    saveDb(`Nhập kho vật liệu ${mat.code} (+${amount} ${mat.unit})`);
    return { ok: true, material: mat, unlocked };
  }

  // --- Admin: Staff, Products, Pricing, Incidents ---
  function saveStaff(actor, form, existingId) {
    const name = String(form.name || '').trim();
    const email = normalizeEmail(form.email);
    const phone = normalizePhone(form.phone);
    if (!name) return { ok: false, error: 'Vui lòng nhập họ tên nhân viên.' };
    if (!validateEmail(email)) return { ok: false, error: 'Email công vụ không hợp lệ.' };
    if (!validatePhone(phone)) return { ok: false, error: 'Số điện thoại phải đủ 10 số.' };

    if (existingId) {
      const u = db.users.find((x) => x.id === existingId);
      if (!u) return { ok: false, error: 'Không tìm thấy nhân viên.' };
      if (db.users.some((x) => x.id !== existingId && normalizeEmail(x.email) === email)) return { ok: false, error: 'Email đã tồn tại.' };
      if (db.users.some((x) => x.id !== existingId && normalizePhone(x.phone) === phone)) return { ok: false, error: 'Số điện thoại đã tồn tại.' };
      u.name = name;
      u.email = email;
      u.phone = phone;
      u.role = form.role ? (form.role === 'ADMIN' ? 'ADMIN' : 'STAFF') : u.role;
      u.position = form.position || ROLE_LABELS[u.role] || u.position;
      logAudit(actor.name, 'Cập nhật nhân viên', u.code, `${u.name} (${u.position})`);
      saveDb();
      return { ok: true, user: u };
    } else {
      if (db.users.some((x) => normalizeEmail(x.email) === email)) return { ok: false, error: 'Email đã tồn tại trong hệ thống.' };
      if (db.users.some((x) => normalizePhone(x.phone) === phone)) return { ok: false, error: 'Số điện thoại đã tồn tại trong hệ thống.' };
      const code = form.code ? (form.code.startsWith('#') ? form.code : '#' + form.code) : '#NV' + String(db.users.filter((x) => x.role !== 'CUSTOMER').length + 1).padStart(2, '0');
      const role = form.role === 'ADMIN' ? 'ADMIN' : 'STAFF';
      const u = {
        id: code.replace('#', ''),
        code,
        name,
        email,
        phone,
        passwordHash: hashPw('Desink@123'),
        role,
        isDemo: false,
        status: 'ACTIVE',
        position: form.position || ROLE_LABELS[role],
        failedLoginCount: 0,
        lockedUntil: null,
        createdAt: nowISO(),
        addresses: []
      };
      db.users.push(u);
      logAudit(actor.name, 'Thêm nhân viên', u.code, `${u.name} · Vai trò ${ROLE_LABELS[role]} (MK mặc định: Desink@123)`);
      saveDb();
      return { ok: true, user: u };
    }
  }

  function toggleStaffLock(actor, targetId) {
    if (actor.id === targetId) return { ok: false, error: 'Không thể tự khóa chính tài khoản Quản lý đang đăng nhập!' };
    const u = db.users.find((x) => x.id === targetId);
    if (!u) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    u.status = u.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED';
    u.lockedUntil = null;
    logAudit(actor.name, u.status === 'LOCKED' ? 'Khóa tài khoản' : 'Mở khóa tài khoản', u.code, `${u.name} -> ${u.status}`);
    saveDb();
    return { ok: true, user: u };
  }

  function saveProduct(actor, form, existingId) {
    const name = String(form.name || '').trim();
    const price = Number(form.price) || 0;
    if (!name) return { ok: false, error: 'Vui lòng nhập tên sản phẩm.' };
    if (price <= 0) return { ok: false, error: 'Đơn giá sản phẩm phải lớn hơn 0.' };
    const existingProd = existingId ? db.products.find((x) => x.id === existingId) : null;
    const targetCat = form.category || (existingProd ? existingProd.category : 'Áo polo');
    const dupName = db.products.some((x) =>
      x.id !== existingId &&
      String(x.category || '').trim().toLowerCase() === String(targetCat || '').trim().toLowerCase() &&
      String(x.name || '').trim().toLowerCase() === name.toLowerCase()
    );
    if (dupName) {
      return { ok: false, error: `Tên sản phẩm "${name}" đã tồn tại trong danh mục ${targetCat}.` };
    }

    if (existingId) {
      const p = db.products.find((x) => x.id === existingId);
      if (!p) return { ok: false, error: 'Không tìm thấy sản phẩm.' };
      p.name = name;
      p.price = price;
      p.category = form.category || p.category;
      p.fabric = form.fabric || p.fabric;
      p.color = form.color || p.color;
      p.status = form.status || p.status;
      p.isActive = p.status !== 'Ngừng kinh doanh';
      p.description = form.description != null ? form.description : p.description;
      logAudit(actor.name, 'Cập nhật sản phẩm', p.sku, `${p.name} - ${formatCurrency(p.price)}`);
      saveDb();
      return { ok: true, product: p };
    } else {
      const skuRaw = String(form.sku || '').trim().toUpperCase();
      const id = skuRaw ? skuRaw.replace('#', '') : 'TS' + String(db.products.length + 1).padStart(2, '0');
      const sku = '#' + id;
      if (db.products.some((x) => x.id === id || x.sku === sku)) {
        return { ok: false, error: `Mã SKU ${sku} đã tồn tại.` };
      }
      const p = {
        id,
        sku,
        name,
        category: form.category || 'Áo polo',
        fabric: form.fabric || 'Cotton 100%',
        color: form.color || 'Trắng',
        price,
        status: form.status || 'Còn hàng',
        isActive: (form.status || 'Còn hàng') !== 'Ngừng kinh doanh',
        featured: false,
        materialId: (form.category || '').includes('polo') ? 'VT01' : 'VT02',
        image: form.image || 'assets/images/polo-forget.png',
        description: form.description || 'Sản phẩm mới tại xưởng DesInk.'
      };
      db.products.unshift(p);
      logAudit(actor.name, 'Thêm sản phẩm', p.sku, `${p.name} - ${formatCurrency(p.price)}`);
      saveDb();
      return { ok: true, product: p };
    }
  }

  function deleteOrDiscontinueProduct(actor, productId) {
    const p = db.products.find((x) => x.id === productId);
    if (!p) return { ok: false, error: 'Không tìm thấy sản phẩm.' };
    const hasOrders = db.orders.some((o) => o.productId === p.id);
    if (hasOrders) {
      // Soft Delete để bảo toàn lịch sử đơn hàng (Phân hệ 7.2 Trường hợp A)
      p.isActive = false;
      p.status = 'Ngừng kinh doanh';
      logAudit(actor.name, 'Soft Delete sản phẩm', p.sku, `Đã phát sinh đơn hàng -> chuyển trạng thái Ngừng kinh doanh.`);
      saveDb();
      return { ok: true, mode: 'SOFT', message: `Sản phẩm ${p.sku} đã phát sinh đơn hàng nên được chuyển sang "Ngừng kinh doanh" (Soft Delete) để bảo toàn dữ liệu cũ.` };
    } else {
      // Hard Delete (Phân hệ 7.2 Trường hợp B)
      db.products = db.products.filter((x) => x.id !== productId);
      logAudit(actor.name, 'Hard Delete sản phẩm', p.sku, `Chưa từng phát sinh đơn hàng -> xóa vĩnh viễn.`);
      saveDb();
      return { ok: true, mode: 'HARD', message: `Sản phẩm ${p.sku} chưa phát sinh đơn hàng nên đã được xóa vĩnh viễn (Hard Delete).` };
    }
  }

  function updatePricingRule(actor, ruleId, newFee) {
    const r = db.pricingRules.find((x) => x.id === ruleId);
    if (!r) return { ok: false, error: 'Không tìm thấy quy tắc giá.' };
    const fee = Number(newFee);
    if (!(fee > 0)) return { ok: false, error: 'Đơn giá in phải lớn hơn 0.' };
    r.unitPrintFee = fee;
    r.effectiveFrom = nowISO();
    logAudit(actor.name, 'Cập nhật bảng giá in', `${r.printType} (${r.minQty}-${r.maxQty})`, `Đơn giá mới: ${formatCurrency(fee)}/áo (hiệu lực từ ${formatDateTime(r.effectiveFrom)})`);
    saveDb();
    return { ok: true, rule: r };
  }

  function resolveIncident(actor, incId, resolution) {
    const inc = db.incidents.find((x) => x.id === incId);
    if (!inc) return { ok: false, error: 'Không tìm thấy sự cố.' };
    inc.status = 'RESOLVED';
    inc.resolution = String(resolution || 'Đã phê duyệt phương án khắc phục.').trim();
    logAudit(actor.name, 'Duyệt xử lý sự cố', inc.orderCode, inc.resolution);
    saveDb();
    return { ok: true, incident: inc };
  }

  function addContactMessage(user, subject, message) {
    db.contactMessages.unshift({
      id: uid('MSG'),
      customerName: user.name,
      customerPhone: user.phone,
      subject: String(subject || 'Hỗ trợ đơn hàng').trim(),
      message: String(message || '').trim(),
      createdAt: nowISO()
    });
    pushNotification('STAFF', `Tin nhắn liên hệ từ ${user.name}`, message, 'system');
    saveDb();
    return { ok: true };
  }

  function notificationMatchesRole(notifRole, userRole) {
    if (notifRole === userRole) return true;
    if (userRole === 'STAFF' && LEGACY_STAFF_ROLES.has(notifRole)) return true;
    return false;
  }

  function markNotificationsRead(user) {
    db.notifications.forEach((n) => {
      if (notificationMatchesRole(n.role, user.role) && (!n.userId || n.userId === user.id)) {
        n.read = true;
      }
    });
    saveDb();
  }

  function getVisibleOrders(user) {
    if (!user) return [];
    if (user.role === 'CUSTOMER') return db.orders.filter((o) => o.customerId === user.id);
    if (user.isDemo) return db.orders;
    return db.orders.filter((o) => !o.isDemoData);
  }

  function getVisiblePayments(user) {
    if (!user) return [];
    if (user.isDemo) return db.payments;
    return db.payments.filter((p) => !p.isDemoData);
  }

  function getVisibleIncidents(user) {
    if (!user) return [];
    if (user.isDemo) return db.incidents;
    return db.incidents.filter((i) => !i.isDemoData);
  }

  function getVisibleRestockRequests(user) {
    if (!user) return [];
    if (user.isDemo) return db.restockRequests;
    return db.restockRequests.filter((r) => !r.isDemoData);
  }

  function getVisibleInventoryLogs(user) {
    if (!user) return [];
    if (user.isDemo) return db.inventoryLogs;
    return db.inventoryLogs.filter((l) => !l.isDemoData);
  }

  function getVisibleAuditLogs(user) {
    if (!user) return [];
    if (user.isDemo) return db.auditLogs;
    return db.auditLogs.filter((a) => !a.isDemoData);
  }

  function getVisibleCustomers(user) {
    if (!user) return [];
    const custs = db.users.filter((u) => u.role === 'CUSTOMER');
    if (user.isDemo) return custs;
    return custs.filter((u) => !u.isDemo);
  }

  function getUserNotifications(user) {
    if (!user) return [];
    return db.notifications.filter((n) => {
      if (!notificationMatchesRole(n.role, user.role)) return false;
      if (n.userId && n.userId !== user.id) return false;
      if (!user.isDemo && n.isDemoData) return false;
      return true;
    });
  }

  function resetDemoData() {
    db = markDemoFlags(buildSeedData());
    saveDb('Khôi phục dữ liệu mẫu');
    return db;
  }

  // Export
  window.DesInk.Constants = {
    ROLE_LABELS,
    ROLE_DEFAULT_VIEW,
    ORDER_STATUS,
    SIZES,
    PRINT_TYPES,
    PRINT_POSITIONS,
    PRODUCTION_STAGES,
    getNextProductionStage,
    OTP_TTL_SECONDS,
    OTP_RESEND_SECONDS
  };

  window.DesInk.Utils = {
    uid,
    nowISO,
    formatDateTime,
    formatDate,
    formatCurrency,
    formatNumber,
    escapeHtml,
    sumSizes,
    sizesText,
    validateEmail,
    validatePhone,
    validatePassword
  };

  window.DesInk.Store = {
    getDb: () => db,
    getPortal,
    isRoleAllowedInPortal,
    initRealtime,
    getRealtimeStatus,
    getPendingOtp,
    reloadFromStorage,
    saveDb,
    resetDemoData,
    getCurrentUser,
    login,
    quickDemoLogin,
    logout,
    startRegister,
    startForgotPassword,
    resendOtp,
    verifyOtp,
    completePasswordReset,
    updateProfile,
    changePassword,
    getPrintFeePerUnit,
    calculateOrderTotals,
    createDesignRequest,
    staffCreateOrder,
    addMaterial,
    getVisibleOrders,
    getVisiblePayments,
    getVisibleIncidents,
    getVisibleRestockRequests,
    getVisibleInventoryLogs,
    getVisibleAuditLogs,
    getVisibleCustomers,
    salesSendQuote,
    payDeposit,
    designerUploadMockup,
    customerRequestRevision,
    customerApproveDesign,
    customerPlaceFinalOrder,
    startProduction,
    advanceProductionStage,
    updateProductionProgress,
    submitQcResult,
    confirmDelivered,
    requestCancelOrder,
    salesProposeRefund,
    adminDecideCancel,
    importMaterial,
    saveStaff,
    toggleStaffLock,
    saveProduct,
    deleteOrDiscontinueProduct,
    updatePricingRule,
    resolveIncident,
    addContactMessage,
    getUserNotifications,
    markNotificationsRead,
    findMaterialForOrder,
    isOrderOverdue
  };
})();
