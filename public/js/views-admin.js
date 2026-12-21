(function () {
  'use strict';

  const { Store, Utils, Constants, StaffViews, SharedViews } = window.DesInk;
  const { escapeHtml, formatCurrency, formatDateTime } = Utils;
  const { ROLE_LABELS } = Constants;
  const { kpiIcon } = StaffViews;
  const { statusBadge } = SharedViews;

  let opsTab = 'cancels'; // cancels | incidents | audit

  function renderAdminHome(root, user) {
    const db = Store.getDb();
    const orders = Store.getVisibleOrders(user);
    const payments = Store.getVisiblePayments(user);
    const incidents = Store.getVisibleIncidents(user);
    const designing = orders.filter((o) => ['CHO_THIET_KE', 'CHO_DUYET_MAU', 'YEU_CAU_CHINH_SUA'].includes(o.status)).length;
    const producing = orders.filter((o) => ['CHO_SAN_XUAT', 'DANG_SAN_XUAT', 'DANG_QC', 'LOI_SAN_XUAT_IN_LAI'].includes(o.status)).length;
    const revenue = payments.reduce((s, p) => s + (p.amount || 0), 0);
    const pendingCancels = orders.filter((o) => o.status === 'CHO_DUYET_HUY');
    const lowStock = db.materials.filter((m) => m.stock <= m.minThreshold);

    const passCount = orders.filter((o) => o.qcStatus === 'PASS' || o.status === 'HOAN_TAT').length + (user && user.isDemo ? 18 : 0);
    const failCount = incidents.length;
    const totalQc = passCount + failCount;
    const passPct = totalQc > 0 ? Math.round((passCount / totalQc) * 100) : 0;
    const passDeg = Math.round((passPct / 100) * 360);

    const monthlyBars = user && user.isDemo
      ? [
          { label: 'T5', val: 28 },
          { label: 'T6', val: 36 },
          { label: 'T7', val: 31 },
          { label: 'T8', val: 44 },
          { label: 'T9', val: Math.max(50, Math.round(revenue / 1000000)) }
        ]
      : [
          { label: 'T5', val: 0 },
          { label: 'T6', val: 0 },
          { label: 'T7', val: 0 },
          { label: 'T8', val: 0 },
          { label: 'T9', val: Math.round(revenue / 1000000) }
        ];
    const maxVal = Math.max(...monthlyBars.map((b) => b.val), 10);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Xin chào, Admin !</h1>
          <p class="page-subtitle">Bảng điều khiển tổng quan vận hành xưởng, doanh thu, kho và chất lượng QC</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="adm-reset-demo">↻ Khôi phục dữ liệu mẫu</button>
      </div>

      <div class="kpi-grid" data-reveal>
        <div class="kpi-card" data-go="admin-monitor"><div class="kpi-icon">${kpiIcon('edit')}</div><div><div class="kpi-value">${designing}</div><div class="kpi-label">Đơn đang thiết kế</div></div></div>
        <div class="kpi-card" data-go="admin-monitor"><div class="kpi-icon">${kpiIcon('gear')}</div><div><div class="kpi-value">${producing}</div><div class="kpi-label">Đơn đang sản xuất</div></div></div>
        <div class="kpi-card" data-go="admin-monitor"><div class="kpi-icon">${kpiIcon('check')}</div><div><div class="kpi-value">${orders.length}</div><div class="kpi-label">Tổng đơn tháng này</div></div></div>
        <div class="kpi-card" data-go="admin-ops"><div class="kpi-icon">${kpiIcon('coin')}</div><div><div class="kpi-value" style="font-size:23px">${formatCurrency(revenue)}</div><div class="kpi-label">Doanh thu đã thu</div></div></div>
      </div>

      <div class="dashboard-split mb-2" data-reveal>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Biểu đồ doanh thu theo tháng (triệu đ)</h3>
            <span class="badge badge-blue">Dòng tiền cọc + Hoàn tất</span>
          </div>
          <div class="bar-chart">
            ${monthlyBars.map((b) => `
              <div class="bar-col">
                <span class="bar-val">${b.val}tr</span>
                <div class="bar-stick" style="height:${Math.round((b.val / maxVal) * 165)}px" title="${b.label}: ${b.val} triệu đồng"></div>
                <span class="bar-lbl">${b.label}</span>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="card">
          <h3 class="card-title mb-1">Tỷ lệ kiểm tra chất lượng (QC)</h3>
          <div class="donut-wrap">
            <div class="donut" style="--pass-deg:${passDeg}deg">
              <div class="donut-inner">
                <strong style="font-size:24px;color:#16a34a">${passPct}%</strong>
                <span style="font-size:11.5px;color:#64748b">Đạt QC</span>
              </div>
            </div>
            <div style="font-size:13.5px;display:flex;flex-direction:column;gap:8px">
              <div><span class="badge badge-green">● Đạt QC: ${passCount}</span></div>
              <div><span class="badge badge-red">● Lỗi / In lại: ${failCount}</span></div>
              <div class="text-muted" style="font-size:12.5px">Gồm cả sự cố đã khắc phục</div>
            </div>
          </div>
        </section>
      </div>

      <div class="grid-2" data-reveal>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Yêu cầu hủy đơn chờ duyệt (${pendingCancels.length})</h3>
            <button type="button" class="link-more" data-go="admin-ops">Xử lý →</button>
          </div>
          ${pendingCancels.length ? pendingCancels.map((o) => `
            <div class="mini-stat-row mb-1" data-go="admin-ops">
              <span><strong>${escapeHtml(o.code)}</strong> · ${escapeHtml(o.customerName)}</span>
              <span class="badge badge-red">Hoàn ${o.cancelRequest?.refundPercent || 0}%</span>
            </div>
          `).join('') : `<div class="text-muted">Không có yêu cầu hủy đơn chờ duyệt.</div>`}
        </section>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Cảnh báo tồn kho (${lowStock.length})</h3>
            <button type="button" class="link-more" data-go="admin-inventory">Xem kho →</button>
          </div>
          ${lowStock.length ? lowStock.map((m) => `
            <div class="mini-stat-row mb-1" data-go="admin-inventory">
              <span><strong>${escapeHtml(m.code)}</strong> · ${escapeHtml(m.name)}</span>
              <span class="badge badge-red">${m.stock}/${m.minThreshold} ${escapeHtml(m.unit)}</span>
            </div>
          `).join('') : `<div class="text-muted">Kho đủ định mức an toàn.</div>`}
        </section>
      </div>
    `;

    root.querySelectorAll('[data-go]').forEach((el) => { el.onclick = () => window.DesInk.App.navigate(el.dataset.go); });
    root.querySelector('#adm-reset-demo').onclick = () => {
      Store.resetDemoData();
      window.DesInk.App.toast('Đã khôi phục toàn bộ dữ liệu mẫu ban đầu!', 'success');
      window.DesInk.App.rerender();
    };
  }

  function openStaffModal(actor, existing) {
    window.DesInk.App.openModal(
      existing ? `Chỉnh sửa nhân viên — ${existing.code}` : 'Thêm nhân viên mới',
      `
        <div class="grid-2">
          <div class="auth-field"><label>Họ và tên <span class="req">*</span></label><input id="st-name" class="form-control" value="${escapeHtml(existing?.name || '')}" /></div>
          <div class="auth-field"><label>Mã nhân viên</label><input id="st-code" class="form-control" value="${escapeHtml(existing?.code || '')}" placeholder="Tự động nếu để trống" ${existing ? 'disabled' : ''} /></div>
          <div class="auth-field"><label>Email công vụ <span class="req">*</span></label><input id="st-email" type="email" class="form-control" value="${escapeHtml(existing?.email || '')}" /></div>
          <div class="auth-field"><label>Số điện thoại <span class="req">*</span></label><input id="st-phone" class="form-control" value="${escapeHtml(existing?.phone || '')}" maxlength="10" /></div>
        </div>
        <div class="grid-2">
          <div class="auth-field">
            <label>Vai trò phân quyền (RBAC)</label>
            <select id="st-role" class="form-control">
              ${['SALES', 'DESIGNER', 'PRODUCE', 'ADMIN'].map((r) => `<option value="${r}" ${(existing?.role || 'DESIGNER') === r ? 'selected' : ''}>${ROLE_LABELS[r]}</option>`).join('')}
            </select>
          </div>
          <div class="auth-field"><label>Chức danh</label><input id="st-pos" class="form-control" value="${escapeHtml(existing?.position || '')}" placeholder="Vd: Thiết kế, Sales..." /></div>
        </div>
        ${!existing ? `<p class="text-muted" style="font-size:12.5px">Mật khẩu mặc định khởi tạo cho nhân viên mới: <strong>Desink@123</strong></p>` : ''}
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Hủy</button>
        <button type="button" class="btn btn-primary" id="st-save">${existing ? 'Lưu thay đổi' : 'Tạo tài khoản'}</button>
      `
    );
    document.getElementById('st-save').onclick = () => {
      const r = Store.saveStaff(actor, {
        name: document.getElementById('st-name').value,
        code: document.getElementById('st-code').value,
        email: document.getElementById('st-email').value,
        phone: document.getElementById('st-phone').value,
        role: document.getElementById('st-role').value,
        position: document.getElementById('st-pos').value
      }, existing ? existing.id : null);
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast(existing ? 'Cập nhật nhân viên thành công!' : 'Đã tạo tài khoản nhân viên!', 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderAdminStaff(root, actor) {
    const staff = Store.getDb().users.filter((u) => u.role !== 'CUSTOMER');
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Nhân viên &amp; Phân quyền</h1>
          <p class="page-subtitle">Quản lý tài khoản nhân viên theo vai trò (chặn tự khóa chính tài khoản Admin đang đăng nhập)</p>
        </div>
        <button type="button" class="btn btn-primary" id="adm-add-staff">+ Thêm nhân viên</button>
      </div>
      <div class="card" data-reveal>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã NV</th><th>Họ và tên</th><th>Liên hệ</th><th>Vị trí / Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${staff.map((u) => `
                <tr>
                  <td><strong>${escapeHtml(u.code)}</strong></td>
                  <td><strong>${escapeHtml(u.name)}</strong></td>
                  <td>${escapeHtml(u.email)}<div class="text-muted" style="font-size:12.5px">${escapeHtml(u.phone)}</div></td>
                  <td><span class="badge badge-blue">${escapeHtml(u.position || ROLE_LABELS[u.role])}</span></td>
                  <td>${u.status === 'ACTIVE' ? `<span class="badge badge-green">Đang làm</span>` : `<span class="badge badge-red">Đã khóa</span>`}</td>
                  <td>
                    <div class="flex gap-2">
                      <button type="button" class="btn btn-outline btn-sm" data-edit-st="${u.id}">Sửa</button>
                      <button type="button" class="btn ${u.status === 'LOCKED' ? 'btn-success' : 'btn-danger'} btn-sm" data-lock-st="${u.id}">${u.status === 'LOCKED' ? 'Mở khóa' : 'Khóa'}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.querySelector('#adm-add-staff').onclick = () => openStaffModal(actor, null);
    root.querySelectorAll('[data-edit-st]').forEach((b) => {
      b.onclick = () => { const u = staff.find((x) => x.id === b.dataset.editSt); if (u) openStaffModal(actor, u); };
    });
    root.querySelectorAll('[data-lock-st]').forEach((b) => {
      b.onclick = () => {
        const r = Store.toggleStaffLock(actor, b.dataset.lockSt);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast(`Đã cập nhật trạng thái tài khoản ${r.user.code}: ${r.user.status}`, 'success');
        window.DesInk.App.rerender();
      };
    });
  }

  function openProductModal(actor, existing) {
    window.DesInk.App.openModal(
      existing ? `Chỉnh sửa sản phẩm — ${existing.sku}` : 'Thêm sản phẩm / Phôi áo mới',
      `
        <div class="grid-2">
          <div class="auth-field"><label>Mã sản phẩm (SKU)</label><input id="pm-sku" class="form-control" value="${escapeHtml(existing?.sku || '')}" placeholder="Vd: #TS11" ${existing ? 'disabled' : ''} /></div>
          <div class="auth-field"><label>Tên sản phẩm <span class="req">*</span></label><input id="pm-name" class="form-control" value="${escapeHtml(existing?.name || '')}" /></div>
          <div class="auth-field"><label>Danh mục</label><select id="pm-cat" class="form-control">${['Áo polo', 'Áo thun'].map((c) => `<option ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="auth-field"><label>Chất liệu</label><input id="pm-fab" class="form-control" value="${escapeHtml(existing?.fabric || 'Cotton 100%')}" /></div>
          <div class="auth-field"><label>Đơn giá phôi (đ) <span class="req">*</span></label><input id="pm-price" type="number" class="form-control" value="${existing?.price || 199000}" /></div>
          <div class="auth-field"><label>Trạng thái</label><select id="pm-status" class="form-control">${['Còn hàng', 'Hết hàng', 'Ngừng kinh doanh'].map((s) => `<option ${existing?.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        </div>
        <div class="auth-field"><label>Mô tả</label><textarea id="pm-desc" class="form-control">${escapeHtml(existing?.description || '')}</textarea></div>
      `,
      `
        <button type="button" class="btn btn-ghost" onclick="window.DesInk.App.closeModal()">Hủy</button>
        <button type="button" class="btn btn-primary" id="pm-save">Lưu sản phẩm</button>
      `
    );
    document.getElementById('pm-save').onclick = () => {
      const r = Store.saveProduct(actor, {
        sku: document.getElementById('pm-sku').value,
        name: document.getElementById('pm-name').value,
        category: document.getElementById('pm-cat').value,
        fabric: document.getElementById('pm-fab').value,
        price: document.getElementById('pm-price').value,
        status: document.getElementById('pm-status').value,
        description: document.getElementById('pm-desc').value
      }, existing ? existing.id : null);
      if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
      window.DesInk.App.closeModal();
      window.DesInk.App.toast('Đã lưu thông tin sản phẩm!', 'success');
      window.DesInk.App.rerender();
    };
  }

  function renderAdminProducts(root, actor) {
    const products = Store.getDb().products;
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Sản phẩm &amp; Phôi áo</h1>
          <p class="page-subtitle">Tự động áp dụng Soft Delete nếu đã phát sinh đơn hàng, hoặc Hard Delete nếu chưa có đơn</p>
        </div>
        <button type="button" class="btn btn-primary" id="adm-add-prod">+ Thêm sản phẩm</button>
      </div>
      <div class="card" data-reveal>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã SP</th><th>Sản phẩm</th><th>Danh mục</th><th>Chất liệu</th><th>Giá</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${products.map((p) => `
                <tr>
                  <td><strong>${escapeHtml(p.sku)}</strong></td>
                  <td>
                    <div class="flex gap-2" style="align-items:center">
                      <img src="${escapeHtml(p.image)}" alt="" style="width:42px;height:42px;object-fit:contain;border-radius:8px;border:1px solid #d9e5f7" />
                      <strong>${escapeHtml(p.name)}</strong>
                    </div>
                  </td>
                  <td>${escapeHtml(p.category)}</td>
                  <td>${escapeHtml(p.fabric)}</td>
                  <td class="text-primary fw-700">${formatCurrency(p.price)}</td>
                  <td>${p.status === 'Còn hàng' ? `<span class="badge badge-green">Còn hàng</span>` : (p.status === 'Hết hàng' ? `<span class="badge badge-yellow">Hết hàng</span>` : `<span class="badge badge-gray">Ngừng KD</span>`)}</td>
                  <td>
                    <div class="flex gap-2">
                      <button type="button" class="btn btn-outline btn-sm" data-edit-pr="${p.id}">Sửa</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-pr="${p.id}">Ngừng/Xóa</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.querySelector('#adm-add-prod').onclick = () => openProductModal(actor, null);
    root.querySelectorAll('[data-edit-pr]').forEach((b) => {
      b.onclick = () => { const p = products.find((x) => x.id === b.dataset.editPr); if (p) openProductModal(actor, p); };
    });
    root.querySelectorAll('[data-del-pr]').forEach((b) => {
      b.onclick = () => {
        const r = Store.deleteOrDiscontinueProduct(actor, b.dataset.delPr);
        if (!r.ok) return window.DesInk.App.toast(r.error, 'error');
        window.DesInk.App.toast(r.message, r.mode === 'SOFT' ? 'warn' : 'success', 6000);
        window.DesInk.App.rerender();
      };
    });
  }

  function renderAdminPricing(root, actor) {
    const db = Store.getDb();
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Bảng giá in ấn</h1>
          <p class="page-subtitle">Cấu hình đơn giá in ấn theo kỹ thuật in và bậc số lượng</p>
        </div>
      </div>

      <section class="card" data-reveal>
        <h3 class="card-title mb-2">Bảng giá in ấn theo bậc số lượng</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Kỹ thuật in</th><th>SL tối thiểu</th><th>SL tối đa</th><th>Đơn giá / áo</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${db.pricingRules.map((r) => `
                <tr>
                  <td><strong>${escapeHtml(r.printType)}</strong></td>
                  <td>${r.minQty}</td>
                  <td>${r.maxQty}</td>
                  <td><input type="number" class="form-control" style="width:110px;height:34px;padding:0 10px" id="pr-inp-${r.id}" value="${r.unitPrintFee}" /></td>
                  <td><button type="button" class="btn btn-outline btn-sm" style="white-space:nowrap" data-save-rule="${r.id}">Lưu giá</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    root.querySelectorAll('[data-save-rule]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.saveRule;
        const val = root.querySelector('#pr-inp-' + id).value;
        const r = Store.updatePricingRule(actor, id, val);
        if (r.ok) window.DesInk.App.toast('Đã cập nhật bảng giá in!', 'success');
      };
    });
  }

  function renderAdminOps(root, actor) {
    if (opsTab === 'reviews') opsTab = 'cancels';
    const orders = Store.getVisibleOrders(actor);
    const incidents = Store.getVisibleIncidents(actor);
    const auditLogs = Store.getVisibleAuditLogs(actor);
    const cancels = orders.filter((o) => o.cancelRequest);

    root.innerHTML = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Hủy đơn &amp; Sự cố</h1>
      </div>

      <div class="filter-bar" data-reveal>
        <button type="button" class="category-pill ${opsTab === 'cancels' ? 'active' : ''}" data-ot="cancels">Duyệt hủy đơn (${cancels.length})</button>
        <button type="button" class="category-pill ${opsTab === 'incidents' ? 'active' : ''}" data-ot="incidents">Sự cố sản xuất (${incidents.length})</button>
        <button type="button" class="category-pill ${opsTab === 'audit' ? 'active' : ''}" data-ot="audit">Audit Logs (${auditLogs.length})</button>
      </div>

      <div class="card" data-reveal>
        ${opsTab === 'cancels' ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Lý do hủy</th><th>Đề xuất hoàn</th><th>Trạng thái</th><th>Quyết định Admin</th></tr></thead>
              <tbody>
                ${cancels.length ? cancels.map((o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.code)}</strong></td>
                    <td>${escapeHtml(o.customerName)}</td>
                    <td>${escapeHtml(o.cancelRequest.reason)}</td>
                    <td><strong>${o.cancelRequest.refundPercent}%</strong> (${formatCurrency(o.cancelRequest.refundAmount)})</td>
                    <td>${statusBadge(o.status)}</td>
                    <td>
                      ${o.status === 'CHO_DUYET_HUY' ? `
                        <div class="flex gap-2">
                          <button type="button" class="btn btn-success btn-sm" data-dec="APPROVE" data-oid="${o.id}" data-pct="${o.cancelRequest.refundPercent}">Duyệt hủy</button>
                          <button type="button" class="btn btn-danger btn-sm" data-dec="REJECT" data-oid="${o.id}">Từ chối</button>
                        </div>
                      ` : `<span class="text-muted">${escapeHtml(o.cancelRequest.adminStatus)}</span>`}
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="6" style="text-align:center;color:#64748b">Không có yêu cầu hủy đơn nào.</td></tr>`}
              </tbody>
            </table>
          </div>
        ` : opsTab === 'incidents' ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã đơn</th><th>Loại lỗi</th><th>SL lỗi</th><th>Mô tả</th><th>Người báo</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${incidents.length ? incidents.map((inc) => `
                  <tr>
                    <td><strong>${escapeHtml(inc.orderCode)}</strong></td>
                    <td><span class="badge badge-red">${escapeHtml(inc.errorType)}</span></td>
                    <td>${inc.defectQty}</td>
                    <td>${escapeHtml(inc.description)}</td>
                    <td>${escapeHtml(inc.reporter)}</td>
                    <td>${inc.status === 'RESOLVED' ? `<span class="badge badge-green">Đã giải quyết</span>` : `<span class="badge badge-yellow">Chờ duyệt</span>`}</td>
                    <td>${inc.status !== 'RESOLVED' ? `<button type="button" class="btn btn-primary btn-sm" data-res-inc="${inc.id}">Duyệt xử lý</button>` : escapeHtml(inc.resolution)}</td>
                  </tr>
                `).join('') : `<tr><td colspan="7" style="text-align:center;color:#64748b">Không có sự cố sản xuất nào.</td></tr>`}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Thời gian</th><th>Tác nhân</th><th>Hành động</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead>
              <tbody>
                ${auditLogs.length ? auditLogs.map((a) => `
                  <tr>
                    <td style="white-space:nowrap">${formatDateTime(a.time)}</td>
                    <td><strong>${escapeHtml(a.actor)}</strong></td>
                    <td><span class="badge badge-blue">${escapeHtml(a.action)}</span></td>
                    <td><code>${escapeHtml(a.target)}</code></td>
                    <td>${escapeHtml(a.detail)}</td>
                  </tr>
                `).join('') : `<tr><td colspan="5" style="text-align:center;color:#64748b">Chưa có nhật ký hoạt động.</td></tr>`}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    root.querySelectorAll('[data-ot]').forEach((b) => { b.onclick = () => { opsTab = b.dataset.ot; renderAdminOps(root, actor); window.DesInk.App.refreshReveal(); }; });
    root.querySelectorAll('[data-dec]').forEach((b) => {
      b.onclick = () => {
        const r = Store.adminDecideCancel(b.dataset.oid, actor, b.dataset.dec, b.dataset.pct);
        if (r.ok) {
          window.DesInk.App.toast(b.dataset.dec === 'APPROVE' ? 'Đã phê duyệt hủy đơn & hoàn tiền!' : 'Đã từ chối yêu cầu hủy đơn.', 'success');
          window.DesInk.App.rerender();
        }
      };
    });
    root.querySelectorAll('[data-res-inc]').forEach((b) => {
      b.onclick = () => {
        Store.resolveIncident(actor, b.dataset.resInc, 'Đã duyệt xuất bù phôi và kiểm tra máy in.');
        window.DesInk.App.toast('Đã duyệt xử lý sự cố!', 'success');
        window.DesInk.App.rerender();
      };
    });
  }

  function renderAdminMonitor(root, user) {
    const db = Store.getDb();
    const orders = Store.getVisibleOrders(user);
    const materials = db.materials;
    root.innerHTML = `
      <div class="page-header" data-reveal>
        <div>
          <h1 class="page-title">Giám sát đơn hàng &amp; Tồn kho</h1>
          <p class="page-subtitle">Góc nhìn tổng hợp chỉ đọc dành riêng cho Quản trị viên (tách biệt với màn hình tác nghiệp của Sales / Designer / Sản xuất)</p>
        </div>
      </div>

      <section class="card mb-2" data-reveal>
        <div class="card-header">
          <h3 class="card-title">Toàn bộ đơn hàng trong xưởng (${orders.length})</h3>
          <span class="badge badge-blue">Chỉ giám sát</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Sản phẩm</th><th>SL</th><th>Tiến độ</th><th>Trạng thái</th><th>Giá trị</th></tr></thead>
            <tbody>
              ${orders.map((o) => `
                <tr>
                  <td><strong>${escapeHtml(o.code)}</strong></td>
                  <td>${escapeHtml(o.customerName)}</td>
                  <td>${escapeHtml(o.productName)}</td>
                  <td>${o.totalQty}</td>
                  <td style="min-width:120px">
                    <div class="flex-between" style="font-size:12px"><span>${o.progress}%</span></div>
                    <div class="progress-track"><div class="progress-fill ${o.status === 'HOAN_TAT' ? 'green' : (o.thieuVatTu ? 'red' : '')}" style="width:${o.progress}%"></div></div>
                  </td>
                  <td>${statusBadge(o.status)} ${o.thieuVatTu ? `<span class="badge badge-red">Thiếu VT</span>` : ''}</td>
                  <td class="text-primary fw-700">${o.totalAmount ? formatCurrency(o.totalAmount) : 'Chờ báo giá'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" data-reveal>
        <h3 class="card-title mb-2">Tổng quan cảnh báo nguyên vật liệu (${materials.length} mã)</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã VT</th><th>Tên vật liệu</th><th>Loại</th><th>Tồn hiện tại</th><th>Ngưỡng tối thiểu</th><th>Tình trạng</th></tr></thead>
            <tbody>
              ${materials.map((m) => {
                const low = m.stock <= m.minThreshold;
                return `
                  <tr>
                    <td><strong>${escapeHtml(m.code)}</strong></td>
                    <td>${escapeHtml(m.name)}</td>
                    <td>${escapeHtml(m.type)}</td>
                    <td><strong>${m.stock} ${escapeHtml(m.unit)}</strong></td>
                    <td>${m.minThreshold} ${escapeHtml(m.unit)}</td>
                    <td>${low ? `<span class="badge badge-red">Dưới ngưỡng cảnh báo</span>` : `<span class="badge badge-green">An toàn</span>`}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  window.DesInk.AdminViews = {
    renderAdminHome,
    renderAdminMonitor,
    renderAdminStaff,
    renderAdminProducts,
    renderAdminPricing,
    renderAdminOps
  };
})();
