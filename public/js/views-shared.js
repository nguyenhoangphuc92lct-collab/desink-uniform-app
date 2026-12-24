(function () {
  'use strict';

  const { Store, Utils, Constants } = window.DesInk;
  const { escapeHtml, formatCurrency, formatDateTime, formatDate } = Utils;
  const { ORDER_STATUS } = Constants;

  let notifTab = 'all';
  let accountTab = 'profile';

  function statusBadge(status) {
    const m = ORDER_STATUS[status] || { label: status, cls: 'badge-gray' };
    return `<span class="badge ${m.cls}">${escapeHtml(m.label)}</span>`;
  }

  function renderNotifications(root, user) {
    const all = Store.getUserNotifications(user);
    const items = all.filter((n) => notifTab === 'all' || n.category === notifTab);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Thông báo</h1>
          <p class="page-subtitle">Cập nhật thông báo dành riêng cho vai trò ${escapeHtml(Constants.ROLE_LABELS[user.role])}</p>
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
      b.onclick = () => {
        notifTab = b.dataset.nt;
        renderNotifications(root, user);
        window.DesInk.App.refreshReveal();
      };
    });
    root.querySelector('#nt-read-all').onclick = () => {
      Store.markNotificationsRead(user);
      window.DesInk.App.toast('Đã đánh dấu tất cả thông báo là đã đọc.', 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderAccount(root, user) {
    const isCustomer = user.role === 'CUSTOMER';
    if (!isCustomer && accountTab === 'history') accountTab = 'profile';
    const myOrders = isCustomer ? Store.getDb().orders.filter((o) => o.customerId === user.id) : [];
    const addr = isCustomer ? ((user.addresses && user.addresses[0] && user.addresses[0].detail) || '') : '';

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Tài khoản</h1>
          <p class="page-subtitle">Quản lý hồ sơ cá nhân và bảo mật mật khẩu</p>
        </div>
      </div>

      <div class="card mb-2" data-reveal style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
        <div class="avatar-circle" style="width:72px;height:72px;font-size:24px">${escapeHtml(user.name.split(' ').pop().slice(0, 2).toUpperCase())}</div>
        <div style="flex:1">
          <div style="font-size:22px;font-weight:700">${escapeHtml(user.name)}</div>
          <div class="text-muted">${isCustomer ? escapeHtml(user.phone) : `${escapeHtml(user.email || '—')} · ${escapeHtml(user.phone)}`}</div>
        </div>
        <span class="badge badge-blue">${escapeHtml(Constants.ROLE_LABELS[user.role])}</span>
      </div>

      <div class="filter-bar" data-reveal>
        <button type="button" class="category-pill ${accountTab === 'profile' ? 'active' : ''}" data-at="profile">Thông tin cá nhân</button>
        <button type="button" class="category-pill ${accountTab === 'password' ? 'active' : ''}" data-at="password">Đổi mật khẩu</button>
        ${isCustomer ? `<button type="button" class="category-pill ${accountTab === 'history' ? 'active' : ''}" data-at="history">Lịch sử đơn (${myOrders.length})</button>` : ''}
      </div>

      <div class="card" data-reveal>
        ${accountTab === 'profile' ? `
          <form id="form-profile">
            <div class="grid-2">
              <div class="auth-field"><label>Họ và tên</label><input id="pf-name" class="form-control" value="${escapeHtml(user.name)}" /></div>
              <div class="auth-field"><label>Số điện thoại</label><input id="pf-phone" class="form-control" value="${escapeHtml(user.phone)}" maxlength="10" /></div>
            </div>
            ${isCustomer
              ? `<div class="auth-field"><label>Địa chỉ giao hàng mặc định</label><input id="pf-addr" class="form-control" value="${escapeHtml(addr)}" /></div>`
              : `
                <div class="auth-field">
                  <label>Email công vụ <span class="text-muted" style="font-weight:500">(không thể tự đổi)</span></label>
                  <input id="pf-email" class="form-control" value="${escapeHtml(user.email || '')}" disabled readonly style="background:#f1f5f9;color:#64748b;cursor:not-allowed" />
                  <div class="text-muted" style="font-size:12px;margin-top:4px">Email nhân viên do Quản lý quản lý, không thể tự thay đổi.</div>
                </div>
                <div class="auth-field"><label>Chức danh / Bộ phận</label><input class="form-control" value="${escapeHtml(user.position || Constants.ROLE_LABELS[user.role])}" disabled /></div>
              `
            }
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
      b.onclick = () => {
        accountTab = b.dataset.at;
        renderAccount(root, user);
        window.DesInk.App.refreshReveal();
      };
    });
    const fp = root.querySelector('#form-profile');
    if (fp) {
      fp.onsubmit = (e) => {
        e.preventDefault();
        const addrEl = root.querySelector('#pf-addr');
        const r = Store.updateProfile(user.id, {
          name: root.querySelector('#pf-name').value,
          phone: root.querySelector('#pf-phone').value,
          addressDetail: addrEl ? addrEl.value : undefined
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

  function csvCell(val) {
    const s = String(val == null ? '' : val).replace(/"/g, '""');
    return `"${s}"`;
  }

  function exportOrdersCsv(orders, filenamePrefix) {
    const list = Array.isArray(orders) ? orders : [];
    if (!list.length) {
      window.DesInk.App.toast('Không có đơn hàng nào để xuất báo cáo CSV.', 'error');
      return false;
    }
    const headers = [
      'Mã đơn',
      'Khách hàng',
      'SĐT',
      'Sản phẩm',
      'Màu sắc',
      'Kiểu in',
      'Số lượng',
      'Trạng thái',
      'Hạn giao',
      'Tổng tiền (VNĐ)',
      'Đã cọc',
      'Đã thanh toán đủ',
      'Ngày tạo'
    ];
    const rows = list.map((o) => {
      const statusLabel = (ORDER_STATUS[o.status] && ORDER_STATUS[o.status].label) || o.status || '';
      return [
        o.code || '',
        o.customerName || '',
        o.customerPhone || '',
        o.productName || '',
        o.color || '',
        o.printType || '',
        o.totalQty || 0,
        statusLabel,
        o.dueDate || '',
        o.totalAmount || 0,
        o.depositPaid ? 'Đã cọc' : 'Chưa cọc',
        o.remainingPaid ? 'Đã đủ' : 'Chưa đủ',
        formatDateTime(o.createdAt)
      ].map(csvCell).join(',');
    });
    const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const pad = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenamePrefix || 'desink-bao-cao'}-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    window.DesInk.App.toast(`Đã xuất ${list.length} đơn hàng ra tệp CSV.`, 'success');
    return true;
  }

  function buildInvoiceSheetHtml(order) {
    const qty = order.totalQty || Utils.sumSizes(order.sizes);
    const prodTotal = qty * (order.unitPrice || 0);
    const printTotal = qty * (order.printFeePerUnit || 0);
    const designFee = order.designFee || 0;
    const shippingFee = order.shippingFee || 0;
    const totalAmount = order.totalAmount || (prodTotal + printTotal + designFee + shippingFee);
    const depositAmount = order.depositAmount || Math.round((totalAmount * (order.depositPercent || 30)) / 100);
    const paidDeposit = order.depositPaid ? depositAmount : 0;
    const remain = order.remainingPaid ? 0 : Math.max(0, totalAmount - paidDeposit);
    const statusLabel = (ORDER_STATUS[order.status] && ORDER_STATUS[order.status].label) || order.status || '';
    const quoteCode = order.quoteCode || ('BG-' + String(order.code || order.id).replace(/[^0-9A-Z]/gi, ''));

    return `
      <div class="print-invoice-sheet">
        <div class="print-invoice-header">
          <div>
            <h2 style="margin:0;color:#173368;font-size:20px">DESINK UNIFORM</h2>
            <div style="font-size:12.5px;color:#475569">Xưởng in ấn và thiết kế đồng phục theo yêu cầu</div>
            <div style="font-size:12px;color:#475569">desink-uniform.netlify.app</div>
          </div>
          <div style="text-align:right">
            <h3 style="margin:0;font-size:16px;color:#173368">PHIẾU ĐƠN / HÓA ĐƠN</h3>
            <div style="font-size:13px">Mã đơn: <strong>${escapeHtml(order.code)}</strong></div>
            <div style="font-size:12.5px;color:#475569">Mã báo giá: <strong>${escapeHtml(quoteCode)}</strong></div>
            <div style="font-size:12px;color:#475569">Ngày lập: ${formatDateTime(order.quotedAt || order.createdAt)}</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:10px;font-size:13px">
          <div>
            <strong>Khách hàng:</strong> ${escapeHtml(order.customerName || '--')}<br/>
            <strong>Số điện thoại:</strong> ${escapeHtml(order.customerPhone || '--')}<br/>
            <strong>Địa chỉ nhận:</strong> ${escapeHtml(order.address || '--')}
          </div>
          <div>
            <strong>Trạng thái:</strong> ${escapeHtml(statusLabel)} (${order.progress || 0}%)<br/>
            <strong>Hạn giao dự kiến:</strong> ${escapeHtml(order.dueDate || '--')}<br/>
            <strong>Thanh toán:</strong> ${escapeHtml(order.paymentMethod || 'Chuyển khoản ngân hàng')}
          </div>
        </div>

        <table class="print-invoice-table">
          <thead>
            <tr>
              <th>Hạng mục</th>
              <th>Chi tiết</th>
              <th style="text-align:right">SL</th>
              <th style="text-align:right">Đơn giá</th>
              <th style="text-align:right">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Sản phẩm đồng phục</strong></td>
              <td>${escapeHtml(order.productName || '--')} · Màu: ${escapeHtml(order.color || '--')} · Size: ${escapeHtml(Utils.sizesText(order.sizes))}</td>
              <td style="text-align:right">${qty}</td>
              <td style="text-align:right">${formatCurrency(order.unitPrice || 0)}</td>
              <td style="text-align:right">${formatCurrency(prodTotal)}</td>
            </tr>
            <tr>
              <td><strong>Phí in ấn</strong></td>
              <td>${escapeHtml(order.printType || '--')} (${escapeHtml(order.printPosition || '--')})</td>
              <td style="text-align:right">${qty}</td>
              <td style="text-align:right">${formatCurrency(order.printFeePerUnit || 0)}</td>
              <td style="text-align:right">${formatCurrency(printTotal)}</td>
            </tr>
            <tr>
              <td><strong>Phí thiết kế</strong></td>
              <td>Thiết kế mẫu 4 góc và chỉnh sửa</td>
              <td style="text-align:right">1</td>
              <td style="text-align:right">${formatCurrency(designFee)}</td>
              <td style="text-align:right">${formatCurrency(designFee)}</td>
            </tr>
            <tr>
              <td><strong>Phí vận chuyển</strong></td>
              <td>${escapeHtml(order.shippingMethod || 'Giao hàng tiêu chuẩn')}</td>
              <td style="text-align:right">1</td>
              <td style="text-align:right">${formatCurrency(shippingFee)}</td>
              <td style="text-align:right">${formatCurrency(shippingFee)}</td>
            </tr>
          </tbody>
        </table>

        <div style="margin-left:auto;max-width:320px;font-size:13.5px">
          <div style="display:flex;justify-content:space-between;padding:4px 0;border-top:2px solid #173368">
            <strong>Tổng giá trị đơn hàng:</strong>
            <strong style="color:#173368">${formatCurrency(totalAmount)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:3px 0">
            <span>Tiền cọc (${order.depositPercent || 30}%):</span>
            <strong>${formatCurrency(depositAmount)} (${order.depositPaid ? 'Đã cọc' : 'Chưa cọc'})</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:3px 0">
            <span>Còn lại cần thanh toán:</span>
            <strong>${order.remainingPaid ? '0đ (Đã đủ)' : formatCurrency(remain)}</strong>
          </div>
        </div>

        <div style="margin-top:16px;padding-top:10px;border-top:1px dashed #cbd5e1;font-size:11.5px;color:#64748b;display:flex;justify-content:space-between">
          <span>Ghi chú: Báo giá có hiệu lực 48 giờ kể từ ngày lập (không áp dụng Voucher).</span>
          <span>Cảm ơn quý khách đã tin tưởng DesInk!</span>
        </div>
      </div>
    `;
  }

  function printInvoiceHtml(html) {
    let pr = document.getElementById('print-root');
    if (!pr) {
      pr = document.createElement('div');
      pr.id = 'print-root';
      document.body.appendChild(pr);
    }
    pr.innerHTML = html;
    document.body.classList.add('printing-invoice');
    const cleanup = () => {
      document.body.classList.remove('printing-invoice');
      pr.innerHTML = '';
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 60);
  }

  function openInvoicePrintModal(order) {
    if (!order) return;
    const sheetHtml = buildInvoiceSheetHtml(order);
    window.DesInk.App.openModal(
      `Xem trước phiếu đơn — ${order.code}`,
      sheetHtml,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Đóng</button>
        <button type="button" class="btn btn-primary" id="btn-do-print-invoice">🖨 In hóa đơn (A4)</button>
      `
    );
    const btn = document.getElementById('btn-do-print-invoice');
    if (btn) btn.onclick = () => printInvoiceHtml(sheetHtml);
  }

  window.DesInk.SharedViews = {
    statusBadge,
    renderNotifications,
    renderAccount,
    exportOrdersCsv,
    openInvoicePrintModal
  };
})();
