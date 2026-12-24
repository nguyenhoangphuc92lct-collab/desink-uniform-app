(function () {
  'use strict';

  const { Store, Constants, AuthView, SharedViews } = window.DesInk;
  const { ROLE_LABELS, ROLE_DEFAULT_VIEW } = Constants;

  let currentView = null;
  let globalSearch = '';
  let revealObserver = null;

  // Ma trận phân quyền màn hình: 3 vai trò (Khách hàng, Nhân viên, Quản lý)
  const ALLOWED_VIEWS_BY_ROLE = {
    CUSTOMER: [
      'customer-home',
      'customer-products',
      'customer-custom-design',
      'customer-designs',
      'customer-mockup',
      'customer-checkout',
      'customer-tracking',
      'customer-contact',
      'shared-notifications',
      'shared-account'
    ],
    STAFF: [
      'staff-home',
      'sales-orders',
      'designer-orders',
      'produce-orders',
      'produce-inventory',
      'sales-customers',
      'shared-notifications',
      'shared-account'
    ],
    ADMIN: [
      'admin-home',
      'admin-monitor',
      'sales-orders',
      'designer-orders',
      'admin-produce',
      'admin-inventory',
      'sales-customers',
      'admin-staff',
      'admin-products',
      'admin-pricing',
      'admin-ops',
      'shared-notifications',
      'shared-account'
    ]
  };

  const ICONS = {
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/></svg>`,
    bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    cal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    orders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    people: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
    tag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`
  };

  function ensureSidebarBackdrop() {
    let bd = document.getElementById('sidebar-backdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'sidebar-backdrop';
      bd.className = 'sidebar-backdrop';
      bd.onclick = closeMobileSidebar;
      document.body.appendChild(bd);
    }
    return bd;
  }

  function openMobileSidebar() {
    const sb = document.getElementById('sidebar');
    const bd = ensureSidebarBackdrop();
    if (sb) sb.classList.add('open');
    if (bd) bd.classList.add('open');
  }

  function closeMobileSidebar() {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  function isViewAllowed(user, viewId) {
    if (!user || !Store.isRoleAllowedInPortal(user.role)) return false;
    const allowed = ALLOWED_VIEWS_BY_ROLE[user.role] || [];
    return allowed.includes(viewId);
  }

  function getMenuForRole(role, unreadCount) {
    const notifBadge = unreadCount > 0 ? unreadCount : 0;
    if (role === 'CUSTOMER') {
      return [
        { id: 'customer-home', label: 'Trang chủ', icon: 'home', match: ['customer-home'] },
        { id: 'customer-products', label: 'Sản phẩm', icon: 'bag', match: ['customer-products', 'customer-custom-design'] },
        { id: 'customer-designs', label: 'Đơn thiết kế của tôi', icon: 'edit', match: ['customer-designs', 'customer-mockup', 'customer-checkout'] },
        { id: 'customer-tracking', label: 'Theo dõi đơn hàng', icon: 'cal', match: ['customer-tracking'] },
        { id: 'shared-notifications', label: 'Thông báo', icon: 'bell', badge: notifBadge, match: ['shared-notifications'] },
        { id: 'shared-account', label: 'Tài khoản', icon: 'user', match: ['shared-account'] },
        { id: 'customer-contact', label: 'Liên hệ', icon: 'chat', match: ['customer-contact'] }
      ];
    }
    if (role === 'STAFF') {
      return [
        { id: 'staff-home', label: 'Trang chủ', icon: 'home' },
        { id: 'sales-orders', label: 'Đơn hàng và Báo giá', icon: 'orders' },
        { id: 'designer-orders', label: 'Thiết kế mẫu', icon: 'edit' },
        { id: 'produce-orders', label: 'Sản xuất và QC', icon: 'gear' },
        { id: 'produce-inventory', label: 'Kho vật liệu', icon: 'box' },
        { id: 'sales-customers', label: 'Khách hàng', icon: 'people' },
        { id: 'shared-notifications', label: 'Thông báo', icon: 'bell', badge: notifBadge },
        { id: 'shared-account', label: 'Tài khoản', icon: 'user' }
      ];
    }
    // ADMIN — Quản lý xưởng
    return [
      { id: 'admin-home', label: 'Trang chủ', icon: 'home' },
      { id: 'admin-monitor', label: 'Giám sát đơn và Kho', icon: 'eye' },
      { id: 'admin-produce', label: 'Sản xuất', icon: 'gear' },
      { id: 'admin-inventory', label: 'Kho vật liệu', icon: 'box' },
      { id: 'admin-staff', label: 'Nhân viên', icon: 'user' },
      { id: 'admin-products', label: 'Sản phẩm', icon: 'bag' },
      { id: 'admin-pricing', label: 'Bảng giá in', icon: 'tag' },
      { id: 'admin-ops', label: 'Hủy và Sự cố', icon: 'shield' },
      { id: 'shared-notifications', label: 'Thông báo', icon: 'bell', badge: notifBadge },
      { id: 'shared-account', label: 'Tài khoản', icon: 'user' }
    ];
  }

  function renderSidebar(user) {
    const sb = document.getElementById('sidebar');
    const unread = Store.getUserNotifications(user).filter((n) => !n.read).length;
    const menu = getMenuForRole(user.role, unread);

    sb.innerHTML = `
      <div class="sidebar-brand" id="sb-brand-home">
        <img src="assets/images/logo-hanger.png" alt="DesInk" />
        <h2 class="brand-wordmark">DesInk</h2>
      </div>
      <div class="sidebar-role-chip">${ROLE_LABELS[user.role]}</div>
      <nav class="sidebar-nav">
        ${menu.map((item) => {
          const isActive = item.match ? item.match.includes(currentView) : currentView === item.id;
          return `
            <button type="button" class="nav-item ${isActive ? 'active' : ''}" data-nav="${item.id}">
              ${ICONS[item.icon] || ICONS.home}
              <span>${item.label}</span>
              ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
            </button>
          `;
        }).join('')}
      </nav>
      <div class="sidebar-footer">
        <button type="button" class="sidebar-logout" id="btn-logout">
          ${ICONS.logout}
          <span>Đăng xuất</span>
        </button>
      </div>
    `;

    sb.querySelector('#sb-brand-home').onclick = () => navigate(ROLE_DEFAULT_VIEW[user.role]);
    sb.querySelectorAll('[data-nav]').forEach((b) => {
      b.onclick = () => navigate(b.dataset.nav);
    });
    sb.querySelector('#btn-logout').onclick = () => {
      Store.logout();
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      toast('Đã đăng xuất khỏi hệ thống.', 'success');
      boot();
    };
  }

  function renderTopbar(user) {
    const tb = document.getElementById('topbar');
    const unread = Store.getUserNotifications(user).filter((n) => !n.read).length;
    const placeholder = user.role === 'CUSTOMER'
      ? 'Tìm kiếm sản phẩm áo đồng phục...'
      : 'Tìm mã đơn (#DH0123), khách hàng...';

    tb.innerHTML = `
      <button type="button" class="mobile-menu-btn" id="btn-mobile-menu" aria-label="Mở menu điều hướng">${ICONS.menu}</button>
      <div class="search-box">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input id="global-search" class="search-input" type="search" placeholder="${placeholder}" value="${globalSearch.replace(/"/g, '&quot;')}" />
      </div>
      <div class="topbar-actions">
        <div class="role-badge-static" title="Vai trò cố định theo phiên đăng nhập — đồng bộ Realtime xuyên thiết bị">
          <span class="role-dot ${Store.getRealtimeStatus() === 'connected' ? 'live' : 'reconnecting'}" id="rt-dot"></span>
          <span id="rt-label" style="font-size:11.5px;color:#15803d;font-weight:700">${Store.getRealtimeStatus() === 'connected' ? 'LIVE' : (Store.getRealtimeStatus() === 'local' ? 'LOCAL' : 'SYNC...')}</span>
          <span class="role-sep">|</span>
          <span>${ROLE_LABELS[user.role]}</span>
          <span class="role-sep">·</span>
          <strong>${user.name}</strong>
        </div>
        <button type="button" class="icon-btn" id="tb-notif" title="Thông báo">
          ${ICONS.bell}
          ${unread > 0 ? `<span class="icon-badge">${unread}</span>` : ''}
        </button>
        <button type="button" class="icon-btn" id="tb-account" title="Tài khoản">
          ${ICONS.user}
        </button>
      </div>
    `;

    const sInput = tb.querySelector('#global-search');
    sInput.onkeydown = (e) => {
      if (e.key === 'Enter') {
        globalSearch = sInput.value.trim();
        if (user.role === 'CUSTOMER') navigate('customer-products');
        else if (user.role === 'STAFF') navigate('sales-orders');
        else if (user.role === 'ADMIN') navigate('admin-monitor');
        else rerender();
      }
    };
    sInput.oninput = (e) => {
      globalSearch = e.target.value;
      if (['customer-products', 'sales-orders'].includes(currentView)) {
        renderCurrentView(user);
      }
    };

    const mmBtn = tb.querySelector('#btn-mobile-menu');
    if (mmBtn) mmBtn.onclick = openMobileSidebar;
    tb.querySelector('#tb-notif').onclick = () => navigate('shared-notifications');
    tb.querySelector('#tb-account').onclick = () => navigate('shared-account');
  }

  function renderCurrentView(user) {
    const root = document.getElementById('view-root');
    if (!root) return;

    if (!isViewAllowed(user, currentView)) {
      toast('Truy cập bị từ chối: Vai trò hiện tại không có quyền xem giao diện này!', 'error');
      currentView = ROLE_DEFAULT_VIEW[user.role];
      syncHash(currentView);
    }

    const CustomerViews = window.DesInk.CustomerViews;
    const StaffViews = window.DesInk.StaffViews;
    const AdminViews = window.DesInk.AdminViews;

    switch (currentView) {
      case 'shared-notifications': SharedViews.renderNotifications(root, user); break;
      case 'shared-account': SharedViews.renderAccount(root, user); break;

      case 'customer-home': CustomerViews.renderHome(root, user); break;
      case 'customer-products': CustomerViews.renderProducts(root, user, globalSearch); break;
      case 'customer-custom-design': CustomerViews.renderCustomDesign(root, user); break;
      case 'customer-designs': CustomerViews.renderMyDesigns(root, user); break;
      case 'customer-mockup': CustomerViews.renderMockupViewer(root, user); break;
      case 'customer-checkout': CustomerViews.renderCheckout(root, user); break;
      case 'customer-tracking': CustomerViews.renderTracking(root, user); break;
      case 'customer-contact': CustomerViews.renderContact(root, user); break;

      case 'staff-home': StaffViews.renderStaffHome(root, user); break;
      case 'sales-orders': StaffViews.renderSalesOrders(root, user, globalSearch); break;
      case 'sales-customers': StaffViews.renderCustomersList(root, user); break;

      case 'designer-orders': StaffViews.renderDesignerOrders(root, user); break;

      case 'produce-orders': StaffViews.renderProduceOrders(root, user); break;
      case 'produce-inventory': StaffViews.renderInventory(root, user); break;

      case 'admin-home': AdminViews.renderAdminHome(root, user); break;
      case 'admin-monitor': AdminViews.renderAdminMonitor(root, user); break;
      case 'admin-produce': StaffViews.renderProduceOrders(root, user); break;
      case 'admin-inventory': StaffViews.renderInventory(root, user); break;
      case 'admin-staff': AdminViews.renderAdminStaff(root, user); break;
      case 'admin-products': AdminViews.renderAdminProducts(root, user); break;
      case 'admin-pricing': AdminViews.renderAdminPricing(root, user); break;
      case 'admin-ops': AdminViews.renderAdminOps(root, user); break;

      default:
        currentView = ROLE_DEFAULT_VIEW[user.role];
        syncHash(currentView);
        renderCurrentView(user);
        return;
    }

    refreshReveal();
  }

  function syncHash(viewId) {
    if (viewId && window.location.hash !== '#' + viewId) {
      history.replaceState(null, '', '#' + viewId);
    }
  }

  function navigate(viewId) {
    closeMobileSidebar();
    const user = Store.getCurrentUser();
    if (!user) return boot();
    if (!isViewAllowed(user, viewId)) {
      toast('Truy cập bị từ chối: Vai trò hiện tại không có quyền xem giao diện này!', 'error');
      const fallback = ROLE_DEFAULT_VIEW[user.role];
      currentView = fallback;
      syncHash(fallback);
      renderSidebar(user);
      renderTopbar(user);
      renderCurrentView(user);
      return false;
    }
    currentView = viewId;
    syncHash(viewId);
    renderSidebar(user);
    renderTopbar(user);
    renderCurrentView(user);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }

  function rerender() {
    const user = Store.getCurrentUser();
    if (!user) return boot();
    renderSidebar(user);
    renderTopbar(user);
    renderCurrentView(user);
  }

  function onLoginSuccess(user) {
    AuthView.clearOtpTimer();
    document.getElementById('auth-root').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    const hashView = window.location.hash ? window.location.hash.slice(1) : '';
    if (hashView && isViewAllowed(user, hashView)) {
      currentView = hashView;
    } else {
      currentView = ROLE_DEFAULT_VIEW[user.role];
    }
    syncHash(currentView);
    rerender();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function boot() {
    const user = Store.getCurrentUser();
    if (!user) {
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('auth-root').classList.remove('hidden');
      AuthView.render('login');
      return;
    }
    onLoginSuccess(user);
  }

  // ============ Modal & Toast ============
  function openModal(title, bodyHtml, footerHtml, sizeClass) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-card ${sizeClass || ''}">
        <div class="modal-header">
          <h3>${title}</h3>
          <button type="button" class="modal-close" id="modal-x" aria-label="Đóng">×</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    root.classList.remove('hidden');
    root.querySelector('#modal-x').onclick = closeModal;
    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
  }

  let pendingRerenderOnModalClose = false;

  function closeModal() {
    const root = document.getElementById('modal-root');
    root.classList.add('hidden');
    root.innerHTML = '';
    if (pendingRerenderOnModalClose) {
      pendingRerenderOnModalClose = false;
      rerender();
    }
  }

  function handleStatusChange(status) {
    const dot = document.getElementById('rt-dot');
    const lbl = document.getElementById('rt-label');
    if (dot) {
      dot.classList.toggle('live', status === 'connected');
      dot.classList.toggle('reconnecting', status !== 'connected');
    }
    if (lbl) {
      lbl.textContent = status === 'connected' ? 'LIVE' : (status === 'local' ? 'LOCAL' : 'SYNC...');
      lbl.style.color = status === 'connected' ? '#15803d' : '#b45309';
    }
  }

  function handleRemoteUpdate(eventLabel) {
    const shell = document.getElementById('app-shell');
    const wasLoggedIn = shell && !shell.classList.contains('hidden');
    const user = Store.getCurrentUser();

    if (wasLoggedIn && !user) {
      toast('Tài khoản của bạn vừa bị Quản trị viên khóa hoặc đăng xuất!', 'error', 6000);
      boot();
      return;
    }

    if (!user) return;

    const modalOpen = !document.getElementById('modal-root').classList.contains('hidden');
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag);

    if (modalOpen || isTyping) {
      renderSidebar(user);
      pendingRerenderOnModalClose = modalOpen;
      toast(`⚡ Realtime: ${eventLabel}`, 'success', 3200);
      return;
    }

    const savedY = window.scrollY;
    rerender();
    window.scrollTo({ top: savedY, behavior: 'instant' });
    toast(`⚡ Realtime: ${eventLabel}`, 'success', 3200);
  }

  function toast(message, type, duration) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = `toast ${type || ''}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(30px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, duration || 3800);
  }

  // ============ Scroll Effects ============
  function refreshReveal() {
    const els = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!els.length) return;

    if (revealObserver) revealObserver.disconnect();

    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        requestAnimationFrame(() => el.classList.add('is-visible'));
      } else {
        revealObserver.observe(el);
      }
    });
  }

  function initScrollEffects() {
    const bar = document.getElementById('scroll-progress');
    const topbar = document.getElementById('topbar');
    const btt = document.getElementById('back-to-top');

    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (y / docH) * 100));
      if (bar) bar.style.width = pct + '%';
      if (topbar) topbar.classList.toggle('is-scrolled', y > 16);
      if (btt) btt.classList.toggle('show', y > 220);

      document.querySelectorAll('[data-parallax]').forEach((img) => {
        const shift = Math.min(36, y * 0.14);
        img.style.transform = `translateY(${shift}px)`;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    if (btt) btt.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    onScroll();
  }

  // Chặn người dùng tự đổi URL hash để mở màn hình vai trò khác
  window.addEventListener('hashchange', () => {
    const user = Store.getCurrentUser();
    if (!user) return;
    const requested = window.location.hash ? window.location.hash.slice(1) : '';
    if (!requested) return;
    if (!isViewAllowed(user, requested)) {
      toast('Truy cập bị từ chối: Vai trò hiện tại không có quyền xem giao diện này!', 'error');
      const fallback = ROLE_DEFAULT_VIEW[user.role];
      currentView = fallback;
      syncHash(fallback);
      rerender();
    } else if (requested !== currentView) {
      currentView = requested;
      rerender();
    }
  });

  // Đồng bộ dữ liệu realtime giữa Cổng Khách hàng (index.html) và Cổng Nội bộ (staff.html)
  window.addEventListener('storage', (e) => {
    if (e.key === 'desink_db_v1') {
      if (Store.reloadFromStorage()) {
        const user = Store.getCurrentUser();
        if (user) rerender();
      }
    }
    if (e.key === 'desink_session_customer_v1' || e.key === 'desink_session_staff_v1') {
      boot();
    }
  });

  // Expose API
  window.DesInk.App = {
    navigate,
    rerender,
    onLoginSuccess,
    openModal,
    closeModal,
    toast,
    refreshReveal
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileSidebar();
  });

  document.addEventListener('DOMContentLoaded', async () => {
    ensureSidebarBackdrop();
    initScrollEffects();
    await Store.initRealtime(handleRemoteUpdate, handleStatusChange);
    boot();
  });
})();
