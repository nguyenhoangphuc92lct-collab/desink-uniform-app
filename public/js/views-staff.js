(function () {
  'use strict';

  const { Store, Utils, Constants, SharedViews } = window.DesInk;
  const { escapeHtml, formatCurrency, formatDate, formatDateTime, sizesText } = Utils;
  const { ORDER_STATUS } = Constants;
  const { statusBadge } = SharedViews;

  let salesFilter = 'ALL';
  let designerFilter = 'ALL';
  let produceFilter = 'ALL';
  let invFilter = 'ALL';
  let invTab = 'stock';

  function kpiIcon(type) {
    const map = {
      edit: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
      gear: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
      check: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      alert: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
      clock: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
      coin: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1"/><path d="M12 6v2m0 8v2"/></svg>`
    };
    return map[type] || map.edit;
  }

  function renderOrderContactModal(order) {
    window.DesInk.App.openModal(
      `Liên hệ khách hàng — ${order.code}`,
      `
        <div class="mb-2"><strong>${escapeHtml(order.code)} - ${escapeHtml(order.customerName)}</strong></div>
        <div class="mini-stat-row mb-1" style="cursor:default"><span>Sản phẩm trong đơn</span><strong>${escapeHtml(order.productName)} (SL: ${order.totalQty})</strong></div>
        <div class="mini-stat-row mb-1" style="cursor:default"><span>Số điện thoại</span><strong class="text-primary" style="font-size:16px">${escapeHtml(order.customerPhone)}</strong></div>
        <div class="mini-stat-row" style="cursor:default"><span>Địa chỉ</span><span>${escapeHtml(order.address)}</span></div>
      `,
      `<button type="button" class="btn btn-primary" onclick="window.DesInk.App.closeModal()">Đóng</button>`,
      'modal-sm'
    );
  }

  // ==================== SALES ====================
  function openQuoteModal(order, user) {
    const defPrint = Store.getPrintFeePerUnit(order.printType, order.totalQty);
    window.DesInk.App.openModal(
      `Lập và gửi báo giá — ${order.code} (${order.customerName})`,
      `
        <div style="background:#f8fbff;border:1px solid #d9e5f7;border-radius:12px;padding:12px 16px" class="mb-2">
          <div class="flex-between"><strong>${escapeHtml(order.productName)}</strong>${statusBadge(order.status)}</div>
          <div class="text-muted mt-1" style="font-size:13px">
            Chất liệu: ${escapeHtml(order.fabric)} · Màu: ${escapeHtml(order.color)} · Kiểu in: ${escapeHtml(order.printType)} (${escapeHtml(order.printPosition)})
          </div>
          <div class="text-muted mt-1" style="font-size:13px">Số lượng: <strong>${order.totalQty}</strong> (${escapeHtml(sizesText(order.sizes))})</div>
          ${order.note ? `<div class="mt-1" style="font-size:13px"><strong>Ghi chú khách:</strong> ${escapeHtml(order.note)}</div>` : ''}
        </div>

        <div class="grid-2">
          <div class="auth-field"><label>Đơn giá sản phẩm (đ/áo)</label><input id="q-unit" type="number" class="form-control" value="${order.unitPrice || 199000}" /></div>
          <div class="auth-field"><label>Phí in ${escapeHtml(order.printType)} (đ/áo)</label><input id="q-print" type="number" class="form-control" value="${defPrint}" /></div>
          <div class="auth-field"><label>Phí thiết kế (đ)</label><input id="q-design" type="number" class="form-control" value="${order.designFee || 100000}" /></div>
          <div class="auth-field"><label>Mức cọc (%)</label><input id="q-pct" type="number" min="10" max="100" class="form-control" value="${order.depositPercent || 30}" /></div>
        </div>

        <div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:12px;padding:14px 18px" class="mt-1">
          <div class="summary-row"><span>Tổng giá trị đơn hàng (gồm ship ${formatCurrency(order.shippingFee)})</span><strong id="q-total" class="text-primary" style="font-size:18px">--</strong></div>
          <div class="summary-row"><span>Tổng tiền cọc cần thu</span><strong id="q-deposit" class="text-danger" style="font-size:18px">--</strong></div>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" id="q-contact-btn">Liên hệ khách</button>
        <button type="button" class="btn btn-primary" id="q-send-btn">Gửi báo giá và Hóa đơn cọc</button>
      `
    );

    const calc = () => {
      const u = Number(document.getElementById('q-unit').value) || 0;
      const p = Number(document.getElementById('q-print').value) || 0;
      const d = Number(document.getElementById('q-design').value) || 0;
      const pct = Math.min(100, Math.max(10, Number(document.getElementById('q-pct').value) || 30));
      const total = order.totalQty * (u + p) + d + (order.shippingFee || 0);
      const dep = Math.round((total * pct) / 100);
      document.getElementById('q-total').textContent = formatCurrency(total);
      document.getElementById('q-deposit').textContent = formatCurrency(dep);
    };
    ['q-unit', 'q-print', 'q-design', 'q-pct'].forEach((id) => {
      document.getElementById(id).oninput = calc;
    });
    calc();

    document.getElementById('q-contact-btn').onclick = () => renderOrderContactModal(order);
    document.getElementById('q-send-btn').onclick = () => {
      const r = Store.salesSendQuote(order.id, user, {
        unitPrice: document.getElementById('q-unit').value,
        printFeePerUnit: document.getElementById('q-print').value,
        designFee: document.getElementById('q-design').value,
        depositPercent: document.getElementById('q-pct').value
      });
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(`Đã gửi báo giá ${order.code} tới khách hàng!`, 'success');
      window.DesInk.App.rerender();
    };
  }

  function openRefundModal(order, user) {
    const cr = order.cancelRequest || { reason: 'Khách yêu cầu hủy', refundPercent: 80 };
    const paid = (order.depositPaid ? order.depositAmount : 0) + (order.remainingPaid ? Math.max(0, order.totalAmount - order.depositAmount) : 0);
    window.DesInk.App.openModal(
      `Xử lý hoàn tiền hủy đơn — ${order.code}`,
      `
        <div class="mini-stat-row mb-1" style="cursor:default"><span>Khách hàng</span><strong>${escapeHtml(order.customerName)} (${escapeHtml(order.customerPhone)})</strong></div>
        <div class="mini-stat-row mb-1" style="cursor:default"><span>Số tiền khách đã thanh toán</span><strong class="text-primary">${formatCurrency(paid)}</strong></div>
        <div class="mini-stat-row mb-2" style="cursor:default"><span>Lý do hủy</span><span>${escapeHtml(cr.reason)}</span></div>
        <div class="auth-field"><label>Đề xuất tỷ lệ hoàn cọc (%)</label><input id="rf-pct" type="number" min="0" max="100" class="form-control" value="${cr.refundPercent || 80}" /></div>
        <div class="auth-field"><label>Ghi chú gửi Quản lý</label><textarea id="rf-note" class="form-control" placeholder="Vd: Đã trao đổi khách, đề xuất hoàn 80%...">${escapeHtml(cr.salesNote || '')}</textarea></div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Đóng</button>
        <button type="button" class="btn btn-primary" id="rf-send">Gửi đề xuất hoàn tiền tới Quản lý</button>
      `,
      'modal-sm'
    );
    document.getElementById('rf-send').onclick = () => {
      const r = Store.salesProposeRefund(order.id, user, document.getElementById('rf-pct').value, document.getElementById('rf-note').value);
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast('Đã gửi đề xuất hoàn tiền tới Quản lý!', 'success');
      window.DesInk.App.rerender();
    };
  }

  function openStaffCreateOrderModal(user, defaultStatus) {
    const products = Store.getDb().products.filter((p) => p.isActive);
    const titleMap = {
      CHO_XAC_NHAN: 'Tạo đơn hàng / Yêu cầu mới',
      CHO_THIET_KE: 'Tạo công việc thiết kế mới',
      CHO_SAN_XUAT: 'Tạo lệnh sản xuất mới'
    };
    window.DesInk.App.openModal(
      titleMap[defaultStatus] || 'Tạo công việc mới',
      `
        <div class="grid-2">
          <div class="auth-field"><label>Tên khách hàng <span class="req">*</span></label><input id="sc-name" class="form-control" placeholder="Vd: Trần Minh Anh" /></div>
          <div class="auth-field"><label>Số điện thoại KH <span class="req">*</span></label><input id="sc-phone" class="form-control" maxlength="10" placeholder="10 số (vd: 0988777666)" /></div>
          <div class="auth-field">
            <label>Mẫu sản phẩm</label>
            <select id="sc-prod" class="form-control">
              ${products.map((p) => `<option value="${p.id}">${escapeHtml(p.name)} — ${formatCurrency(p.price)}</option>`).join('')}
            </select>
          </div>
          <div class="auth-field"><label>Số lượng áo</label><input id="sc-qty" type="number" min="1" class="form-control" value="20" /></div>
          <div class="auth-field"><label>Kiểu in</label><select id="sc-print" class="form-control">${Constants.PRINT_TYPES.map((t) => `<option>${escapeHtml(t)}</option>`).join('')}</select></div>
          <div class="auth-field"><label>Hạn giao dự kiến</label><input id="sc-due" type="date" class="form-control" value="${new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)}" /></div>
        </div>
        <div class="auth-field"><label>Ghi chú công việc</label><textarea id="sc-note" class="form-control" placeholder="Mô tả yêu cầu màu sắc, vị trí in..."></textarea></div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Hủy</button>
        <button type="button" class="btn btn-primary" id="sc-submit">Tạo ngay</button>
      `
    );
    document.getElementById('sc-submit').onclick = () => {
      const r = Store.staffCreateOrder(user, {
        customerName: document.getElementById('sc-name').value,
        customerPhone: document.getElementById('sc-phone').value,
        productId: document.getElementById('sc-prod').value,
        totalQty: document.getElementById('sc-qty').value,
        printType: document.getElementById('sc-print').value,
        dueDate: document.getElementById('sc-due').value,
        note: document.getElementById('sc-note').value,
        status: defaultStatus
      });
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(`Đã tạo thành công ${r.order.code}!`, 'success');
      window.DesInk.App.rerender();
    };
  }

  function openAddMaterialModal(user) {
    window.DesInk.App.openModal(
      'Thêm vật liệu mới vào kho',
      `
        <div class="grid-2">
          <div class="auth-field"><label>Tên vật liệu <span class="req">*</span></label><input id="am-name" class="form-control" placeholder="Vd: Áo hoodie nỉ cotton" /></div>
          <div class="auth-field"><label>Loại vật liệu</label><select id="am-type" class="form-control"><option>Sản phẩm</option><option>Mực in</option><option>Decal</option><option>Đóng gói</option></select></div>
          <div class="auth-field"><label>Đơn vị tính</label><input id="am-unit" class="form-control" value="Áo" /></div>
          <div class="auth-field"><label>Tồn kho ban đầu</label><input id="am-stock" type="number" min="0" class="form-control" value="100" /></div>
        </div>
        <div class="auth-field"><label>Ngưỡng cảnh báo tối thiểu</label><input id="am-min" type="number" min="1" class="form-control" value="50" /></div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Hủy</button>
        <button type="button" class="btn btn-primary" id="am-save">Lưu vật liệu</button>
      `,
      'modal-sm'
    );
    document.getElementById('am-save').onclick = () => {
      const r = Store.addMaterial(user, {
        name: document.getElementById('am-name').value,
        type: document.getElementById('am-type').value,
        unit: document.getElementById('am-unit').value,
        stock: document.getElementById('am-stock').value,
        minThreshold: document.getElementById('am-min').value
      });
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(`Đã thêm vật liệu ${r.material.code}!`, 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderStaffHome(root, user) {
    const db = Store.getDb();
    const orders = Store.getVisibleOrders(user);
    const waitQuote = orders.filter((o) => o.status === 'CHO_XAC_NHAN');
    const needDesign = orders.filter((o) => ['CHO_THIET_KE', 'YEU_CAU_CHINH_SUA'].includes(o.status));
    const waitApproval = orders.filter((o) => o.status === 'CHO_DUYET_MAU');
    const producing = orders.filter((o) => ['CHO_SAN_XUAT', 'DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI'].includes(o.status));
    const cancels = orders.filter((o) => o.status === 'CHO_DUYET_HUY');
    const lowStock = db.materials.filter((m) => m.stock <= m.minThreshold);

    const quickActionHtml = (o) => {
      if (o.status === 'CHO_XAC_NHAN') {
        return `<button type="button" class="btn btn-primary btn-sm" data-quote="${o.id}">Báo giá</button>`;
      }
      if (['CHO_THIET_KE', 'YEU_CAU_CHINH_SUA'].includes(o.status)) {
        return `<button type="button" class="btn btn-primary btn-sm" data-design="${o.id}">Gửi mẫu</button>`;
      }
      if (['CHO_SAN_XUAT', 'DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI'].includes(o.status)) {
        return `<button type="button" class="btn btn-outline btn-sm" data-go="produce-orders">Sản xuất</button>`;
      }
      return `<button type="button" class="btn btn-ghost btn-sm" data-contact="${o.id}">Liên hệ</button>`;
    };

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Xin chào, Nhân viên !</h1>
          <p class="page-subtitle">Không gian nội bộ thống nhất: báo giá, thiết kế mẫu, sản xuất, QC và kho vật liệu</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="sh-new-order">+ Tạo đơn mới</button>
      </div>

      <div class="kpi-grid" data-reveal>
        <div class="kpi-card" data-go="sales-orders"><div class="kpi-icon">${kpiIcon('edit')}</div><div><div class="kpi-value">${waitQuote.length}</div><div class="kpi-label">Chờ báo giá</div></div></div>
        <div class="kpi-card" data-go="designer-orders"><div class="kpi-icon">${kpiIcon('clock')}</div><div><div class="kpi-value">${needDesign.length}</div><div class="kpi-label">Cần thiết kế / sửa mẫu</div></div></div>
        <div class="kpi-card" data-go="produce-orders"><div class="kpi-icon">${kpiIcon('gear')}</div><div><div class="kpi-value">${producing.length}</div><div class="kpi-label">Đang sản xuất / QC</div></div></div>
        <div class="kpi-card" data-go="produce-inventory"><div class="kpi-icon">${kpiIcon('alert')}</div><div><div class="kpi-value">${lowStock.length}</div><div class="kpi-label">Vật liệu sắp hết</div></div></div>
      </div>

      <div class="dashboard-split" data-reveal>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Đơn hàng gần đây (${orders.length})</h3>
            <button type="button" class="link-more" data-go="sales-orders">Xem tất cả →</button>
          </div>
          ${orders.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Sản phẩm</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                <tbody>
                  ${orders.slice(0, 8).map((o) => `
                    <tr>
                      <td><strong>${escapeHtml(o.code)}</strong></td>
                      <td>${escapeHtml(o.customerName)}</td>
                      <td>${escapeHtml(o.productName)}</td>
                      <td>${statusBadge(o.status)}</td>
                      <td>${quickActionHtml(o)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state">Chưa có đơn hàng nào (dữ liệu = 0). Bấm <strong>+ Tạo đơn mới</strong> để bắt đầu quản lý công việc!</div>`}
        </section>

        <section class="card">
          <h3 class="card-title mb-2">Việc cần thực hiện hôm nay</h3>
          ${waitQuote.map((o) => `
            <div class="mini-stat-row mb-1" data-quote="${o.id}">
              <span>📝 Báo giá yêu cầu <strong>${escapeHtml(o.code)}</strong></span>
              <span class="badge badge-orange">Báo giá</span>
            </div>
          `).join('')}
          ${needDesign.map((o) => `
            <div class="mini-stat-row mb-1" data-design="${o.id}">
              <span>🎨 ${o.status === 'YEU_CAU_CHINH_SUA' ? 'Sửa mẫu' : 'Thiết kế'} <strong>${escapeHtml(o.code)}</strong></span>
              <span class="badge badge-purple">Thiết kế</span>
            </div>
          `).join('')}
          ${producing.filter((o) => o.status === 'DANG_QC' || o.status === 'CHO_SAN_XUAT').map((o) => `
            <div class="mini-stat-row mb-1" data-go="produce-orders">
              <span>${o.status === 'DANG_QC' ? '🔍 Kiểm tra QC' : '🏭 Chờ sản xuất'} <strong>${escapeHtml(o.code)}</strong></span>
              <span class="badge ${o.thieuVatTu ? 'badge-red' : 'badge-cyan'}">${o.thieuVatTu ? 'Thiếu VL' : (o.status === 'DANG_QC' ? 'QC' : 'Sản xuất')}</span>
            </div>
          `).join('')}
          ${cancels.map((o) => `
            <div class="mini-stat-row mb-1" data-refund="${o.id}">
              <span>↩️ Đề xuất hoàn tiền <strong>${escapeHtml(o.code)}</strong></span>
              <span class="badge badge-red">Đơn hủy</span>
            </div>
          `).join('')}
          ${lowStock.map((m) => `
            <div class="mini-stat-row mb-1" data-go="produce-inventory">
              <span>📦 Nhập vật liệu <strong>${escapeHtml(m.code)}</strong> (${m.stock}/${m.minThreshold})</span>
              <span class="badge badge-red">Sắp hết</span>
            </div>
          `).join('')}
          ${waitApproval.length ? `
            <div class="mini-stat-row mb-1" data-go="designer-orders">
              <span>⏳ ${waitApproval.length} mẫu đang chờ khách duyệt</span>
              <span class="badge badge-yellow">Theo dõi</span>
            </div>
          ` : ''}
          ${!waitQuote.length && !needDesign.length && !producing.filter((o) => o.status === 'DANG_QC' || o.status === 'CHO_SAN_XUAT').length && !cancels.length && !lowStock.length ? `<div class="empty-state">Tất cả đầu việc đã hoàn tất!</div>` : ''}
        </section>
      </div>
    `;

    root.querySelector('#sh-new-order').onclick = () => openStaffCreateOrderModal(user, 'CHO_XAC_NHAN');
    root.querySelectorAll('[data-go]').forEach((el) => { el.onclick = () => window.DesInk.App.navigate(el.dataset.go); });
    root.querySelectorAll('[data-quote]').forEach((el) => {
      el.onclick = () => { const o = orders.find((x) => x.id === el.dataset.quote); if (o) openQuoteModal(o, user); };
    });
    root.querySelectorAll('[data-design]').forEach((el) => {
      el.onclick = () => { const o = orders.find((x) => x.id === el.dataset.design); if (o) openUploadMockupModal(o, user); };
    });
    root.querySelectorAll('[data-refund]').forEach((el) => {
      el.onclick = () => { const o = orders.find((x) => x.id === el.dataset.refund); if (o) openRefundModal(o, user); };
    });
    root.querySelectorAll('[data-contact]').forEach((el) => {
      el.onclick = () => { const o = orders.find((x) => x.id === el.dataset.contact); if (o) renderOrderContactModal(o); };
    });
  }

  function renderSalesHome(root, user) {
    renderStaffHome(root, user);
  }

  function renderSalesOrders(root, user, searchQuery) {
    const orders = Store.getVisibleOrders(user);
    const list = orders.filter((o) => {
      if (o.status === 'DA_HUY' || o.status === 'CHO_DUYET_HUY') return false;
      if (salesFilter !== 'ALL' && o.status !== salesFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!o.code.toLowerCase().includes(q) && !o.customerName.toLowerCase().includes(q) && !o.productName.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    const canceled = orders.filter((o) => o.status === 'DA_HUY' || o.status === 'CHO_DUYET_HUY');

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Đơn hàng và Báo giá</h1>
        <div class="flex gap-2 flex-wrap">
          <select id="so-filter" class="filter-select">
            <option value="ALL">Mọi trạng thái</option>
            ${Object.entries(ORDER_STATUS).filter(([k]) => !['DA_HUY', 'CHO_DUYET_HUY'].includes(k)).map(([k, v]) => `<option value="${k}" ${salesFilter === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-outline btn-sm" id="so-export-csv">⬇ Xuất CSV</button>
          <button type="button" class="btn btn-primary btn-sm" id="so-new-order">+ Tạo đơn mới</button>
        </div>
      </div>

      <section class="card mb-2" data-reveal>
        <h3 class="card-title mb-2">Danh sách đơn (${list.length})</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã đơn</th><th>Đơn hàng</th><th>SL</th><th>Hạn giao</th><th>Trạng thái</th><th>Giá trị đơn</th><th>Đặt cọc</th><th>Còn thiếu</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${list.length ? list.map((o) => {
                const remain = Math.max(0, o.totalAmount - (o.depositPaid ? o.depositAmount : 0) - (o.remainingPaid ? Math.max(0, o.totalAmount - o.depositAmount) : 0));
                return `
                  <tr>
                    <td><strong>${escapeHtml(o.code)}</strong>${o.quoteCode ? `<div class="text-muted" style="font-size:11.5px">${escapeHtml(o.quoteCode)}</div>` : ''}</td>
                    <td><strong>${escapeHtml(o.customerName)}</strong><div class="text-muted" style="font-size:12.5px">${escapeHtml(o.productName)}</div></td>
                    <td>${o.totalQty}</td>
                    <td>${o.dueDate || '--'}${Store.isOrderOverdue(o) ? `<div><span class="badge badge-red" style="font-size:10.5px">Chậm tiến độ</span></div>` : ''}</td>
                    <td>${statusBadge(o.status)}</td>
                    <td>${o.totalAmount ? formatCurrency(o.totalAmount) : 'Chưa báo giá'}</td>
                    <td>${o.depositPaid ? formatCurrency(o.depositAmount) : '0đ'}</td>
                    <td>${o.totalAmount ? formatCurrency(remain) : '--'}</td>
                    <td>
                      <div class="flex gap-2">
                        ${o.status === 'CHO_XAC_NHAN' ? `<button type="button" class="btn btn-primary btn-sm" data-quote="${o.id}">Báo giá</button>` : ''}
                        <button type="button" class="btn btn-outline btn-sm" data-print-order="${o.id}">🖨 In</button>
                        <button type="button" class="btn btn-outline btn-sm" data-contact="${o.id}">Liên hệ</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9" style="text-align:center;color:#64748b">Chưa có đơn hàng nào.</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" data-reveal>
        <h3 class="card-title mb-2">Đơn hủy / Chờ duyệt hủy</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Lý do hủy</th><th>Trạng thái</th><th>Hoàn dự kiến</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${canceled.length ? canceled.map((o) => `
                <tr>
                  <td><strong>${escapeHtml(o.code)}</strong></td>
                  <td>${escapeHtml(o.customerName)}</td>
                  <td>${escapeHtml(o.cancelRequest?.reason || '--')}</td>
                  <td>${statusBadge(o.status)}</td>
                  <td>${o.cancelRequest ? `${o.cancelRequest.refundPercent}% (${formatCurrency(o.cancelRequest.refundAmount)})` : '--'}</td>
                  <td>${o.status === 'CHO_DUYET_HUY' ? `<button type="button" class="btn btn-primary btn-sm" data-refund="${o.id}">Xử lý hoàn tiền</button>` : '<span class="text-muted">Đã xong</span>'}</td>
                </tr>
              `).join('') : `<tr><td colspan="6" style="text-align:center;color:#64748b">Không có đơn hủy nào.</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>
    `;

    root.querySelector('#so-new-order').onclick = () => openStaffCreateOrderModal(user, 'CHO_XAC_NHAN');
    root.querySelector('#so-export-csv').onclick = () => window.DesInk.SharedViews.exportOrdersCsv(list, 'desink-don-hang');
    root.querySelector('#so-filter').onchange = (e) => { salesFilter = e.target.value; renderSalesOrders(root, user, searchQuery); window.DesInk.App.refreshReveal(); };
    root.querySelectorAll('[data-quote]').forEach((b) => { b.onclick = () => { const o = orders.find((x) => x.id === b.dataset.quote); if (o) openQuoteModal(o, user); }; });
    root.querySelectorAll('[data-print-order]').forEach((b) => { b.onclick = () => { const o = orders.find((x) => x.id === b.dataset.printOrder); if (o) window.DesInk.SharedViews.openInvoicePrintModal(o); }; });
    root.querySelectorAll('[data-contact]').forEach((b) => { b.onclick = () => { const o = orders.find((x) => x.id === b.dataset.contact); if (o) renderOrderContactModal(o); }; });
    root.querySelectorAll('[data-refund]').forEach((b) => { b.onclick = () => { const o = orders.find((x) => x.id === b.dataset.refund); if (o) openRefundModal(o, user); }; });
  }

  function renderCustomersList(root, user) {
    const orders = Store.getVisibleOrders(user);
    const customers = Store.getVisibleCustomers(user);
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Danh sách khách hàng (${customers.length})</h1>
      </div>
      <div class="card" data-reveal>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã KH</th><th>Họ và tên</th><th>Số điện thoại</th><th>Email</th><th>Số đơn hàng</th><th>Tổng giá trị</th></tr></thead>
            <tbody>
              ${customers.length ? customers.map((c) => {
                const ords = orders.filter((o) => o.customerId === c.id);
                const sum = ords.reduce((s, o) => s + (o.totalAmount || 0), 0);
                return `
                  <tr>
                    <td><strong>${escapeHtml(c.code)}</strong></td>
                    <td><strong>${escapeHtml(c.name)}</strong></td>
                    <td>${escapeHtml(c.phone)}</td>
                    <td>${escapeHtml(c.email || '—')}</td>
                    <td>${ords.length} đơn</td>
                    <td class="text-primary fw-700">${formatCurrency(sum)}</td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="6" style="text-align:center;color:#64748b">Chưa có khách hàng nào.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==================== DESIGNER ====================
  function compressImageFile(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được file ảnh'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const run = (limit, q) => {
            let w = img.width;
            let h = img.height;
            if (w > limit || h > limit) {
              const ratio = Math.min(limit / w, limit / h);
              w = Math.round(w * ratio);
              h = Math.round(h * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, w);
            canvas.height = Math.max(1, h);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL('image/jpeg', q);
          };
          let out = run(maxDim || 720, quality || 0.72);
          if (out.length > 360000) {
            out = run(500, 0.62);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function formatFileSize(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  }

  function openUploadMockupModal(order, user) {
    const lastVer = order.versions && order.versions[order.versions.length - 1];
    const nextVerNum = (order.versions?.length || 0) + 1;
    let uploadedAngles = []; // [{ name, dataUrl }]
    const angleLabels = ['Mặt trước', 'Mặt sau', 'Tay phải', 'Tay trái'];

    window.DesInk.App.openModal(
      `Gửi mẫu thiết kế cho khách — ${order.code}`,
      `
        <div style="background:#f8fbff;border:1px solid #d9e5f7;border-radius:12px;padding:12px 16px" class="mb-2">
          <div><strong>${escapeHtml(order.productName)}</strong> · Khách hàng: ${escapeHtml(order.customerName)}</div>
          <div class="text-muted mt-1" style="font-size:13px">Số lượng: ${order.totalQty} · Màu: ${escapeHtml(order.color)} · Kiểu in: ${escapeHtml(order.printType)} (${escapeHtml(order.printPosition)})</div>
          ${lastVer && lastVer.customerFeedback ? `<div class="mt-1 text-danger" style="font-size:13px"><strong>Phản hồi chỉnh sửa từ khách:</strong> ${escapeHtml(lastVer.customerFeedback)}</div>` : ''}
          ${lastVer && lastVer.feedbackImage ? `<div class="mt-1"><div class="text-muted" style="font-size:12px;margin-bottom:4px"><strong>Ảnh tham khảo khách gửi bổ sung:</strong></div><img src="${escapeHtml(lastVer.feedbackImage)}" alt="Ảnh phản hồi khách hàng" style="max-height:110px;border-radius:8px;border:1px solid #cbd5e1;object-fit:contain;background:#fff" /></div>` : ''}
        </div>

        <div class="auth-field">
          <label>Tải ảnh mockup thiết kế từ máy tính (tối đa 4 góc: Mặt trước, Mặt sau, Tay phải, Tay trái)</label>
          <label class="upload-zone" for="dm-img-upload" style="padding:16px 14px;min-height:auto">
            <input id="dm-img-upload" type="file" accept="image/*" multiple class="hidden" />
            <strong>+ Chọn ảnh mockup từ thiết bị (PNG, JPG)</strong>
            <span style="font-size:12px;color:#64748b">Hệ thống tự động nén tối ưu để đồng bộ realtime nhanh. Chọn 1 ảnh sẽ dùng cho cả 4 góc.</span>
          </label>
          <div id="dm-upload-preview" class="mockup-upload-grid"></div>
          <div id="dm-upload-actions" class="hidden mt-1" style="text-align:right">
            <button type="button" class="btn btn-ghost btn-sm" id="dm-clear-imgs">Xóa ảnh đã tải (dùng mẫu sẵn)</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="auth-field">
            <label>Hoặc chọn mẫu mockup có sẵn (nếu không tải ảnh)</label>
            <select id="dm-front" class="form-control">
              <option value="assets/images/mockup-hanoi.png">Mockup Hà Nội Street (Đen)</option>
              <option value="assets/images/polo-forget.png">Polo "FORGET" (Xanh navy)</option>
              <option value="assets/images/polo-burgundy.png">Polo "CRIMSON" (Đỏ đô)</option>
              <option value="assets/images/polo-forever.png">Polo "Together FOREVER"</option>
              <option value="assets/images/polo-green.png">Polo "A3 CLASSIC" (Xanh rêu)</option>
              <option value="assets/images/polo-pink.png">Polo "A1 SWEET" (Hồng pastel)</option>
            </select>
          </div>
          <div class="auth-field">
            <label>File in chuẩn Vector (CMYK 300 DPI)</label>
            <input id="dm-vector" class="form-control" value="${escapeHtml(order.id)}-v${nextVerNum}.ai" />
            <label class="btn btn-outline btn-sm mt-1" for="dm-vec-upload" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer">
              <input id="dm-vec-upload" type="file" accept=".ai,.psd,.pdf,.svg,.eps,.png,.jpg,.jpeg" class="hidden" />
              📎 Tải file gốc (.ai / .psd / .pdf / .svg)
            </label>
            <span id="dm-vec-info" class="text-muted" style="font-size:12px;margin-left:8px"></span>
          </div>
        </div>

        <div class="auth-field">
          <label>Ghi chú phiên bản gửi khách</label>
          <textarea id="dm-note" class="form-control" placeholder="Mô tả chi tiết thay đổi của phiên bản mới..."></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Đóng</button>
        <button type="button" class="btn btn-primary" id="dm-send">Gửi mẫu cho khách (Sinh v${nextVerNum})</button>
      `
    );

    const previewEl = document.getElementById('dm-upload-preview');
    const actionsEl = document.getElementById('dm-upload-actions');
    const renderPreviews = () => {
      if (!uploadedAngles.length) {
        previewEl.innerHTML = '';
        actionsEl.classList.add('hidden');
        return;
      }
      actionsEl.classList.remove('hidden');
      previewEl.innerHTML = uploadedAngles.map((item, idx) => `
        <div class="mockup-upload-thumb">
          <img src="${item.dataUrl}" alt="${escapeHtml(item.name)}" />
          <span>${angleLabels[idx] || 'Ảnh ' + (idx + 1)}</span>
        </div>
      `).join('');
    };

    document.getElementById('dm-img-upload').onchange = async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 4);
      if (!files.length) return;
      try {
        const compressed = await Promise.all(
          files.map(async (f) => ({
            name: f.name,
            dataUrl: await compressImageFile(f, 720, 0.72)
          }))
        );
        uploadedAngles = compressed;
        renderPreviews();
        window.DesInk.App.toast(`Đã tải và tối ưu ${uploadedAngles.length} ảnh mockup!`, 'success');
      } catch (err) {
        window.DesInk.App.toast('Không thể đọc file ảnh đã chọn.', 'error');
      }
    };

    document.getElementById('dm-clear-imgs').onclick = () => {
      uploadedAngles = [];
      const inp = document.getElementById('dm-img-upload');
      if (inp) inp.value = '';
      renderPreviews();
    };

    document.getElementById('dm-vec-upload').onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      document.getElementById('dm-vector').value = file.name;
      document.getElementById('dm-vec-info').textContent = `(${formatFileSize(file.size)})`;
    };

    document.getElementById('dm-send').onclick = () => {
      const preset = document.getElementById('dm-front').value;
      const front = uploadedAngles[0] ? uploadedAngles[0].dataUrl : preset;
      const back = uploadedAngles[1] ? uploadedAngles[1].dataUrl : front;
      const right = uploadedAngles[2] ? uploadedAngles[2].dataUrl : front;
      const left = uploadedAngles[3] ? uploadedAngles[3].dataUrl : front;
      const r = Store.designerUploadMockup(order.id, user, {
        front,
        back,
        right,
        left,
        vectorFile: document.getElementById('dm-vector').value,
        note: document.getElementById('dm-note').value
      });
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(`Đã gửi ${r.version.label} của đơn ${order.code} cho khách duyệt!`, 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderDesignerHome(root, user) {
    const orders = Store.getVisibleOrders(user);
    const waitDesign = orders.filter((o) => ['CHO_THIET_KE', 'YEU_CAU_CHINH_SUA'].includes(o.status));
    const waitApprove = orders.filter((o) => o.status === 'CHO_DUYET_MAU');

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Xin chào, nhân viên thiết kế !</h1>
          <p class="page-subtitle">Quản lý phiên bản bản vẽ mockup 4 góc và tiếp nhận phản hồi chỉnh sửa</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="dh-new-design">+ Tạo công việc thiết kế</button>
      </div>

      <div class="kpi-grid kpi-grid-3" data-reveal>
        <div class="kpi-card" data-go="designer-orders"><div class="kpi-icon">${kpiIcon('clock')}</div><div><div class="kpi-value">${waitDesign.length}</div><div class="kpi-label">Chờ thiết kế / Cần sửa</div></div></div>
        <div class="kpi-card" data-go="designer-orders"><div class="kpi-icon">${kpiIcon('edit')}</div><div><div class="kpi-value">${waitApprove.length}</div><div class="kpi-label">Chờ khách duyệt mẫu</div></div></div>
        <div class="kpi-card" data-go="designer-orders"><div class="kpi-icon">${kpiIcon('check')}</div><div><div class="kpi-value">${orders.filter((o) => o.versions && o.versions.length).length}</div><div class="kpi-label">Tổng mẫu đã gửi</div></div></div>
      </div>

      <div class="dashboard-split" data-reveal>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Đơn thiết kế gần đây</h3>
            <button type="button" class="link-more" data-go="designer-orders">Xem tất cả →</button>
          </div>
          ${orders.filter((o) => ['CHO_THIET_KE', 'CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA', 'DA_DUYET_MAU'].includes(o.status)).length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Phiên bản</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                <tbody>
                  ${orders.filter((o) => ['CHO_THIET_KE', 'CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA', 'DA_DUYET_MAU'].includes(o.status)).map((o) => `
                    <tr>
                      <td><strong>${escapeHtml(o.code)}</strong></td>
                      <td>${escapeHtml(o.customerName)}</td>
                      <td>${o.versions.length} bản</td>
                      <td>${statusBadge(o.status)}</td>
                      <td>${o.status === 'CHO_DUYET_MAU'
                        ? `<button type="button" class="btn btn-primary btn-sm" disabled title="Đang chờ khách hàng duyệt mẫu đã gửi">Gửi mẫu</button>`
                        : `<button type="button" class="btn btn-primary btn-sm" data-upload="${o.id}">Gửi mẫu</button>`}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state">Chưa có công việc thiết kế nào (dữ liệu = 0). Bấm <strong>+ Tạo công việc thiết kế</strong> để bắt đầu!</div>`}
        </section>

        <section class="card">
          <h3 class="card-title mb-2">Việc cần thực hiện</h3>
          ${waitDesign.map((o) => `
            <div class="mini-stat-row mb-1" data-upload="${o.id}">
              <span>🎨 ${o.status === 'YEU_CAU_CHINH_SUA' ? 'Chỉnh sửa lại' : 'Thiết kế mới'} <strong>${escapeHtml(o.code)}</strong></span>
              ${statusBadge(o.status)}
            </div>
          `).join('')}
          ${!waitDesign.length ? `<div class="empty-state">Không có yêu cầu thiết kế nào tồn đọng!</div>` : ''}
        </section>
      </div>
    `;
    root.querySelector('#dh-new-design').onclick = () => openStaffCreateOrderModal(user, 'CHO_THIET_KE');
    root.querySelectorAll('[data-go]').forEach((el) => { el.onclick = () => window.DesInk.App.navigate(el.dataset.go); });
    root.querySelectorAll('[data-upload]').forEach((el) => {
      el.onclick = () => {
        const o = orders.find((x) => x.id === el.dataset.upload);
        if (o && o.status !== 'CHO_DUYET_MAU') openUploadMockupModal(o, user);
      };
    });
  }

  function renderDesignerOrders(root, user) {
    const orders = Store.getVisibleOrders(user);
    const list = orders.filter((o) => {
      if (!['CHO_THIET_KE', 'CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA', 'DA_DUYET_MAU'].includes(o.status)) return false;
      if (designerFilter !== 'ALL' && o.status !== designerFilter) return false;
      return true;
    });
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Thiết kế mẫu (${list.length})</h1>
        <div class="flex gap-2">
          <select id="ds-filter" class="filter-select">
            <option value="ALL">Mọi trạng thái</option>
            <option value="CHO_THIET_KE" ${designerFilter === 'CHO_THIET_KE' ? 'selected' : ''}>Chờ thiết kế</option>
            <option value="YEU_CAU_CHINH_SUA" ${designerFilter === 'YEU_CAU_CHINH_SUA' ? 'selected' : ''}>Cần chỉnh sửa</option>
            <option value="CHO_DUYET_MAU" ${designerFilter === 'CHO_DUYET_MAU' ? 'selected' : ''}>Chờ duyệt mẫu</option>
            <option value="DA_DUYET_MAU" ${designerFilter === 'DA_DUYET_MAU' ? 'selected' : ''}>Đã duyệt mẫu</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" id="ds-new-design">+ Tạo công việc thiết kế</button>
        </div>
      </div>
      <div class="card" data-reveal>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã đơn</th><th>Khách / Đơn hàng</th><th>SL</th><th>Hạn giao</th><th>File thiết kế</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${list.length ? list.map((o) => {
                const last = o.versions[o.versions.length - 1];
                return `
                  <tr>
                    <td><strong>${escapeHtml(o.code)}</strong>${o.quoteCode ? `<div class="text-muted" style="font-size:11.5px">${escapeHtml(o.quoteCode)}</div>` : ''}</td>
                    <td><strong>${escapeHtml(o.customerName)}</strong><div class="text-muted" style="font-size:12.5px">${escapeHtml(o.productName)}</div></td>
                    <td>${o.totalQty}</td>
                    <td>${o.dueDate || '--'}${Store.isOrderOverdue(o) ? `<div><span class="badge badge-red" style="font-size:10.5px">Chậm tiến độ</span></div>` : ''}</td>
                    <td><code>${last ? escapeHtml(last.vectorFile) : 'Chưa có'}</code></td>
                    <td>${statusBadge(o.status)}</td>
                    <td>${o.status === 'CHO_DUYET_MAU'
                      ? `<button type="button" class="btn btn-primary btn-sm" disabled title="Đang chờ khách hàng duyệt mẫu đã gửi">Gửi mẫu cho khách</button>`
                      : `<button type="button" class="btn btn-primary btn-sm" data-upload="${o.id}">${o.status === 'DA_DUYET_MAU' ? 'Xem / Gửi bổ sung' : 'Gửi mẫu cho khách'}</button>`}</td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="7" style="text-align:center;color:#64748b">Chưa có bản vẽ thiết kế nào.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.querySelector('#ds-new-design').onclick = () => openStaffCreateOrderModal(user, 'CHO_THIET_KE');
    root.querySelector('#ds-filter').onchange = (e) => { designerFilter = e.target.value; renderDesignerOrders(root, user); window.DesInk.App.refreshReveal(); };
    root.querySelectorAll('[data-upload]').forEach((b) => {
      b.onclick = () => {
        const o = orders.find((x) => x.id === b.dataset.upload);
        if (o && o.status !== 'CHO_DUYET_MAU') openUploadMockupModal(o, user);
      };
    });
  }

  // ==================== PRODUCE & WAREHOUSE ====================
  function openProgressModal(order, user) {
    window.DesInk.App.openModal(
      `Cập nhật tiến độ sản xuất — ${order.code}`,
      `
        <div class="auth-field">
          <label>Tiến độ hoàn thành (<strong id="pg-val">${order.progress}%</strong>)</label>
          <input id="pg-range" type="range" min="0" max="100" step="10" value="${order.progress}" style="width:100%;accent-color:#1d6cef" />
        </div>
        <div class="auth-field">
          <label>Ghi chú công đoạn</label>
          <input id="pg-note" class="form-control" placeholder="Vd: Đã ép nhiệt xong mặt trước, chuẩn bị sấy..." />
        </div>
        <p class="text-muted" style="font-size:13px">Khi tiến độ đạt <strong>100%</strong>, đơn hàng sẽ tự động chuyển sang giai đoạn <strong>Đang QC</strong>.</p>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Hủy</button>
        <button type="button" class="btn btn-primary" id="pg-save">Lưu tiến độ</button>
      `,
      'modal-sm'
    );
    document.getElementById('pg-range').oninput = (e) => { document.getElementById('pg-val').textContent = e.target.value + '%'; };
    document.getElementById('pg-save').onclick = () => {
      const r = Store.updateProductionProgress(order.id, user, document.getElementById('pg-range').value, document.getElementById('pg-note').value);
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(`Đã cập nhật tiến độ ${order.code}!`, 'success');
      window.DesInk.App.rerender();
    };
  }

  function openQcModal(order, user) {
    const maxQty = Math.max(1, Number(order.totalQty) || 1);
    window.DesInk.App.openModal(
      `Kiểm tra chất lượng (QC) — ${order.code}`,
      `
        <div class="auth-field">
          <label>Kết quả kiểm tra QC</label>
          <select id="qc-res" class="form-control">
            <option value="PASS">✓ ĐẠT YÊU CẦU (Pass) — Tạo vận đơn giao hàng</option>
            <option value="FAIL">✗ PHÁT HIỆN LỖI (Fail) — Báo lỗi và xuất vật liệu in lại</option>
          </select>
        </div>
        <div id="qc-pass-box">
          <div class="auth-field">
            <label>Đơn vị vận chuyển</label>
            <select id="qc-carrier" class="form-control">
              <option value="GHN">Giao Hàng Nhanh (GHN)</option>
              <option value="GHTK">Giao Hàng Tiết Kiệm (GHTK)</option>
              <option value="VTP">Viettel Post</option>
            </select>
          </div>
        </div>
        <div id="qc-fail-box" class="hidden">
          <div class="grid-2">
            <div class="auth-field"><label>Số lượng áo lỗi (tối đa ${maxQty})</label><input id="qc-qty" type="number" min="1" max="${maxQty}" class="form-control" value="1" /></div>
            <div class="auth-field"><label>Loại lỗi</label><select id="qc-type" class="form-control"><option>Bong tróc mực</option><option>Lệch màu</option><option>Sai vị trí in</option><option>Rách / bẩn sản phẩm</option></select></div>
          </div>
          <div id="qc-qty-err" class="auth-error hidden" style="margin-top:6px"></div>
          <div class="auth-field"><label>Mô tả chi tiết lỗi</label><textarea id="qc-desc" class="form-control" placeholder="Mô tả để lập phiếu Production_Error_Log..."></textarea></div>
        </div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Đóng</button>
        <button type="button" class="btn btn-primary" id="qc-submit">Xác nhận kết quả QC</button>
      `,
      'modal-sm'
    );
    const qcQtyEl = document.getElementById('qc-qty');
    const qcErrEl = document.getElementById('qc-qty-err');
    const validateQcQty = () => {
      const val = parseInt(qcQtyEl.value, 10);
      if (!Number.isFinite(val) || val < 1) {
        qcErrEl.textContent = 'Số lượng áo lỗi phải từ 1 trở lên.';
        qcErrEl.classList.remove('hidden');
        return false;
      }
      if (val > maxQty) {
        qcErrEl.textContent = `Số lượng áo lỗi (${val}) không được vượt quá số lượng áo trong đơn (${maxQty}).`;
        qcErrEl.classList.remove('hidden');
        return false;
      }
      qcErrEl.classList.add('hidden');
      return true;
    };
    qcQtyEl.oninput = validateQcQty;

    document.getElementById('qc-res').onchange = (e) => {
      document.getElementById('qc-pass-box').classList.toggle('hidden', e.target.value !== 'PASS');
      document.getElementById('qc-fail-box').classList.toggle('hidden', e.target.value !== 'FAIL');
      if (e.target.value === 'FAIL') validateQcQty();
      else qcErrEl.classList.add('hidden');
    };
    document.getElementById('qc-submit').onclick = () => {
      const resType = document.getElementById('qc-res').value;
      if (resType === 'FAIL' && !validateQcQty()) {
        return window.DesInk.App.toast(qcErrEl.textContent, 'error');
      }
      const r = Store.submitQcResult(order.id, user, {
        result: resType,
        carrier: document.getElementById('qc-carrier').value,
        defectQty: qcQtyEl.value,
        errorType: document.getElementById('qc-type').value,
        description: document.getElementById('qc-desc').value
      });
      if (!r.ok) {
        if (resType === 'FAIL') {
          qcErrEl.textContent = r.error;
          qcErrEl.classList.remove('hidden');
        }
        return window.DesInk.App.toast(r.error, 'error');
      }
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(resType === 'PASS' ? `QC Đạt! Đã tạo mã vận đơn ${r.tracking}.` : `Đã ghi nhận lỗi và tự động tạo lệnh xuất vật liệu in lại!`, resType === 'PASS' ? 'success' : 'warn');
      window.DesInk.App.rerender();
    };
  }

  function openImportMaterialModal(mat, user, suggestedQty) {
    window.DesInk.App.openModal(
      `Nhập vật liệu — ${mat.code} - ${mat.name}`,
      `
        <div class="mini-stat-row mb-2" style="cursor:default"><span>Tồn kho hiện tại</span><strong>${mat.stock} ${escapeHtml(mat.unit)} (Tối thiểu: ${mat.minThreshold})</strong></div>
        <div class="auth-field"><label>Nhà cung cấp</label><input id="im-sup" class="form-control" value="Dệt May Hòa Thọ" /></div>
        <div class="auth-field"><label>Số lượng nhập (${escapeHtml(mat.unit)})</label><input id="im-qty" type="number" min="1" class="form-control" value="${suggestedQty || 200}" /></div>
        <div class="auth-field"><label>Ghi chú</label><input id="im-note" class="form-control" placeholder="Nhập bổ sung phục vụ sản xuất..." /></div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Đóng</button>
        <button type="button" class="btn btn-primary" id="im-confirm">Xác nhận nhập kho</button>
      `,
      'modal-sm'
    );
    document.getElementById('im-confirm').onclick = () => {
      const r = Store.importMaterial(mat.id, user, document.getElementById('im-qty').value, document.getElementById('im-sup').value, document.getElementById('im-note').value);
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      const extra = r.unlocked && r.unlocked.length ? ` Đã mở khóa sản xuất cho ${r.unlocked.join(', ')}!` : '';
      window.DesInk.App.toast(`Nhập kho thành công! Tồn mới: ${r.material.stock} ${r.material.unit}.${extra}`, 'success', 5500);
      window.DesInk.App.rerender();
    };
  }

  function renderProduceHome(root, user) {
    const db = Store.getDb();
    const orders = Store.getVisibleOrders(user);
    const waitProd = orders.filter((o) => o.status === 'CHO_SAN_XUAT');
    const inProd = orders.filter((o) => ['DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI'].includes(o.status));
    const lowStock = db.materials.filter((m) => m.stock <= m.minThreshold);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Xin chào, nhân viên sản xuất !</h1>
          <p class="page-subtitle">Giám sát lệnh in, kiểm tra QC, vận đơn và cảnh báo kho vật liệu</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="ph-new-prod">+ Tạo lệnh sản xuất</button>
      </div>

      <div class="kpi-grid" data-reveal>
        <div class="kpi-card" data-go="produce-orders"><div class="kpi-icon">${kpiIcon('clock')}</div><div><div class="kpi-value">${waitProd.length}</div><div class="kpi-label">Chờ sản xuất</div></div></div>
        <div class="kpi-card" data-go="produce-orders"><div class="kpi-icon">${kpiIcon('gear')}</div><div><div class="kpi-value">${inProd.length}</div><div class="kpi-label">Đang sản xuất / QC</div></div></div>
        <div class="kpi-card" data-go="produce-inventory"><div class="kpi-icon">${kpiIcon('alert')}</div><div><div class="kpi-value">${lowStock.length}</div><div class="kpi-label">Tồn kho sắp hết</div></div></div>
        <div class="kpi-card" data-go="produce-orders"><div class="kpi-icon">${kpiIcon('check')}</div><div><div class="kpi-value">${orders.filter((o) => o.status === 'HOAN_TAT').length}</div><div class="kpi-label">Đơn hoàn tất</div></div></div>
      </div>

      <div class="dashboard-split" data-reveal>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Lệnh sản xuất gần đây</h3>
            <button type="button" class="link-more" data-go="produce-orders">Xem tất cả →</button>
          </div>
          ${orders.filter((o) => ['CHO_SAN_XUAT', 'DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI'].includes(o.status)).length ? orders.filter((o) => ['CHO_SAN_XUAT', 'DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI'].includes(o.status)).map((o) => `
            <div class="mini-stat-row mb-1" data-go="produce-orders">
              <div>
                <strong>${escapeHtml(o.code)}</strong> · ${escapeHtml(o.productName)} (SL: ${o.totalQty})
                <div class="progress-track" style="width:180px"><div class="progress-fill ${o.thieuVatTu ? 'red' : ''}" style="width:${o.progress}%"></div></div>
              </div>
              ${o.thieuVatTu ? `<span class="badge badge-red">Thiếu vật liệu</span>` : statusBadge(o.status)}
            </div>
          `).join('') : `<div class="empty-state">Chưa có lệnh sản xuất nào (dữ liệu = 0). Bấm <strong>+ Tạo lệnh sản xuất</strong> để bắt đầu!</div>`}
        </section>

        <section class="card">
          <h3 class="card-title mb-2">Cảnh báo vật liệu</h3>
          ${lowStock.map((m) => `
            <div class="mini-stat-row mb-1" data-go="produce-inventory">
              <span>⚠️ <strong>${escapeHtml(m.code)}</strong> ${escapeHtml(m.name)}</span>
              <span class="badge badge-red">${m.stock}/${m.minThreshold} ${escapeHtml(m.unit)}</span>
            </div>
          `).join('')}
          ${!lowStock.length ? `<div class="empty-state">Kho vật liệu đều đủ định mức!</div>` : ''}
        </section>
      </div>
    `;
    root.querySelector('#ph-new-prod').onclick = () => openStaffCreateOrderModal(user, 'CHO_SAN_XUAT');
    root.querySelectorAll('[data-go]').forEach((el) => { el.onclick = () => window.DesInk.App.navigate(el.dataset.go); });
  }

  function renderProduceOrders(root, user) {
    const orders = Store.getVisibleOrders(user);
    const relevant = ['CHO_SAN_XUAT', 'DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI', 'DANG_GIAO_HANG', 'HOAN_TAT'];
    const list = orders.filter((o) => relevant.includes(o.status) && (produceFilter === 'ALL' || o.status === produceFilter));

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Sản xuất và QC (${list.length})</h1>
        <div class="flex gap-2">
          <select id="pr-filter" class="filter-select">
            <option value="ALL">Mọi trạng thái</option>
            ${relevant.map((k) => `<option value="${k}" ${produceFilter === k ? 'selected' : ''}>${ORDER_STATUS[k].label}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-primary btn-sm" id="pr-new-prod">+ Tạo lệnh sản xuất</button>
        </div>
      </div>

      <div class="card" data-reveal>
        <h3 class="card-title mb-2">Tiến độ sản xuất</h3>
        ${list.length ? list.map((o) => `
          <div class="order-card-item">
            <div class="order-card-body">
              <div class="flex gap-2 flex-wrap" style="align-items:center">
                <strong style="font-size:17px">${escapeHtml(o.code)} · ${escapeHtml(o.customerName)}</strong>
                ${statusBadge(o.status)}
                ${o.thieuVatTu ? `<span class="badge badge-red">⚠ Thiếu vật liệu</span>` : ''}
              </div>
              <div class="text-muted mt-1" style="font-size:13.5px">${escapeHtml(o.productName)} · Số lượng: <strong>${o.totalQty}</strong> (${escapeHtml(sizesText(o.sizes))}) · Thời hạn: ${o.dueDate || '--'}</div>
              ${o.trackingCode ? `<div class="mt-1" style="font-size:13px">🚚 Vận đơn: <strong>${escapeHtml(o.carrier)} - ${escapeHtml(o.trackingCode)}</strong></div>` : ''}
              <div class="mt-1">
                <div class="flex-between" style="font-size:12.5px"><span>Tiến độ</span><strong>${o.progress}%</strong></div>
                <div class="progress-track"><div class="progress-fill ${o.status === 'HOAN_TAT' ? 'green' : (o.thieuVatTu || o.status === 'LOI_SAN_XUAT_IN_LAI' ? 'red' : '')}" style="width:${o.progress}%"></div></div>
              </div>
            </div>
            <div class="order-card-actions">
              ${o.status === 'CHO_SAN_XUAT' ? (o.thieuVatTu
                ? `<button type="button" class="btn btn-danger btn-sm" data-go-inv="1">Nhập vật liệu ngay</button>`
                : `<button type="button" class="btn btn-primary btn-sm" data-start-prod="${o.id}">Bắt đầu sản xuất</button>`) : ''}
              ${o.status === 'LOI_SAN_XUAT_IN_LAI' ? `<button type="button" class="btn btn-primary btn-sm" data-start-prod="${o.id}">Tiếp tục in lại</button>` : ''}
              ${o.status === 'DANG_SAN_XUAT' ? (() => {
                const next = Constants.getNextProductionStage(o.progress);
                const label = next.pct >= 100
                  ? 'Hoàn tất in (→ 100% QC)'
                  : `Cập nhật tiến độ (→ ${next.pct}% ${next.shortLabel})`;
                return `<button type="button" class="btn btn-outline btn-sm" data-prog="${o.id}">${label}</button>`;
              })() : ''}
              ${o.status === 'DANG_QC' ? `<button type="button" class="btn btn-primary btn-sm" data-qc="${o.id}">Kiểm tra QC</button>` : ''}
              ${o.status === 'DANG_GIAO_HANG' ? `<button type="button" class="btn btn-success btn-sm" data-delivered="${o.id}">Xác nhận đã giao</button>` : ''}
            </div>
          </div>
        `).join('') : `<div class="empty-state">Chưa có lệnh sản xuất nào.</div>`}
      </div>
    `;

    root.querySelector('#pr-new-prod').onclick = () => openStaffCreateOrderModal(user, 'CHO_SAN_XUAT');
    root.querySelector('#pr-filter').onchange = (e) => { produceFilter = e.target.value; renderProduceOrders(root, user); window.DesInk.App.refreshReveal(); };
    root.querySelectorAll('[data-go-inv]').forEach((b) => { b.onclick = () => window.DesInk.App.navigate(user.role === 'ADMIN' ? 'admin-inventory' : 'produce-inventory'); });
    root.querySelectorAll('[data-start-prod]').forEach((b) => {
      b.onclick = () => {
        const r = Store.startProduction(b.dataset.startProd, user);
        if (!r.ok) return window.DesInk.App.toast(r.error || r.message, 'error');
        window.DesInk.App.toast('Đã xuất kho vật liệu và bắt đầu sản xuất!', 'success');
        window.DesInk.App.rerender();
      };
    });
    root.querySelectorAll('[data-prog]').forEach((b) => {
      b.onclick = () => {
        const r = Store.advanceProductionStage(b.dataset.prog, user);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        const msg = r.stage.pct >= 100
          ? `${r.order.code}: Đã hoàn tất in ấn (100%) và chuyển sang Đang QC!`
          : `${r.order.code}: Hoàn thành công đoạn "${r.stage.label}" (${r.stage.pct}%)!`;
        window.DesInk.App.toast(msg, 'success');
        window.DesInk.App.rerender();
      };
    });
    root.querySelectorAll('[data-qc]').forEach((b) => { b.onclick = () => { const o = orders.find((x) => x.id === b.dataset.qc); if (o) openQcModal(o, user); }; });
    root.querySelectorAll('[data-delivered]').forEach((b) => {
      b.onclick = () => {
        const r = Store.confirmDelivered(b.dataset.delivered, user);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast('Đã xác nhận giao hàng thành công! Đơn hàng đã hoàn tất.', 'success');
        window.DesInk.App.rerender();
      };
    });
  }

  function renderInventory(root, user) {
    const db = Store.getDb();
    const restocks = Store.getVisibleRestockRequests(user);
    const logs = Store.getVisibleInventoryLogs(user);
    const list = db.materials.filter((m) => {
      const isLow = m.stock <= m.minThreshold;
      if (invFilter === 'LOW') return isLow;
      if (invFilter === 'OK') return !isLow;
      return true;
    });

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Kho vật liệu</h1>
        <div class="flex gap-2">
          <button type="button" class="category-pill ${invTab === 'stock' ? 'active' : ''}" data-itab="stock">Tồn kho và Yêu cầu nhập</button>
          <button type="button" class="category-pill ${invTab === 'logs' ? 'active' : ''}" data-itab="logs">Lịch sử Xuất / Nhập (${logs.length})</button>
          <button type="button" class="btn btn-primary btn-sm" id="inv-add-mat">+ Thêm vật liệu</button>
        </div>
      </div>

      ${invTab === 'stock' ? `
        <section class="card mb-2" data-reveal>
          <h3 class="card-title mb-2">Yêu cầu nhập vật liệu (tự động từ đơn thiếu hàng)</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã</th><th>Vật liệu</th><th>Cần nhập</th><th>Đơn liên quan</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${restocks.length ? restocks.map((r) => `
                  <tr>
                    <td><strong>${escapeHtml(r.materialCode)}</strong></td>
                    <td>${escapeHtml(r.materialName)}</td>
                    <td class="text-danger fw-700">${r.neededQty}</td>
                    <td>${r.orderCodes.length ? escapeHtml(r.orderCodes.join(' · ')) : '<span class="text-muted">Cảnh báo tồn tối thiểu</span>'}</td>
                    <td><button type="button" class="btn btn-outline btn-sm" data-import="${r.materialId}" data-qty="${r.neededQty}">Nhập vật liệu</button></td>
                  </tr>
                `).join('') : `<tr><td colspan="5" style="text-align:center;color:#64748b">Không có yêu cầu nhập vật liệu nào.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card" data-reveal>
          <div class="card-header">
            <h3 class="card-title">Danh sách vật liệu</h3>
            <select id="inv-filter" class="filter-select">
              <option value="ALL">Mọi trạng thái</option>
              <option value="LOW" ${invFilter === 'LOW' ? 'selected' : ''}>Sắp hết</option>
              <option value="OK" ${invFilter === 'OK' ? 'selected' : ''}>Đủ hàng</option>
            </select>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã</th><th>Vật liệu</th><th>Loại</th><th>Đơn vị</th><th>Tồn kho</th><th>Tối thiểu</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${list.map((m) => {
                  const low = m.stock <= m.minThreshold;
                  return `
                    <tr>
                      <td><strong>${escapeHtml(m.code)}</strong></td>
                      <td>${escapeHtml(m.name)}</td>
                      <td>${escapeHtml(m.type)}</td>
                      <td>${escapeHtml(m.unit)}</td>
                      <td><strong>${m.stock}</strong></td>
                      <td>${m.minThreshold}</td>
                      <td>${low ? `<span class="badge badge-red">Sắp hết</span>` : `<span class="badge badge-green">Đủ hàng</span>`}</td>
                      <td><button type="button" class="btn btn-outline btn-sm" data-import="${m.id}" data-qty="200">Nhập vật liệu</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>
      ` : `
        <section class="card" data-reveal>
          <h3 class="card-title mb-2">Nhật ký Xuất / Nhập kho</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Thời gian</th><th>Vật liệu</th><th>Loại</th><th>Số lượng</th><th>NCC / Đơn</th><th>Nhân viên</th><th>Ghi chú</th></tr></thead>
              <tbody>
                ${logs.length ? logs.map((l) => `
                  <tr>
                    <td>${formatDateTime(l.createdAt)}</td>
                    <td><strong>${escapeHtml(l.materialName)}</strong></td>
                    <td>${l.type === 'Nhập kho' ? `<span class="badge badge-green">Nhập kho</span>` : `<span class="badge badge-orange">Xuất kho</span>`}</td>
                    <td><strong>${l.type === 'Nhập kho' ? '+' : '−'}${l.qty}</strong></td>
                    <td>${escapeHtml(l.supplier)}</td>
                    <td>${escapeHtml(l.staffName)}</td>
                    <td>${escapeHtml(l.note)}</td>
                  </tr>
                `).join('') : `<tr><td colspan="7" style="text-align:center;color:#64748b">Chưa có lịch sử xuất / nhập kho.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>
      `}
    `;

    root.querySelector('#inv-add-mat').onclick = () => openAddMaterialModal(user);
    root.querySelectorAll('[data-itab]').forEach((b) => { b.onclick = () => { invTab = b.dataset.itab; renderInventory(root, user); window.DesInk.App.refreshReveal(); }; });
    const f = root.querySelector('#inv-filter');
    if (f) f.onchange = (e) => { invFilter = e.target.value; renderInventory(root, user); window.DesInk.App.refreshReveal(); };
    root.querySelectorAll('[data-import]').forEach((b) => {
      b.onclick = () => {
        const m = db.materials.find((x) => x.id === b.dataset.import);
        if (m) openImportMaterialModal(m, user, parseInt(b.dataset.qty, 10) || 200);
      };
    });
  }

  window.DesInk.StaffViews = {
    renderStaffHome,
    renderSalesHome,
    renderSalesOrders,
    renderCustomersList,
    renderDesignerHome,
    renderDesignerOrders,
    renderProduceHome,
    renderProduceOrders,
    renderInventory,
    kpiIcon
  };
})();
