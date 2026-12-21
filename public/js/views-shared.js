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
                  <div class="text-muted" style="font-size:12px;margin-top:4px">Email nhân viên do Quản trị viên quản lý, không thể tự thay đổi.</div>
                </div>
                <div class="auth-field"><label>Chức danh / Bộ phận</label><input class="form-control" value="${escapeHtml(user.position || Constants.ROLE_LABELS[user.role])}" disabled /></div>
              `
            }
            <button type="submit" class="btn btn-primary">Cập nhật thông tin</button>
          </form>
        ` : accountTab === 'password' ? `
          <form id="form-chg-pw" style="max-width:480px">
            <div class="auth-field"><label>Mật khẩu hiện tại</label><input id="cp-old" type="password" class="form-control" required /></div>
            <div class="auth-field"><label>Mật khẩu mới</label><input id="cp-new" type="password" class="form-control" placeholder=">= 8 ký tự gồm chữ, số, ký tự đặc biệt" required /></div>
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

  window.DesInk.SharedViews = {
    statusBadge,
    renderNotifications,
    renderAccount
  };
})();
