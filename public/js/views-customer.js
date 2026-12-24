(function () {
  'use strict';

  const { Store, Utils, Constants, SharedViews } = window.DesInk;
  const { escapeHtml, formatCurrency, formatDateTime, formatDate, sumSizes, sizesText } = Utils;
  const { ORDER_STATUS, SIZES, PRINT_TYPES, PRINT_POSITIONS } = Constants;
  const { statusBadge } = SharedViews;

  const PRESET_COLORS = ['Đen', 'Trắng', 'Xanh navy', 'Xanh dương', 'Đỏ đô', 'Xám tiêu', 'Kem', 'Hồng pastel', 'Xanh rêu'];
  const PRINT_ITEM_POSITIONS = ['Mặt trước', 'Mặt sau', 'Tay trái', 'Tay phải', 'Ngực trái', 'Cổ sau'];

  function mapProductColor(raw) {
    const s = String(raw || '').toLowerCase();
    if (s.includes('hồng')) return 'Hồng pastel';
    if (s.includes('đỏ')) return 'Đỏ đô';
    if (s.includes('rêu')) return 'Xanh rêu';
    if (s.includes('navy')) return 'Xanh navy';
    if (s.includes('xanh dương')) return 'Xanh dương';
    if (s.includes('xám')) return 'Xám tiêu';
    if (s.includes('kem')) return 'Kem';
    if (s.includes('trắng')) return 'Trắng';
    return 'Đen';
  }

  function backChevronSvg() {
    return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`;
  }

  let prodState = { category: 'Tất cả', fabric: 'Tất cả', maxPrice: 500000, page: 1 };
  let designDraft = {
    productId: 'TS06',
    color: 'Đen',
    sizes: { S: 1, M: 2, L: 2, XL: 0, '2XL': 0 },
    printType: 'In nhiệt',
    printItems: [{ position: 'Mặt trước', detail: '' }],
    images: []
  };
  let notifTab = 'all';
  let accountTab = 'profile';
  let selectedTrackingId = 'DH0123';
  let selectedDesignOrderId = null;
  let selectedMockupVersionIdx = null;
  let selectedMockupAngle = 'front';
  let checkoutShipping = 'Giao hàng tiêu chuẩn';
  let checkoutPayment = 'Chuyển khoản ngân hàng';

  function stepSvg(idx) {
    const icons = [
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
    ];
    return icons[idx] || icons[0];
  }

  function renderStepper(order) {
    const meta = ORDER_STATUS[order.status] || { step: 0 };
    const current = meta.step < 0 ? 0 : meta.step;
    const labels = ['Đã xác nhận', 'Đã thiết kế', 'Đang sản xuất', 'Đang giao hàng', 'Hoàn tất đơn'];
    if (order.status === 'CHO_SAN_XUAT') labels[2] = 'Chờ sản xuất';
    if (order.status === 'DANG_QC') labels[2] = 'Đang QC';
    const pct = Math.max(0, Math.min(100, (current / 4) * 100));
    const dates = labels.map((_, i) => {
      if (i === 0) return formatDate(order.createdAt);
      if (i === 1 && order.versions && order.versions.length) return formatDate(order.versions[order.versions.length - 1].createdAt);
      if (i === 2 && order.history.length >= 3) return formatDate(order.history[order.history.length - 1].time);
      if (i === 4 && order.status === 'HOAN_TAT') return formatDate(order.history[order.history.length - 1].time);
      return '';
    });

    return `
      <div class="stepper">
        <div class="stepper-line"><div class="stepper-line-fill" style="width:${pct}%"></div></div>
        ${labels.map((lbl, idx) => {
          const cls = idx < current ? 'done' : (idx === current ? 'current' : '');
          return `
            <div class="step-node ${cls}">
              <div class="step-circle">${stepSvg(idx)}</div>
              <div class="step-label">${lbl}</div>
              <div class="step-date">${dates[idx]}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function productCardHtml(p, idx) {
    return `
      <article class="product-card" data-reveal="scale" style="transition-delay:${(idx % 5) * 60}ms" data-view-prod="${p.id}">
        <div class="product-thumb">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          <div class="product-quick-actions">
            <button type="button" class="product-quick-btn alt" data-view-prod="${p.id}">Chi tiết</button>
            <button type="button" class="product-quick-btn" data-design-prod="${p.id}">Thiết kế</button>
          </div>
        </div>
        <div class="product-meta">
          <h4 class="product-name">${escapeHtml(p.name)}</h4>
          <div class="product-price">${formatCurrency(p.price)}</div>
          <div class="product-subtag">${escapeHtml(p.fabric)} · ${escapeHtml(p.category)}</div>
        </div>
      </article>
    `;
  }

  function openProductDetailModal(prodId) {
    const p = Store.getDb().products.find((x) => x.id === prodId);
    if (!p) return;
    window.DesInk.App.openModal(
      p.name,
      `
        <div class="grid-2" style="align-items:center">
          <div style="background:#f8fafc;border:1px solid #d9e5f7;border-radius:16px;padding:18px;text-align:center">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" style="max-height:260px;margin:0 auto;object-fit:contain" />
          </div>
          <div>
            <span class="badge badge-blue mb-1">${escapeHtml(p.category)}</span>
            <div style="font-size:26px;font-weight:800;color:#1d6cef;margin:8px 0">${formatCurrency(p.price)} <span style="font-size:13px;font-weight:500;color:#64748b">/ sản phẩm</span></div>
            <p class="text-muted" style="line-height:1.55">${escapeHtml(p.description)}</p>
            <div class="mini-stat-row mb-1" style="cursor:default"><span>Chất liệu</span><strong>${escapeHtml(p.fabric)}</strong></div>
            <div class="mini-stat-row mb-1" style="cursor:default"><span>Màu sắc</span><strong>${escapeHtml(p.color)}</strong></div>
            <div class="mini-stat-row" style="cursor:default"><span>Trạng thái</span><strong class="${p.status === 'Còn hàng' ? 'text-success' : 'text-danger'}">${escapeHtml(p.status)}</strong></div>
          </div>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Đóng</button>
        <button type="button" class="btn btn-primary" id="modal-design-now">Thiết kế theo mẫu này →</button>
      `
    );
    document.getElementById('modal-design-now').onclick = () => {
      designDraft.productId = p.id;
      designDraft.color = mapProductColor(p.color);
      window.DesInk.App.closeModal();
      window.DesInk.App.navigate('customer-custom-design');
    };
  }

  function openQuoteSummaryModal(order, user) {
    const qty = order.totalQty || sumSizes(order.sizes);
    const blankTotal = qty * (order.unitPrice || 0);
    const printTotal = qty * (order.printFeePerUnit || 0);
    const designFee = order.designFee || 0;
    const shippingFee = order.shippingFee || 0;
    const totalAmount = order.totalAmount || (blankTotal + printTotal + designFee + shippingFee);
    const depositAmount = order.depositAmount || Math.round((totalAmount * (order.depositPercent || 30)) / 100);
    window.DesInk.App.openModal(
      `Báo giá đơn hàng ${order.code}`,
      `
        <div style="background:#f8fbff;border:1px solid #d9e5f7;border-radius:12px;padding:12px 16px" class="mb-2">
          <div class="flex-between">
            <strong>${escapeHtml(order.productName)}</strong>
            ${statusBadge(order.status)}
          </div>
          <div class="text-muted mt-1" style="font-size:13px">
            Mã báo giá: <strong>${escapeHtml(order.quoteCode || ('BG-' + String(order.code || order.id).replace(/[^0-9A-Z]/gi, '')))}</strong> · Lập lúc: <strong>${order.quotedAt ? formatDateTime(order.quotedAt) : formatDateTime(order.createdAt)}</strong>
          </div>
          <div class="text-muted mt-1" style="font-size:13px">
            Màu: <strong>${escapeHtml(order.color)}</strong> · Kiểu in: <strong>${escapeHtml(order.printType)}</strong> (${escapeHtml(order.printPosition)})
          </div>
          <div class="text-muted mt-1" style="font-size:13px">Số lượng: <strong>${qty}</strong> (${escapeHtml(sizesText(order.sizes))})</div>
        </div>

        <div class="summary-row"><span>Tiền sản phẩm (${qty} × ${formatCurrency(order.unitPrice || 0)})</span><strong>${formatCurrency(blankTotal)}</strong></div>
        <div class="summary-row"><span>Phí in ${escapeHtml(order.printType)} (${qty} × ${formatCurrency(order.printFeePerUnit || 0)})</span><strong>${formatCurrency(printTotal)}</strong></div>
        <div class="summary-row"><span>Phí thiết kế</span><strong>${formatCurrency(designFee)}</strong></div>
        <div class="summary-row"><span>Phí vận chuyển</span><strong>${formatCurrency(shippingFee)}</strong></div>
        <div class="summary-row summary-total">
          <span>Tổng giá trị đơn hàng:</span>
          <span class="text-primary">${formatCurrency(totalAmount)}</span>
        </div>
        <div style="background:#fff5f5;border:1.5px solid #fecaca;border-radius:12px;padding:12px 16px;margin-top:12px" class="flex-between">
          <div>
            <div class="fw-700" style="color:#991b1b">Số tiền cần cọc (${order.depositPercent || 30}%)</div>
            <div class="text-muted" style="font-size:12.5px">Hạn thanh toán cọc: <strong>48 giờ</strong> kể từ khi lập báo giá (quá hạn đơn tự động hủy)</div>
          </div>
          <strong class="price-red" style="font-size:20px">${formatCurrency(depositAmount)}</strong>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" id="qs-track-btn">Xem lịch sử đơn</button>
        <button type="button" class="btn btn-outline" id="qs-print-btn">🖨 In báo giá</button>
        <button type="button" class="btn btn-primary" id="qs-pay-btn">Thanh toán cọc (${formatCurrency(depositAmount)})</button>
      `,
      'modal-sm'
    );
    document.getElementById('qs-print-btn').onclick = () => {
      window.DesInk.App.closeModal();
      window.DesInk.SharedViews.openInvoicePrintModal(order);
    };
    document.getElementById('qs-track-btn').onclick = () => {
      window.DesInk.App.closeModal();
      selectedTrackingId = order.id;
      window.DesInk.App.navigate('customer-tracking');
    };
    document.getElementById('qs-pay-btn').onclick = () => {
      window.DesInk.App.closeModal();
      openPaymentQrModal(order, 'DEPOSIT', () => {
        const r = Store.payDeposit(order.id, user, 'Chuyển khoản ngân hàng');
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast(`Thanh toán cọc ${order.code} thành công! Đã chuyển tới Nhân viên thiết kế.`, 'success');
        window.DesInk.App.rerender();
      });
    };
  }

  function openPaymentQrModal(order, type, onConfirm) {
    const amount = type === 'DEPOSIT' ? order.depositAmount : Math.max(0, order.totalAmount - (order.depositPaid ? order.depositAmount : 0));
    window.DesInk.App.openModal(
      type === 'DEPOSIT' ? `Thanh toán cọc ${order.code}` : `Thanh toán hoàn tất ${order.code}`,
      `
        <div style="text-align:center">
          <div class="qr-box">
            <svg viewBox="0 0 100 100" width="164" height="164">
              <rect width="100" height="100" fill="#fff"/>
              <rect x="6" y="6" width="26" height="26" fill="none" stroke="#173368" stroke-width="5"/><rect x="13" y="13" width="12" height="12" fill="#173368"/>
              <rect x="68" y="6" width="26" height="26" fill="none" stroke="#173368" stroke-width="5"/><rect x="75" y="13" width="12" height="12" fill="#173368"/>
              <rect x="6" y="68" width="26" height="26" fill="none" stroke="#173368" stroke-width="5"/><rect x="13" y="75" width="12" height="12" fill="#173368"/>
              <rect x="40" y="12" width="6" height="6" fill="#173368"/><rect x="52" y="12" width="6" height="6" fill="#1d6cef"/><rect x="40" y="24" width="18" height="6" fill="#173368"/>
              <rect x="10" y="42" width="12" height="6" fill="#173368"/><rect x="28" y="42" width="12" height="12" fill="#1d6cef"/><rect x="48" y="40" width="6" height="18" fill="#173368"/>
              <rect x="62" y="42" width="14" height="6" fill="#173368"/><rect x="82" y="42" width="10" height="12" fill="#173368"/><rect x="40" y="64" width="14" height="8" fill="#1d6cef"/>
              <rect x="62" y="62" width="8" height="8" fill="#173368"/><rect x="76" y="66" width="16" height="8" fill="#173368"/><rect x="44" y="80" width="20" height="10" fill="#173368"/><rect x="72" y="82" width="18" height="8" fill="#1d6cef"/>
            </svg>
          </div>
          <p class="fw-700" style="font-size:18px;margin:4px 0">Số tiền cần chuyển: <span class="text-danger">${formatCurrency(amount)}</span></p>
          <p class="text-muted" style="font-size:13.5px">Ngân hàng: <strong>Vietcombank</strong> · STK: <strong>1029384756</strong> · Chủ TK: <strong>CONG TY DESINK</strong></p>
          <p class="text-muted" style="font-size:13px">Nội dung CK: <strong>${escapeHtml(order.id)} ${type === 'DEPOSIT' ? 'COC' : 'TT'}</strong></p>
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:10px 14px;font-size:13px;color:#1e3a8a;margin-top:12px">
            Hệ thống mô phỏng đối soát <strong>IPN / Webhook Server-to-Server</strong> (chữ ký Checksum hợp lệ). Nhấn nút bên dưới để xác nhận giao dịch thành công!
          </div>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Để sau</button>
        <button type="button" class="btn btn-success" id="btn-confirm-qr-paid">✓ Xác nhận đã chuyển khoản</button>
      `,
      'modal-sm'
    );
    document.getElementById('btn-confirm-qr-paid').onclick = () => {
      window.DesInk.App.closeModal();
      onConfirm();
    };
  }

  function openCancelModal(order, user) {
    window.DesInk.App.openModal(
      `Yêu cầu hủy đơn ${order.code}`,
      `
        <p class="text-muted">Lưu ý: Chỉ được yêu cầu hủy khi đơn hàng chưa bước vào giai đoạn <strong>Đang sản xuất</strong>. Yêu cầu sẽ được chuyển tới Nhân viên và Quản lý duyệt hoàn cọc.</p>
        <div class="auth-field">
          <label>Lý do hủy đơn <span class="req">*</span></label>
          <textarea id="cancel-reason" class="form-control" placeholder="Nhập lý do muốn hủy đơn hàng..."></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Quay lại</button>
        <button type="button" class="btn btn-danger" id="btn-submit-cancel">Gửi yêu cầu hủy</button>
      `,
      'modal-sm'
    );
    document.getElementById('btn-submit-cancel').onclick = () => {
      const reason = document.getElementById('cancel-reason').value;
      const res = Store.requestCancelOrder(order.id, user, reason);
      if (!res.ok) return window.DesInk.App.toast(res.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast('Đã gửi yêu cầu hủy đơn. Vui lòng chờ Quản lý phê duyệt.', 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderHome(root, user) {
    const db = Store.getDb();
    const myOrders = db.orders.filter((o) => o.customerId === user.id);
    const activeOrders = myOrders.filter((o) => !['HOAN_TAT', 'DA_HUY'].includes(o.status));
    const featured = db.products.filter((p) => p.isActive).slice(0, 5);
    const trackingOrder = myOrders.find((o) => o.id === 'DH0123') || myOrders[0];

    root.innerHTML = `
      <div class="home-top-grid">
        <section class="hero-banner" data-reveal="left">
          <img src="assets/images/hero-banner.png" alt="Thiết kế đồng phục theo yêu cầu — In sắc nét, Chất lượng cao, Giao hàng đúng hẹn" class="hero-bg-img" data-parallax />
          <div class="hero-cta-wrap">
            <button type="button" class="btn btn-primary" id="btn-start-design">Bắt đầu thiết kế ngay →</button>
          </div>
        </section>

        <section class="card account-mini-card card-hover" data-reveal="right">
          <div>
            <h3 class="card-title mb-2">Thông tin tài khoản</h3>
            <div class="account-mini-head">
              <div class="avatar-circle">${escapeHtml(user.name.split(' ').pop().slice(0, 2).toUpperCase())}</div>
              <div>
                <div class="account-mini-name">${escapeHtml(user.name)}</div>
                <div class="account-mini-sub">${escapeHtml(user.phone)}</div>
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <button type="button" class="btn btn-outline btn-sm" id="home-edit-profile" style="width:100%">Chỉnh sửa thông tin</button>
            <div class="mini-stat-row" id="home-go-orders"><span>📦 Đơn hàng</span><strong>${myOrders.length} đơn</strong></div>
            <div class="mini-stat-row" id="home-go-active"><span>⚙️ Đang xử lý</span><strong>${activeOrders.length} đơn</strong></div>
          </div>
        </section>
      </div>

      <section class="card mb-2" data-reveal>
        <div class="card-header">
          <h2 class="card-title">🔥 Sản phẩm nổi bật</h2>
          <button type="button" class="link-more" id="home-see-all-products">Xem tất cả →</button>
        </div>
        <div class="product-grid">
          ${featured.map((p, i) => productCardHtml(p, i)).join('')}
        </div>
      </section>

      ${trackingOrder ? `
        <section class="card card-hover" data-reveal>
          <div class="card-header">
            <h2 class="card-title">Theo dõi đơn hàng ${escapeHtml(trackingOrder.code)} ${statusBadge(trackingOrder.status)}</h2>
            <button type="button" class="link-more" id="home-track-detail">Xem chi tiết →</button>
          </div>
          ${renderStepper(trackingOrder)}
        </section>
      ` : `
        <section class="card card-hover" data-reveal style="text-align:center;padding:28px 20px">
          <h3 style="margin:0 0 6px;color:#173368">Bạn chưa có đơn hàng nào</h3>
          <p class="text-muted" style="margin:0 0 16px">Tài khoản mới của bạn đang sạch hoàn toàn (0 đơn hàng). Hãy tự do chọn mẫu áo hoặc gửi ý tưởng thiết kế đầu tiên!</p>
          <button type="button" class="btn btn-primary" onclick="window.DesInk.App.navigate('customer-custom-design')">✨ Chọn mẫu thiết kế ngay →</button>
        </section>
      `}
    `;

    root.querySelector('#btn-start-design').onclick = () => window.DesInk.App.navigate('customer-custom-design');
    root.querySelector('#home-edit-profile').onclick = () => window.DesInk.App.navigate('shared-account');
    root.querySelector('#home-go-orders').onclick = () => window.DesInk.App.navigate('customer-designs');
    root.querySelector('#home-go-active').onclick = () => window.DesInk.App.navigate('customer-tracking');
    root.querySelector('#home-see-all-products').onclick = () => window.DesInk.App.navigate('customer-products');
    const td = root.querySelector('#home-track-detail');
    if (td && trackingOrder) {
      td.onclick = () => {
        selectedTrackingId = trackingOrder.id;
        window.DesInk.App.navigate('customer-tracking');
      };
    }

    root.querySelectorAll('[data-view-prod]').forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest('[data-design-prod]')) return;
        openProductDetailModal(el.dataset.viewProd);
      };
    });
    root.querySelectorAll('[data-design-prod]').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const p = db.products.find((x) => x.id === el.dataset.designProd);
        if (p) { designDraft.productId = p.id; designDraft.color = mapProductColor(p.color); }
        window.DesInk.App.navigate('customer-custom-design');
      };
    });
  }

  function renderProducts(root, user, searchQuery) {
    const db = Store.getDb();
    const cats = ['Tất cả', 'Áo thun', 'Áo polo'];
    const fabrics = ['Tất cả', 'Cotton 100%', 'CVC 65/35', 'Cá sấu poly', 'PE'];

    const filtered = db.products.filter((p) => {
      if (!p.isActive) return false;
      if (prodState.category !== 'Tất cả' && p.category !== prodState.category) return false;
      if (prodState.fabric !== 'Tất cả' && p.fabric !== prodState.fabric) return false;
      if (p.price > prodState.maxPrice) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.fabric.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const perPage = 10;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (prodState.page > totalPages) prodState.page = 1;
    const pageItems = filtered.slice((prodState.page - 1) * perPage, prodState.page * perPage);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Sản phẩm</h1>
          <p class="page-subtitle">Lia chuột vào danh mục hoặc thẻ sản phẩm để xem nhanh và bắt đầu thiết kế</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-custom-design-top">+ Thiết kế theo yêu cầu</button>
      </div>

      <div class="filter-bar" data-reveal>
        ${cats.map((c) => `<button type="button" class="category-pill ${prodState.category === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        <select id="filter-fabric" class="filter-select" aria-label="Lọc chất liệu">
          ${fabrics.map((f) => `<option value="${escapeHtml(f)}" ${prodState.fabric === f ? 'selected' : ''}>Chất liệu: ${escapeHtml(f)}</option>`).join('')}
        </select>
        <select id="filter-price" class="filter-select" aria-label="Lọc giá">
          <option value="500000" ${prodState.maxPrice === 500000 ? 'selected' : ''}>Giá: Tất cả</option>
          <option value="200000" ${prodState.maxPrice === 200000 ? 'selected' : ''}>Dưới 200.000đ</option>
          <option value="250000" ${prodState.maxPrice === 250000 ? 'selected' : ''}>Dưới 250.000đ</option>
          <option value="360000" ${prodState.maxPrice === 360000 ? 'selected' : ''}>Dưới 360.000đ</option>
        </select>
      </div>

      <div class="card" data-reveal>
        ${pageItems.length ? `
          <div class="product-grid">${pageItems.map((p, i) => productCardHtml(p, i)).join('')}</div>
        ` : `<div class="empty-state">Không tìm thấy sản phẩm phù hợp bộ lọc.</div>`}

        <div class="pagination">
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => `
            <button type="button" class="page-btn ${n === prodState.page ? 'active' : ''}" data-page="${n}">${n}</button>
          `).join('')}
        </div>
      </div>
    `;

    root.querySelector('#btn-custom-design-top').onclick = () => window.DesInk.App.navigate('customer-custom-design');
    root.querySelectorAll('[data-cat]').forEach((b) => {
      b.onclick = () => { prodState.category = b.dataset.cat; prodState.page = 1; renderProducts(root, user, searchQuery); window.DesInk.App.refreshReveal(); };
    });
    root.querySelector('#filter-fabric').onchange = (e) => { prodState.fabric = e.target.value; prodState.page = 1; renderProducts(root, user, searchQuery); window.DesInk.App.refreshReveal(); };
    root.querySelector('#filter-price').onchange = (e) => { prodState.maxPrice = parseInt(e.target.value, 10); prodState.page = 1; renderProducts(root, user, searchQuery); window.DesInk.App.refreshReveal(); };
    root.querySelectorAll('[data-page]').forEach((b) => {
      b.onclick = () => { prodState.page = parseInt(b.dataset.page, 10); renderProducts(root, user, searchQuery); window.scrollTo({ top: 0, behavior: 'smooth' }); window.DesInk.App.refreshReveal(); };
    });
    root.querySelectorAll('[data-view-prod]').forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest('[data-design-prod]')) return;
        openProductDetailModal(el.dataset.viewProd);
      };
    });
    root.querySelectorAll('[data-design-prod]').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const p = db.products.find((x) => x.id === el.dataset.designProd);
        if (p) { designDraft.productId = p.id; designDraft.color = mapProductColor(p.color); }
        window.DesInk.App.navigate('customer-custom-design');
      };
    });
  }

  function renderCustomDesign(root, user) {
    const db = Store.getDb();
    const activeProds = db.products.filter((p) => p.isActive);
    const prod = activeProds.find((p) => p.id === designDraft.productId) || activeProds[0];
    const totalQty = sumSizes(designDraft.sizes);
    if (!PRESET_COLORS.includes(designDraft.color)) {
      designDraft.color = mapProductColor(prod.color);
    }
    if (!Array.isArray(designDraft.printItems) || !designDraft.printItems.length) {
      designDraft.printItems = [{ position: 'Mặt trước', detail: '' }];
    }

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div class="page-title-wrap">
          <button type="button" class="back-btn" id="cd-back" title="Quay lại" aria-label="Quay lại">${backChevronSvg()}</button>
          <div>
            <h1 class="page-title">Thiết kế theo yêu cầu</h1>
            <p class="page-subtitle">Đồng bộ tự động tổng số lượng theo bảng Size — báo giá chính thức sẽ do Nhân viên gửi</p>
          </div>
        </div>
      </div>

      <div class="card" data-reveal>
        <h3 class="card-title mb-2">1. Chọn sản phẩm</h3>
        <div class="order-card-item" style="margin-bottom:20px">
          <img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" class="order-thumb" />
          <div class="order-card-body">
            <div class="grid-2">
              <div>
                <select id="cd-product" class="form-control">
                  ${activeProds.map((p) => `<option value="${p.id}" ${p.id === prod.id ? 'selected' : ''}>${escapeHtml(p.name)} — ${formatCurrency(p.price)}</option>`).join('')}
                </select>
                <div class="mt-1 flex gap-2 flex-wrap">
                  <span class="badge badge-gray">Chất liệu: ${escapeHtml(prod.fabric)}</span>
                  <span class="badge badge-blue">Đơn giá sản phẩm: ${formatCurrency(prod.price)}</span>
                </div>
              </div>
              <div>
                <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px">Chọn màu sắc <span class="req">*</span></label>
                <select id="cd-color" class="form-control">
                  ${PRESET_COLORS.map((c) => `<option value="${escapeHtml(c)}" ${designDraft.color === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>
          <div style="text-align:center">
            <div style="font-size:12.5px;font-weight:600;margin-bottom:6px">Tổng số lượng</div>
            <div class="qty-control">
              <button type="button" id="cd-qty-minus">−</button>
              <span id="cd-total-qty">${totalQty}</span>
              <button type="button" id="cd-qty-plus">+</button>
            </div>
          </div>
        </div>

        <h3 class="card-title mb-1">2. Phân bổ Size (tự động cộng tổng)</h3>
        <div class="table-wrap mb-2">
          <table class="size-table">
            <thead>
              <tr><th>Size</th>${SIZES.map((s) => `<th>${s}</th>`).join('')}</tr>
            </thead>
            <tbody>
              <tr>
                <td class="fw-700">Số lượng</td>
                ${SIZES.map((s) => `<td><input type="number" min="0" class="size-input" data-size="${s}" value="${designDraft.sizes[s] || 0}" /></td>`).join('')}
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex-between mb-1">
          <div>
            <h3 class="card-title">3. Mô tả ý tưởng và Tải ảnh tham khảo <span class="req">*</span></h3>
            <p class="text-muted" style="font-size:12.5px;margin:2px 0 0">Bắt buộc nhập đầy đủ thông tin (tải ít nhất 1 ảnh tham khảo HOẶC nhập mô tả chi tiết)</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="cd-add-desc">+ Thêm mô tả</button>
        </div>
        <div class="grid-2 mb-2" style="align-items:start">
          <label class="upload-zone" for="cd-file">
            <input id="cd-file" type="file" accept="image/*" multiple class="hidden" />
            <svg width="42" height="42" viewBox="0 0 24 24" fill="currentColor"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
            <strong>Tải ảnh logo / ý tưởng lên</strong>
            <span style="font-size:12.5px;color:#64748b">Hỗ trợ PNG, JPG, PDF, AI, PSD (≤ 50MB)</span>
            <div class="upload-preview-list" id="cd-previews">
              ${designDraft.images.map((src) => `<img src="${src}" alt="Preview" />`).join('')}
            </div>
          </label>
          <div id="cd-print-items">
            ${designDraft.printItems.map((item, i) => `
              <div class="print-item-row">
                <div class="flex-between mb-1" style="gap:10px">
                  <div style="flex:1">
                    <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:4px">Vị trí in ${designDraft.printItems.length > 1 ? `#${i + 1}` : ''} <span class="req">*</span></label>
                    <select class="form-control" style="height:40px" data-item-pos="${i}">
                      ${PRINT_ITEM_POSITIONS.map((pos) => `<option value="${escapeHtml(pos)}" ${item.position === pos ? 'selected' : ''}>${escapeHtml(pos)}</option>`).join('')}
                    </select>
                  </div>
                  ${designDraft.printItems.length > 1 ? `<button type="button" class="btn btn-danger btn-sm" style="margin-top:20px;padding:0 12px;height:40px" data-item-del="${i}" title="Xóa mô tả này">×</button>` : ''}
                </div>
                <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:4px">Mô tả chi tiết</label>
                <textarea class="form-control" style="min-height:76px" data-item-detail="${i}" placeholder="Nhập ý tưởng màu sắc, font chữ, kích thước hình in cho vị trí ${escapeHtml(item.position)}...">${escapeHtml(item.detail)}</textarea>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="auth-field mb-2" style="max-width:420px">
          <label>Kiểu in <span class="req">*</span></label>
          <select id="cd-print-type" class="form-control">
            ${PRINT_TYPES.map((t) => `<option value="${escapeHtml(t)}" ${designDraft.printType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>

        <div id="cd-error" class="auth-error hidden mb-2"></div>

        <div style="text-align:center;margin-top:8px">
          <button type="button" class="btn btn-primary" id="cd-submit" style="min-width:240px;height:48px;font-size:16px">Gửi yêu cầu thiết kế</button>
        </div>
      </div>
    `;

    root.querySelector('#cd-back').onclick = () => window.DesInk.App.navigate('customer-products');
    root.querySelector('#cd-product').onchange = (e) => {
      designDraft.productId = e.target.value;
      const np = activeProds.find((p) => p.id === e.target.value);
      if (np) designDraft.color = mapProductColor(np.color);
      renderCustomDesign(root, user);
      window.DesInk.App.refreshReveal();
    };
    root.querySelector('#cd-color').onchange = (e) => { designDraft.color = e.target.value; };
    root.querySelector('#cd-print-type').onchange = (e) => { designDraft.printType = e.target.value; };

    function updateQtyDisplay() {
      const q = sumSizes(designDraft.sizes);
      const el = root.querySelector('#cd-total-qty');
      if (el) el.textContent = q;
    }

    root.querySelectorAll('.size-input').forEach((inp) => {
      inp.oninput = () => {
        designDraft.sizes[inp.dataset.size] = Math.max(0, parseInt(inp.value, 10) || 0);
        updateQtyDisplay();
      };
    });

    root.querySelector('#cd-qty-plus').onclick = () => {
      designDraft.sizes.M = (designDraft.sizes.M || 0) + 1;
      root.querySelector('[data-size="M"]').value = designDraft.sizes.M;
      updateQtyDisplay();
    };
    root.querySelector('#cd-qty-minus').onclick = () => {
      for (const s of ['M', 'L', 'S', 'XL', '2XL']) {
        if ((designDraft.sizes[s] || 0) > 0) {
          designDraft.sizes[s] -= 1;
          root.querySelector(`[data-size="${s}"]`).value = designDraft.sizes[s];
          break;
        }
      }
      updateQtyDisplay();
    };

    root.querySelector('#cd-add-desc').onclick = () => {
      const used = new Set(designDraft.printItems.map((x) => x.position));
      const nextPos = PRINT_ITEM_POSITIONS.find((p) => !used.has(p)) || PRINT_ITEM_POSITIONS[0];
      designDraft.printItems.push({ position: nextPos, detail: '' });
      renderCustomDesign(root, user);
      window.DesInk.App.refreshReveal();
    };
    root.querySelectorAll('[data-item-pos]').forEach((sel) => {
      sel.onchange = () => {
        const idx = parseInt(sel.dataset.itemPos, 10);
        if (designDraft.printItems[idx]) designDraft.printItems[idx].position = sel.value;
      };
    });
    root.querySelectorAll('[data-item-detail]').forEach((ta) => {
      ta.oninput = () => {
        const idx = parseInt(ta.dataset.itemDetail, 10);
        if (designDraft.printItems[idx]) designDraft.printItems[idx].detail = ta.value;
      };
    });
    root.querySelectorAll('[data-item-del]').forEach((btn) => {
      btn.onclick = () => {
        const idx = parseInt(btn.dataset.itemDel, 10);
        if (designDraft.printItems.length > 1) {
          designDraft.printItems.splice(idx, 1);
          renderCustomDesign(root, user);
          window.DesInk.App.refreshReveal();
        }
      };
    });

    root.querySelector('#cd-file').onchange = (e) => {
      const files = Array.from(e.target.files || []).slice(0, 4);
      files.forEach((f) => {
        const reader = new FileReader();
        reader.onload = () => {
          designDraft.images.push(reader.result);
          const wrap = root.querySelector('#cd-previews');
          if (wrap) wrap.innerHTML = designDraft.images.map((s) => `<img src="${s}" alt="Preview" />`).join('');
        };
        reader.readAsDataURL(f);
      });
    };

    root.querySelector('#cd-submit').onclick = () => {
      const errBox = root.querySelector('#cd-error');
      const showErr = (msg) => {
        if (errBox) {
          errBox.textContent = msg;
          errBox.classList.remove('hidden');
        }
        window.DesInk.App.toast(msg, 'error');
      };

      const positions = Array.from(new Set(designDraft.printItems.map((x) => x.position).filter(Boolean)));
      const combinedNote = designDraft.printItems
        .filter((x) => String(x.detail || '').trim())
        .map((x) => `[${x.position}]: ${x.detail.trim()}`)
        .join('\n');

      if (!prod) return showErr('Vui lòng chọn sản phẩm.');
      if (!String(designDraft.color || '').trim()) return showErr('Vui lòng chọn màu sắc yêu cầu.');
      if (sumSizes(designDraft.sizes) <= 0) return showErr('Vui lòng nhập ít nhất 1 áo trong bảng Size.');
      if (!String(designDraft.printType || '').trim()) return showErr('Vui lòng chọn kiểu in.');
      if (!positions.length) return showErr('Vui lòng chọn vị trí in.');
      if (!designDraft.images.length && !combinedNote.trim()) {
        return showErr('Vui lòng tải lên ít nhất 1 ảnh tham khảo HOẶC nhập mô tả chi tiết yêu cầu.');
      }

      if (errBox) errBox.classList.add('hidden');
      const res = Store.createDesignRequest(user, {
        productId: prod.id,
        color: designDraft.color,
        sizes: Object.assign({}, designDraft.sizes),
        printType: designDraft.printType,
        printPosition: positions.join(', '),
        note: combinedNote,
        referenceImages: designDraft.images.slice()
      });
      if (!res.ok) return showErr(res.error);
      window.DesInk.App.toast(`Đã gửi yêu cầu thiết kế ${res.order.code}!`, 'success');
      designDraft.printItems = [{ position: 'Mặt trước', detail: '' }];
      designDraft.images = [];
      window.DesInk.App.navigate('customer-designs');
    };
  }

  function renderMyDesigns(root, user) {
    const db = Store.getDb();
    const myOrders = db.orders.filter((o) => o.customerId === user.id);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Đơn thiết kế của tôi</h1>
          <p class="page-subtitle">Theo dõi báo giá cọc, xem mẫu mockup 4 góc, duyệt phiên bản và đặt hàng sản xuất</p>
        </div>
        <button type="button" class="btn btn-primary" id="md-new">+ Tạo yêu cầu thiết kế mới</button>
      </div>

      <div data-reveal>
        ${myOrders.length ? myOrders.map((o) => {
          const p = db.products.find((x) => x.id === o.productId);
          const img = (o.referenceImages && o.referenceImages[0]) || (p && p.image) || 'assets/images/blank-tee-black.png';
          const canCancel = ORDER_STATUS[o.status] && ORDER_STATUS[o.status].canCancel;
          return `
            <div class="order-card-item">
              <img src="${escapeHtml(img)}" alt="${escapeHtml(o.productName)}" class="order-thumb" />
              <div class="order-card-body">
                <div class="flex gap-2" style="align-items:center;flex-wrap:wrap">
                  <strong style="font-size:17px">${escapeHtml(o.productName)}</strong>
                  <span class="badge badge-gray">${escapeHtml(o.code)}</span>
                </div>
                <div class="text-muted mt-1" style="font-size:13.5px">
                  Màu: <strong>${escapeHtml(o.color)}</strong> · Số lượng: <strong>${o.totalQty}</strong> (${escapeHtml(sizesText(o.sizes))})
                </div>
                <div class="mt-1 flex gap-2 flex-wrap" style="font-size:13px">
                  <span>Tổng ước tính: <strong class="text-primary">${o.totalAmount > 0 ? formatCurrency(o.totalAmount) : 'Chờ báo giá'}</strong></span>
                  ${o.depositAmount > 0 ? `<span>· Cọc (${o.depositPercent}%): <strong>${formatCurrency(o.depositAmount)}</strong> ${o.depositPaid ? '<span class="text-success">(Đã cọc)</span>' : '<span class="text-danger">(Chưa cọc)</span>'}</span>` : ''}
                </div>
              </div>
              <div class="order-card-actions">
                ${statusBadge(o.status)}
                <div class="flex gap-2 flex-wrap" style="justify-content:flex-end">
                  ${o.status === 'CHO_THANH_TOAN_COC'
                    ? `<button type="button" class="btn btn-primary btn-sm" data-view-quote="${o.id}">Xem báo giá</button>`
                    : `
                      ${['CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA'].includes(o.status) || (o.versions && o.versions.length) ? `<button type="button" class="btn btn-outline btn-sm" data-view-mockup="${o.id}">Xem mẫu (${o.versions.length} bản)</button>` : ''}
                      ${o.status === 'DA_DUYET_MAU' ? `<button type="button" class="btn btn-success btn-sm" data-go-checkout="${o.id}">Đặt hàng ngay →</button>` : ''}
                      <button type="button" class="btn btn-ghost btn-sm" data-track-order="${o.id}">Theo dõi</button>
                    `}
                  ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-order="${o.id}">Hủy đơn</button>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('') : `<div class="card empty-state"><p>Bạn chưa có yêu cầu thiết kế nào.</p><button type="button" class="btn btn-primary btn-sm mt-1" onclick="window.DesInk.App.navigate('customer-custom-design')">+ Tạo yêu cầu thiết kế đầu tiên</button></div>`}
      </div>
    `;

    root.querySelector('#md-new').onclick = () => window.DesInk.App.navigate('customer-custom-design');
    root.querySelectorAll('[data-view-quote]').forEach((b) => {
      b.onclick = () => {
        const o = db.orders.find((x) => x.id === b.dataset.viewQuote);
        if (o) openQuoteSummaryModal(o, user);
      };
    });
    root.querySelectorAll('[data-view-mockup]').forEach((b) => {
      b.onclick = () => {
        selectedDesignOrderId = b.dataset.viewMockup;
        selectedMockupVersionIdx = null;
        selectedMockupAngle = 'front';
        window.DesInk.App.navigate('customer-mockup');
      };
    });
    root.querySelectorAll('[data-go-checkout]').forEach((b) => {
      b.onclick = () => {
        selectedDesignOrderId = b.dataset.goCheckout;
        window.DesInk.App.navigate('customer-checkout');
      };
    });
    root.querySelectorAll('[data-track-order]').forEach((b) => {
      b.onclick = () => {
        selectedTrackingId = b.dataset.trackOrder;
        window.DesInk.App.navigate('customer-tracking');
      };
    });
    root.querySelectorAll('[data-cancel-order]').forEach((b) => {
      b.onclick = () => {
        const o = db.orders.find((x) => x.id === b.dataset.cancelOrder);
        if (o) openCancelModal(o, user);
      };
    });
  }

  function renderMockupViewer(root, user) {
    const db = Store.getDb();
    const o = db.orders.find((x) => x.id === selectedDesignOrderId) || db.orders.find((x) => x.customerId === user.id && x.versions && x.versions.length);
    if (!o || !o.versions || !o.versions.length) {
      root.innerHTML = `<div class="card empty-state">Chưa có mẫu thiết kế nào để xem. <button class="btn btn-primary btn-sm mt-2" onclick="window.DesInk.App.navigate('customer-designs')">Quay lại</button></div>`;
      return;
    }
    const vIdx = selectedMockupVersionIdx != null && o.versions[selectedMockupVersionIdx] ? selectedMockupVersionIdx : o.versions.length - 1;
    const ver = o.versions[vIdx];
    const angleMap = { front: 'Mặt trước', back: 'Mặt sau', right: 'Tay phải', left: 'Tay trái' };
    const imgSrc = (ver.angles && ver.angles[selectedMockupAngle]) || ver.angles.front;
    const canRevise = ['CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA', 'DA_DUYET_MAU'].includes(o.status);
    const isApproved = o.status === 'DA_DUYET_MAU';

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div class="page-title-wrap">
          <button type="button" class="back-btn" id="mk-back" title="Quay lại" aria-label="Quay lại">${backChevronSvg()}</button>
          <div>
            <h1 class="page-title">Xem mẫu thiết kế ${escapeHtml(o.code)}</h1>
            <p class="page-subtitle">${escapeHtml(o.productName)} · ${escapeHtml(ver.label)} ${ver.isFinal ? '• <strong class="text-success">Đã chốt Is_Final</strong>' : ''}</p>
          </div>
        </div>
        ${statusBadge(o.status)}
      </div>

      <div class="card" data-reveal>
        <div class="angle-tabs">
          ${Object.entries(angleMap).map(([k, lbl]) => `
            <button type="button" class="angle-tab ${selectedMockupAngle === k ? 'active' : ''}" data-angle="${k}">${lbl}</button>
          `).join('')}
        </div>

        <div class="mockup-stage">
          <img src="${escapeHtml(imgSrc)}" alt="${angleMap[selectedMockupAngle]}" />
        </div>

        <div class="mb-2" style="background:#f8fbff;border:1px solid #d9e5f7;border-radius:12px;padding:12px 16px">
          <div><strong>Ghi chú từ Nhân viên (${escapeHtml(ver.author)}):</strong> ${escapeHtml(ver.note)}</div>
          <div class="text-muted mt-1" style="font-size:13px">File in gốc: <code>${escapeHtml(ver.vectorFile)}</code> · Cập nhật: ${formatDateTime(ver.createdAt)}</div>
          ${ver.customerFeedback ? `<div class="mt-1 text-danger" style="font-size:13.5px"><strong>Phản hồi chỉnh sửa trước đó:</strong> ${escapeHtml(ver.customerFeedback)}</div>` : ''}
          ${ver.feedbackImage ? `<div class="mt-1"><div class="text-muted" style="font-size:12px;margin-bottom:4px"><strong>Ảnh tham khảo bạn đã gửi kèm:</strong></div><img src="${escapeHtml(ver.feedbackImage)}" alt="Ảnh phản hồi chỉnh sửa" style="max-height:110px;border-radius:8px;border:1px solid #cbd5e1;background:#fff" /></div>` : ''}
        </div>

        <h4 style="margin:0 0 10px">Lịch sử các phiên bản</h4>
        <div class="mb-2">
          ${o.versions.map((v, i) => `
            <div class="version-row ${i === vIdx ? 'active' : ''}" data-ver-idx="${i}">
              <div>
                <strong>${escapeHtml(v.label)}</strong> — ${formatDateTime(v.createdAt)}
                <span class="text-muted" style="font-size:13px"> · ${escapeHtml(v.vectorFile)}</span>
              </div>
              <div>
                ${v.isFinal ? `<span class="badge badge-green">Đã duyệt (Final)</span>` : (v.customerFeedback ? `<span class="badge badge-orange">Đã yêu cầu sửa</span>` : `<span class="badge badge-blue">Xem bản này</span>`)}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="flex-between flex-wrap gap-2 mt-3" style="justify-content:center;gap:22px">
          <button type="button" class="btn btn-outline" id="btn-req-rev" style="min-width:210px;height:48px" ${canRevise ? '' : 'disabled title="Đơn đã chuyển sản xuất nên không thể chỉnh sửa mẫu"'}>Yêu cầu chỉnh sửa</button>
          ${!isApproved && canRevise ? `
            <button type="button" class="btn btn-primary" id="btn-approve-design" style="min-width:210px;height:48px">✓ Xác nhận duyệt mẫu</button>
          ` : isApproved ? `
            <button type="button" class="btn btn-success" id="btn-proceed-order" style="min-width:240px;height:48px">Tiến hành đặt hàng →</button>
          ` : `
            <button type="button" class="btn btn-primary" id="btn-track-from-mockup" style="min-width:220px;height:48px">Theo dõi đơn hàng →</button>
          `}
        </div>
      </div>
    `;

    root.querySelector('#mk-back').onclick = () => window.DesInk.App.navigate('customer-designs');
    root.querySelectorAll('[data-angle]').forEach((b) => {
      b.onclick = () => { selectedMockupAngle = b.dataset.angle; renderMockupViewer(root, user); window.DesInk.App.refreshReveal(); };
    });
    root.querySelectorAll('[data-ver-idx]').forEach((row) => {
      row.onclick = () => { selectedMockupVersionIdx = parseInt(row.dataset.verIdx, 10); renderMockupViewer(root, user); window.DesInk.App.refreshReveal(); };
    });
    const revBtn = root.querySelector('#btn-req-rev');
    if (revBtn && canRevise) {
      revBtn.onclick = () => {
        let revImgData = '';
        window.DesInk.App.openModal(
          `Yêu cầu chỉnh sửa — ${o.code} (${ver.label})`,
          `
            <div class="mb-2 text-muted">${escapeHtml(o.productName)} · Khách hàng: <strong>${escapeHtml(user.name)}</strong></div>
            ${isApproved ? `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:10px 12px;font-size:13px;color:#9a3412" class="mb-2">Mẫu này đang ở trạng thái <strong>Đã duyệt</strong>. Gửi yêu cầu chỉnh sửa sẽ mở khóa duyệt để Nhân viên cập nhật phiên bản mới.</div>` : ''}
            <div class="auth-field">
              <label>Mô tả chi tiết điểm cần chỉnh sửa <span class="req">*</span></label>
              <textarea id="rev-text" class="form-control" placeholder="Vd: Đổi màu viền cổ áo đậm hơn, tăng kích thước logo mặt trước..."></textarea>
            </div>
            <div class="auth-field">
              <label>Hình ảnh tham khảo đính kèm (tùy chọn)</label>
              <input type="file" id="rev-img" class="form-control" accept="image/png,image/jpeg,image/webp" style="padding-top:8px" />
              <div id="rev-img-preview" class="mt-1"></div>
            </div>
          `,
          `
            <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Hủy</button>
            <button type="button" class="btn btn-primary" id="btn-send-rev">Gửi yêu cầu chỉnh sửa</button>
          `,
          'modal-sm'
        );
        const revImgInput = document.getElementById('rev-img');
        if (revImgInput) {
          revImgInput.onchange = (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) { revImgData = ''; document.getElementById('rev-img-preview').innerHTML = ''; return; }
            const reader = new FileReader();
            reader.onload = (ev) => {
              const rawUrl = ev.target.result;
              const img = new Image();
              img.onload = () => {
                const maxDim = 720;
                const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * ratio));
                canvas.height = Math.max(1, Math.round(img.height * ratio));
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                revImgData = canvas.toDataURL('image/jpeg', 0.78);
                document.getElementById('rev-img-preview').innerHTML = `<img src="${revImgData}" alt="Xem trước ảnh phản hồi" style="max-height:90px;border-radius:8px;border:1px solid #cbd5e1" />`;
              };
              img.onerror = () => { revImgData = rawUrl; };
              img.src = rawUrl;
            };
            reader.readAsDataURL(file);
          };
        }
        document.getElementById('btn-send-rev').onclick = () => {
          const r = Store.customerRequestRevision(o.id, user, document.getElementById('rev-text').value, revImgData || undefined);
          if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
          window.DesInk.App.closeModal();
          window.DesInk.App.toast('Đã gửi phản hồi chỉnh sửa tới Nhân viên!', 'success');
          window.DesInk.App.navigate('customer-designs');
        };
      };
    }
    const appBtn = root.querySelector('#btn-approve-design');
    if (appBtn) {
      appBtn.onclick = () => {
        const r = Store.customerApproveDesign(o.id, user);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast('Đã duyệt mẫu và khóa file in! Hãy chốt đơn đặt hàng.', 'success');
        selectedDesignOrderId = o.id;
        window.DesInk.App.navigate('customer-checkout');
      };
    }
    const poBtn = root.querySelector('#btn-proceed-order');
    if (poBtn) {
      poBtn.onclick = () => {
        selectedDesignOrderId = o.id;
        window.DesInk.App.navigate('customer-checkout');
      };
    }
    const trkMkBtn = root.querySelector('#btn-track-from-mockup');
    if (trkMkBtn) {
      trkMkBtn.onclick = () => {
        selectedTrackingId = o.id;
        window.DesInk.App.navigate('customer-tracking');
      };
    }
  }

  function renderCheckout(root, user) {
    const db = Store.getDb();
    const o = db.orders.find((x) => x.id === selectedDesignOrderId) || db.orders.find((x) => x.customerId === user.id && x.status === 'DA_DUYET_MAU');
    if (!o) {
      root.innerHTML = `<div class="card empty-state">Không có đơn đã duyệt mẫu chờ đặt hàng. <button class="btn btn-primary btn-sm mt-2" onclick="window.DesInk.App.navigate('customer-designs')">Xem đơn của tôi</button></div>`;
      return;
    }

    const totalQty = sumSizes(o.sizes);
    const shipFee = checkoutShipping === 'Nhận tại cửa hàng' ? 0 : 25000;
    const calc = Store.calculateOrderTotals({
      qty: totalQty,
      unitPrice: o.unitPrice,
      printType: o.printType,
      designFee: o.designFee,
      shippingFee: shipFee,
      depositPaidAmount: o.depositPaid ? o.depositAmount : 0
    });
    const addr = (user.addresses && user.addresses[0] && user.addresses[0].detail) || o.address;
    const img = (o.versions && o.versions[o.versions.length - 1] && o.versions[o.versions.length - 1].angles.front) || 'assets/images/mockup-hanoi.png';

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div class="page-title-wrap">
          <button type="button" class="back-btn" id="co-back" title="Quay lại" aria-label="Quay lại">${backChevronSvg()}</button>
          <div>
            <h1 class="page-title">Đặt hàng và Thanh toán ${escapeHtml(o.code)}</h1>
            <p class="page-subtitle">Công thức tự động: Sản phẩm + In + Thiết kế + Vận chuyển − Tiền cọc đã thanh toán</p>
          </div>
        </div>
      </div>

      <div class="checkout-grid" data-reveal>
        <section class="card panel-blue-header">
          <div class="panel-head">Thông tin giao hàng</div>
          <div class="panel-body">
            <div class="grid-2">
              <div class="auth-field">
                <label>Họ và tên người nhận</label>
                <input id="co-name" class="form-control" value="${escapeHtml(user.name)}" />
              </div>
              <div class="auth-field">
                <label>Số điện thoại</label>
                <input id="co-phone" class="form-control" value="${escapeHtml(user.phone)}" />
              </div>
            </div>
            <div class="auth-field">
              <label>Địa chỉ giao hàng</label>
              <input id="co-addr" class="form-control" value="${escapeHtml(addr)}" />
            </div>
            <div class="auth-field">
              <label>Phương thức giao hàng</label>
              <div class="option-cards">
                <button type="button" class="option-card ${checkoutShipping === 'Giao hàng tiêu chuẩn' ? 'selected' : ''}" data-ship="Giao hàng tiêu chuẩn">
                  <div class="fw-700">Giao hàng tiêu chuẩn</div>
                  <div class="text-primary mt-1 fw-700">25.000đ</div>
                </button>
                <button type="button" class="option-card ${checkoutShipping === 'Nhận tại cửa hàng' ? 'selected' : ''}" data-ship="Nhận tại cửa hàng">
                  <div class="fw-700">Nhận tại cửa hàng</div>
                  <div class="text-success mt-1 fw-700">Miễn phí</div>
                </button>
              </div>
            </div>
            <div class="auth-field">
              <label>Phương thức thanh toán</label>
              <div class="option-cards">
                <button type="button" class="option-card ${checkoutPayment === 'Chuyển khoản ngân hàng' ? 'selected' : ''}" data-pay="Chuyển khoản ngân hàng">
                  <div class="fw-700">Chuyển khoản ngân hàng (QR)</div>
                </button>
                <button type="button" class="option-card ${checkoutPayment === 'Ví điện tử' ? 'selected' : ''}" data-pay="Ví điện tử">
                  <div class="fw-700">Ví điện tử (MoMo / VNPAY)</div>
                </button>
              </div>
            </div>
            <div class="auth-field">
              <label>Ghi chú đơn hàng</label>
              <textarea id="co-note" class="form-control" placeholder="Nhập ghi chú nếu có...">${escapeHtml(o.note)}</textarea>
            </div>
          </div>
        </section>

        <section class="card panel-blue-header">
          <div class="panel-head">Đơn hàng</div>
          <div class="panel-body">
            <div class="order-card-item" style="padding:12px">
              <img src="${escapeHtml(img)}" alt="${escapeHtml(o.productName)}" class="order-thumb" style="width:74px;height:74px" />
              <div class="order-card-body">
                <strong>${escapeHtml(o.productName)}</strong>
                <div class="text-muted" style="font-size:13px">Màu: ${escapeHtml(o.color)} · SL: ${totalQty}</div>
                <div class="text-muted" style="font-size:12.5px">Size: ${escapeHtml(sizesText(o.sizes))}</div>
              </div>
              <strong class="text-primary">${formatCurrency(o.unitPrice)}</strong>
            </div>

            <div class="mt-2">
              <div class="summary-row"><span>Tiền sản phẩm (${totalQty} × ${formatCurrency(o.unitPrice)})</span><strong>${formatCurrency(calc.blankTotal)}</strong></div>
              <div class="summary-row"><span>Phí in ${escapeHtml(o.printType)} (${totalQty} × ${formatCurrency(calc.printFeePerUnit)})</span><strong>${formatCurrency(calc.printTotal)}</strong></div>
              <div class="summary-row"><span>Phí thiết kế</span><strong>${formatCurrency(calc.designFee)}</strong></div>
              <div class="summary-row"><span>Phí vận chuyển</span><strong>${formatCurrency(calc.shippingFee)}</strong></div>
              <div class="summary-row"><span>Tiền cọc đã thanh toán</span><strong class="text-success">−${formatCurrency(calc.depositPaidAmount)}</strong></div>
              <div class="summary-row summary-total">
                <span>Cần thanh toán:</span>
                <span class="price-red">${formatCurrency(calc.remainingAmount)}</span>
              </div>
            </div>

            <button type="button" class="btn btn-primary mt-2" id="btn-place-order" style="width:100%;height:48px;font-size:16px">Đặt hàng và Thanh toán</button>
          </div>
        </section>
      </div>
    `;

    root.querySelector('#co-back').onclick = () => window.DesInk.App.navigate('customer-designs');
    root.querySelectorAll('[data-ship]').forEach((b) => {
      b.onclick = () => { checkoutShipping = b.dataset.ship; renderCheckout(root, user); window.DesInk.App.refreshReveal(); };
    });
    root.querySelectorAll('[data-pay]').forEach((b) => {
      b.onclick = () => { checkoutPayment = b.dataset.pay; renderCheckout(root, user); window.DesInk.App.refreshReveal(); };
    });
    root.querySelector('#btn-place-order').onclick = () => {
      const form = {
        receiver: root.querySelector('#co-name').value,
        phone: root.querySelector('#co-phone').value,
        address: root.querySelector('#co-addr').value,
        shippingMethod: checkoutShipping,
        paymentMethod: checkoutPayment,
        note: root.querySelector('#co-note').value,
        sizes: o.sizes
      };
      openPaymentQrModal(Object.assign({}, o, { totalAmount: calc.totalAmount }), 'FINAL', () => {
        const res = Store.customerPlaceFinalOrder(o.id, user, form);
        if (!res.ok) return window.DesInk.App.toast(res.error, 'error');
        window.DesInk.App.toast(
          res.invCheck.missing
            ? `Đặt hàng ${o.code} thành công! Đơn tạm chờ bổ sung vật liệu trong kho.`
            : `Đặt hàng ${o.code} thành công! Đã chuyển xuống xưởng sản xuất.`,
          'success',
          5000
        );
        selectedTrackingId = o.id;
        window.DesInk.App.navigate('customer-tracking');
      });
    };
  }

  function renderTracking(root, user) {
    const db = Store.getDb();
    const myOrders = db.orders.filter((o) => o.customerId === user.id);
    const o = myOrders.find((x) => x.id === selectedTrackingId) || myOrders[0];
    if (!o) {
      root.innerHTML = `<div class="card empty-state"><p>Bạn chưa có đơn hàng nào để theo dõi.</p><button type="button" class="btn btn-primary btn-sm mt-1" onclick="window.DesInk.App.navigate('customer-custom-design')">Bắt đầu thiết kế ngay →</button></div>`;
      return;
    }
    const canCancel = ORDER_STATUS[o.status] && ORDER_STATUS[o.status].canCancel;
    const img = (o.versions && o.versions[o.versions.length - 1] && o.versions[o.versions.length - 1].angles.front) || (o.referenceImages && o.referenceImages[0]) || 'assets/images/mockup-hanoi.png';
    const remaining = Math.max(0, o.totalAmount - (o.depositPaid ? o.depositAmount : 0));

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div class="page-title-wrap">
          <button type="button" class="back-btn" id="tr-back" title="Quay lại" aria-label="Quay lại">${backChevronSvg()}</button>
          <div>
            <h1 class="page-title">Theo dõi đơn hàng</h1>
            <p class="page-subtitle">Cập nhật xuyên suốt từ xác nhận, thiết kế, sản xuất đến giao hàng</p>
          </div>
        </div>
        <select id="tr-order-select" class="filter-select" aria-label="Chọn đơn hàng">
          ${myOrders.map((x) => `<option value="${x.id}" ${x.id === o.id ? 'selected' : ''}>${escapeHtml(x.code)} — ${escapeHtml(ORDER_STATUS[x.status]?.label || x.status)}</option>`).join('')}
        </select>
      </div>

      <section class="tracking-hero" data-reveal>
        <div class="tracking-hero-left">
          <img src="assets/images/truck-banner.png" alt="Giao hàng DesInk" />
          <div>
            <div class="flex gap-2 flex-wrap" style="align-items:center">
              <strong style="font-size:20px;color:#173368">Mã đơn hàng ${escapeHtml(o.code)}</strong>
              ${statusBadge(o.status)}
            </div>
            <div class="text-muted mt-1" style="font-size:13.5px">📅 Đặt lúc: ${formatDateTime(o.createdAt)}</div>
            ${o.deliveredAt ? `<div class="mt-1 text-success" style="font-size:13.5px"><strong>✓ Đã nhận hàng lúc:</strong> ${formatDateTime(o.deliveredAt)}</div>` : ''}
            ${o.trackingCode ? `<div class="mt-1" style="font-size:13.5px">🚚 Vận đơn <strong>${escapeHtml(o.carrier)}</strong>: <code style="color:#1d6cef;font-weight:700">${escapeHtml(o.trackingCode)}</code></div>` : ''}
            <div class="flex gap-2 mt-2 flex-wrap">
              ${o.status === 'DANG_GIAO_HANG' ? `<button type="button" class="btn btn-success btn-sm" id="tr-confirm-received">✓ Xác nhận đã nhận hàng</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" id="tr-print">🖨 In phiếu đơn</button>
              <button type="button" class="btn btn-ghost btn-sm" id="tr-cancel" ${canCancel ? '' : 'disabled title="Không thể hủy khi đang sản xuất/giao hàng"'}>Hủy đơn</button>
              <button type="button" class="btn btn-outline btn-sm" id="tr-contact">Liên hệ shop</button>
            </div>
          </div>
        </div>
        <div class="tracking-hero-right">
          <strong style="display:block;margin-bottom:4px;color:#173368">Thông tin giao hàng</strong>
          <div>${escapeHtml(o.customerName)}</div>
          <div>${escapeHtml(o.customerPhone)}</div>
          <div>${escapeHtml(o.address)}</div>
        </div>
      </section>

      <section class="card mb-2" data-reveal>
        ${renderStepper(o)}
      </section>

      <div class="grid-2" data-reveal>
        <section class="card">
          <h3 class="card-title mb-2">👕 Chi tiết đơn hàng</h3>
          <div class="order-card-item" style="padding:12px">
            <img src="${escapeHtml(img)}" alt="${escapeHtml(o.productName)}" class="order-thumb" style="width:76px;height:76px" />
            <div class="order-card-body">
              <strong>${escapeHtml(o.productName)}</strong>
              <div class="text-muted" style="font-size:13px">Màu: ${escapeHtml(o.color)} · ${escapeHtml(o.printType)}</div>
              <div class="text-muted" style="font-size:13px">SL: ${o.totalQty} | Size: ${escapeHtml(sizesText(o.sizes))}</div>
            </div>
            <strong class="text-primary">${formatCurrency(o.unitPrice)}</strong>
          </div>
          <div class="summary-row"><span>Tạm tính (Sản phẩm + In + Thiết kế)</span><strong>${formatCurrency(o.totalQty * (o.unitPrice + (o.printFeePerUnit || 0)) + (o.designFee || 0))}</strong></div>
          <div class="summary-row"><span>Phí vận chuyển</span><strong>${formatCurrency(o.shippingFee)}</strong></div>
          <div class="summary-row"><span>Đã đặt cọc</span><strong class="text-success">${o.depositPaid ? formatCurrency(o.depositAmount) : 'Chưa cọc'}</strong></div>
          <div class="summary-row summary-total">
            <span>Tổng cộng:</span>
            <span class="price-red">${formatCurrency(o.totalAmount || (o.totalQty * o.unitPrice))}</span>
          </div>
          ${o.depositPaid && !o.remainingPaid ? `<div class="text-muted mt-1" style="font-size:13px;text-align:right">Còn lại cần thanh toán: <strong>${formatCurrency(remaining)}</strong></div>` : ''}
        </section>

        <section class="card">
          <h3 class="card-title mb-2">🕒 Lịch sử đơn hàng</h3>
          <div class="timeline">
            ${o.history.slice().reverse().map((h) => `
              <div class="timeline-item">
                <span class="timeline-dot">✓</span>
                <div class="fw-700" style="font-size:14px">${escapeHtml(h.label)}</div>
                <div class="text-muted" style="font-size:12.5px">${formatDateTime(h.time)}</div>
                ${h.note ? `<div style="font-size:13px;color:#475569;margin-top:2px">${escapeHtml(h.note)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    root.querySelector('#tr-back').onclick = () => window.DesInk.App.navigate('customer-home');
    root.querySelector('#tr-order-select').onchange = (e) => { selectedTrackingId = e.target.value; renderTracking(root, user); window.DesInk.App.refreshReveal(); };
    const confirmRecBtn = root.querySelector('#tr-confirm-received');
    if (confirmRecBtn) {
      confirmRecBtn.onclick = () => {
        const r = Store.confirmDelivered(o.id, user);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast('Cảm ơn bạn đã xác nhận nhận hàng! Đơn hàng đã hoàn tất.', 'success');
        renderTracking(root, user);
        window.DesInk.App.refreshReveal();
      };
    }
    const cancelBtn = root.querySelector('#tr-cancel');
    if (cancelBtn && canCancel) cancelBtn.onclick = () => openCancelModal(o, user);
    const trPrintBtn = root.querySelector('#tr-print');
    if (trPrintBtn) trPrintBtn.onclick = () => window.DesInk.SharedViews.openInvoicePrintModal(o);
    root.querySelector('#tr-contact').onclick = () => window.DesInk.App.navigate('customer-contact');
  }

  function renderNotifications(root, user) {
    const all = Store.getUserNotifications(user);
    const items = all.filter((n) => notifTab === 'all' || n.category === notifTab);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Thông báo</h1>
          <p class="page-subtitle">Cập nhật trạng thái đơn hàng, mẫu thiết kế và thông báo từ DesInk</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="nt-read-all">Đánh dấu đã đọc tất cả</button>
      </div>

      <div class="filter-bar" data-reveal>
        <button type="button" class="category-pill ${notifTab === 'all' ? 'active' : ''}" data-nt="all">Tất cả (${all.length})</button>
        <button type="button" class="category-pill ${notifTab === 'order' ? 'active' : ''}" data-nt="order">Đơn hàng</button>
        <button type="button" class="category-pill ${notifTab === 'system' ? 'active' : ''}" data-nt="system">Hệ thống</button>
      </div>

      <div class="card" data-reveal>
        ${items.length ? items.map((n) => `
          <div class="notif-item ${n.read ? '' : 'unread'}">
            <div class="kpi-icon" style="width:44px;height:44px;border-radius:12px">${n.category === 'order' ? '📦' : '🔔'}</div>
            <div style="flex:1">
              <div class="flex-between">
                <strong>${escapeHtml(n.title)}</strong>
                <span class="text-muted" style="font-size:12px">${formatDateTime(n.time)}</span>
              </div>
              <p class="text-muted" style="margin:4px 0 0;font-size:13.5px">${escapeHtml(n.body)}</p>
            </div>
          </div>
        `).join('') : `<div class="empty-state">Không có thông báo nào trong mục này.</div>`}
      </div>
    `;

    root.querySelectorAll('[data-nt]').forEach((b) => {
      b.onclick = () => { notifTab = b.dataset.nt; renderNotifications(root, user); window.DesInk.App.refreshReveal(); };
    });
    root.querySelector('#nt-read-all').onclick = () => {
      Store.markNotificationsRead(user);
      window.DesInk.App.toast('Đã đánh dấu tất cả thông báo là đã đọc.', 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderAccount(root, user) {
    const myOrders = Store.getDb().orders.filter((o) => o.customerId === user.id);
    const addr = (user.addresses && user.addresses[0] && user.addresses[0].detail) || '';

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Tài khoản</h1>
          <p class="page-subtitle">Quản lý hồ sơ cá nhân, bảo mật mật khẩu và lịch sử đơn hàng</p>
        </div>
      </div>

      <div class="card mb-2" data-reveal style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
        <div class="avatar-circle" style="width:72px;height:72px;font-size:24px">${escapeHtml(user.name.split(' ').pop().slice(0, 2).toUpperCase())}</div>
        <div style="flex:1">
          <div style="font-size:22px;font-weight:700">${escapeHtml(user.name)}</div>
          <div class="text-muted">${escapeHtml(user.phone)}</div>
        </div>
        <span class="badge badge-blue">${escapeHtml(Constants.ROLE_LABELS[user.role])}</span>
      </div>

      <div class="filter-bar" data-reveal>
        <button type="button" class="category-pill ${accountTab === 'profile' ? 'active' : ''}" data-at="profile">Thông tin cá nhân</button>
        <button type="button" class="category-pill ${accountTab === 'password' ? 'active' : ''}" data-at="password">Đổi mật khẩu</button>
        <button type="button" class="category-pill ${accountTab === 'history' ? 'active' : ''}" data-at="history">Lịch sử đơn (${myOrders.length})</button>
      </div>

      <div class="card" data-reveal>
        ${accountTab === 'profile' ? `
          <form id="form-profile">
            <div class="grid-2">
              <div class="auth-field"><label>Họ và tên</label><input id="pf-name" class="form-control" value="${escapeHtml(user.name)}" /></div>
              <div class="auth-field"><label>Số điện thoại</label><input id="pf-phone" class="form-control" value="${escapeHtml(user.phone)}" maxlength="10" /></div>
            </div>
            <div class="auth-field"><label>Địa chỉ giao hàng mặc định</label><input id="pf-addr" class="form-control" value="${escapeHtml(addr)}" /></div>
            <button type="submit" class="btn btn-primary">Cập nhật thông tin</button>
          </form>
        ` : accountTab === 'password' ? `
          <form id="form-chg-pw" style="max-width:480px">
            <div class="auth-field"><label>Mật khẩu hiện tại</label><input id="cp-old" type="password" class="form-control" required /></div>
            <div class="auth-field"><label>Mật khẩu mới</label><input id="cp-new" type="password" class="form-control" placeholder="Ít nhất 8 ký tự" required /></div>
            <div class="auth-field"><label>Xác nhận mật khẩu mới</label><input id="cp-new2" type="password" class="form-control" required /></div>
            <button type="submit" class="btn btn-primary">Đổi mật khẩu</button>
          </form>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã đơn</th><th>Sản phẩm</th><th>Số lượng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Ngày tạo</th></tr></thead>
              <tbody>
                ${myOrders.map((o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.code)}</strong></td>
                    <td>${escapeHtml(o.productName)}</td>
                    <td>${o.totalQty}</td>
                    <td>${o.totalAmount ? formatCurrency(o.totalAmount) : '--'}</td>
                    <td>${statusBadge(o.status)}</td>
                    <td>${formatDate(o.createdAt)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    root.querySelectorAll('[data-at]').forEach((b) => {
      b.onclick = () => { accountTab = b.dataset.at; renderAccount(root, user); window.DesInk.App.refreshReveal(); };
    });
    const fp = root.querySelector('#form-profile');
    if (fp) {
      fp.onsubmit = (e) => {
        e.preventDefault();
        const r = Store.updateProfile(user.id, {
          name: root.querySelector('#pf-name').value,
          phone: root.querySelector('#pf-phone').value,
          addressDetail: root.querySelector('#pf-addr').value
        });
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast('Cập nhật hồ sơ thành công!', 'success');
        window.DesInk.App.rerender();
      };
    }
    const fpw = root.querySelector('#form-chg-pw');
    if (fpw) {
      fpw.onsubmit = (e) => {
        e.preventDefault();
        const r = Store.changePassword(user.id, root.querySelector('#cp-old').value, root.querySelector('#cp-new').value, root.querySelector('#cp-new2').value);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast('Đổi mật khẩu thành công!', 'success');
        fpw.reset();
      };
    }
  }

  function renderContact(root, user) {
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Liên hệ xưởng DesInk</h1>
          <p class="page-subtitle">Hỗ trợ tư vấn chất liệu, báo giá số lượng lớn và xử lý đơn hàng nhanh chóng</p>
        </div>
      </div>

      <div class="grid-2" data-reveal>
        <div class="card card-hover">
          <h3 class="card-title mb-2">Thông tin liên hệ</h3>
          <div class="mini-stat-row mb-1" style="cursor:default"><span>Hotline tư vấn</span><strong>0900 100 999</strong></div>
          <div class="mini-stat-row mb-1" style="cursor:default"><span>Email hỗ trợ</span><strong>support@desink.vn</strong></div>
          <div class="mini-stat-row mb-1" style="cursor:default"><span>Giờ làm việc</span><strong>08:00 – 18:00 (T2 – T7)</strong></div>
          <div class="mini-stat-row" style="cursor:default"><span>Địa chỉ xưởng</span><strong>97 Man Thiện, Thủ Đức, TP.HCM</strong></div>
        </div>
        <div class="card">
          <h3 class="card-title mb-2">Gửi tin nhắn trực tiếp</h3>
          <form id="form-contact">
            <div class="auth-field"><label>Chủ đề</label><input id="ct-sub" class="form-control" value="Tư vấn đơn đồng phục" /></div>
            <div class="auth-field"><label>Nội dung</label><textarea id="ct-msg" class="form-control" placeholder="Nhập câu hỏi của bạn..." required></textarea></div>
            <button type="submit" class="btn btn-primary">Gửi yêu cầu hỗ trợ</button>
          </form>
        </div>
      </div>
    `;
    root.querySelector('#form-contact').onsubmit = (e) => {
      e.preventDefault();
      Store.addContactMessage(user, root.querySelector('#ct-sub').value, root.querySelector('#ct-msg').value);
      window.DesInk.App.toast('Đã gửi tin nhắn tới Nhân viên hỗ trợ!', 'success');
      e.target.reset();
    };
  }

  window.DesInk.CustomerViews = {
    renderHome,
    renderProducts,
    renderCustomDesign,
    renderMyDesigns,
    renderMockupViewer,
    renderCheckout,
    renderTracking,
    renderNotifications,
    renderAccount,
    renderContact,
    setSelectedTracking: (id) => { selectedTrackingId = id; },
    setSelectedDesignOrder: (id) => { selectedDesignOrderId = id; },
    statusBadge,
    renderStepper
  };
})();
