(function () {
  'use strict';

  const { Store, Utils, Constants } = window.DesInk;
  let authMode = 'login'; // login | register | forgot | otp | reset
  let otpInterval = null;
  let authError = '';

  // Lưu nháp form để khi báo lỗi validation không bao giờ bị xóa trắng ô đã nhập
  let loginDraft = { identifier: '' };
  let regDraft = { name: '', phone: '', password: '', confirmPassword: '', role: 'SALES', agreeTerms: false };
  let forgotDraft = { identifier: '' };

  function eyeIcon(open) {
    return open
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94"/><path d="M1 1l22 22"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }

  function clearOtpTimer() {
    if (otpInterval) {
      clearInterval(otpInterval);
      otpInterval = null;
    }
  }

  function render(mode) {
    const portal = Store.getPortal();
    const isStaffPortal = portal === 'STAFF';
    if (mode) authMode = mode;
    clearOtpTimer();
    const root = document.getElementById('auth-root');
    if (!root) return;

    const isReg = authMode === 'register';
    const otp = Store.getPendingOtp();
    let formHtml = '';

    if (authMode === 'login') {
      formHtml = `
        <h1 class="auth-title">${isStaffPortal ? 'Đăng nhập Nội bộ' : 'Đăng nhập'}</h1>
        <p class="auth-subtitle">${isStaffPortal ? 'Dành cho Sales, Designer, Sản xuất &amp; Admin — hỗ trợ cả tài khoản tự tạo &amp; Demo' : 'Chào mừng trở lại cổng Khách hàng xưởng in ấn DesInk'}</p>
        ${authError ? `<div class="auth-error">${Utils.escapeHtml(authError)}</div>` : ''}
        <form id="form-login" novalidate>
          <div class="auth-field">
            <label for="login-id">Số điện thoại <span class="req">*</span></label>
            <input id="login-id" class="form-control" type="tel" value="${Utils.escapeHtml(loginDraft.identifier)}" placeholder="${isStaffPortal ? 'Nhập số điện thoại nhân viên (10 số)' : 'Nhập số điện thoại (10 số, vd: 0900100001)'}" required />
          </div>
          <div class="auth-field">
            <label for="login-pw">Mật khẩu <span class="req">*</span></label>
            <div class="input-wrap">
              <input id="login-pw" class="form-control" type="password" placeholder="Nhập mật khẩu (tối thiểu 8 ký tự)" required />
              <button type="button" class="pw-toggle" data-toggle-pw="login-pw" aria-label="Hiện/ẩn mật khẩu">${eyeIcon(false)}</button>
            </div>
          </div>
          <div class="flex-between mb-2">
            <button type="button" class="auth-link" id="go-forgot">Quên mật khẩu?</button>
            <span class="text-muted" style="font-size:12.5px">MK Demo: <strong>Desink@123</strong></span>
          </div>
          <button type="submit" class="btn btn-primary auth-submit">ĐĂNG NHẬP</button>
        </form>
        <p class="auth-footer-text">Bạn chưa có tài khoản? <button type="button" class="auth-link auth-link-danger" id="go-register-link">Tạo tài khoản mới (dữ liệu = 0)</button></p>
        <p class="auth-footer-text" style="margin-top:8px;font-size:13px">${isStaffPortal ? 'Bạn là khách hàng? <a href="index.html" class="auth-link">Về Cổng Khách hàng →</a>' : 'Bạn là nhân viên xưởng? <a href="staff.html" class="auth-link">Mở Cổng Nội bộ →</a>'}</p>
      `;
    } else if (authMode === 'register') {
      formHtml = `
        <h1 class="auth-title">${isStaffPortal ? 'Tạo tài khoản Nội bộ' : 'Đăng ký Khách hàng'}</h1>
        <p class="auth-subtitle">${isStaffPortal ? 'Tài khoản mới bắt đầu với <strong>0 đơn / 0 thông báo</strong> để tự quản lý công việc riêng' : 'Tài khoản mới bắt đầu với <strong>0 đơn hàng</strong>, tự do chọn mẫu thiết kế theo ý thích'}</p>
        ${authError ? `<div class="auth-error">${Utils.escapeHtml(authError)}</div>` : ''}
        <form id="form-register" novalidate>
          <div class="auth-field">
            <label for="reg-name">Họ và tên <span class="req">*</span></label>
            <input id="reg-name" class="form-control" type="text" value="${Utils.escapeHtml(regDraft.name)}" placeholder="Nhập họ và tên đầy đủ" required />
          </div>
          ${isStaffPortal ? `
            <div class="auth-field">
              <label for="reg-role">Vai trò làm việc <span class="req">*</span></label>
              <select id="reg-role" class="form-control">
                <option value="SALES" ${regDraft.role === 'SALES' ? 'selected' : ''}>💼 Nhân viên Sales (Tiếp nhận &amp; Báo giá)</option>
                <option value="DESIGNER" ${regDraft.role === 'DESIGNER' ? 'selected' : ''}>🎨 Nhân viên Thiết kế (Bản vẽ &amp; Mockup)</option>
                <option value="PRODUCE" ${regDraft.role === 'PRODUCE' ? 'selected' : ''}>🏭 Nhân viên Sản xuất &amp; Kho (QC &amp; Vật tư)</option>
                <option value="ADMIN" ${regDraft.role === 'ADMIN' ? 'selected' : ''}>🛡️ Quản trị viên (Admin)</option>
              </select>
            </div>
          ` : ''}
          <div class="auth-field">
            <label for="reg-phone">Số điện thoại <span class="req">*</span></label>
            <input id="reg-phone" class="form-control" type="tel" value="${Utils.escapeHtml(regDraft.phone)}" placeholder="10 số bắt đầu bằng 0 (vd: 0987654321)" maxlength="10" required />
          </div>
          <div class="auth-grid-2">
            <div class="auth-field">
              <label for="reg-pw">Mật khẩu <span class="req">*</span></label>
              <div class="input-wrap">
                <input id="reg-pw" class="form-control" type="password" value="${Utils.escapeHtml(regDraft.password)}" placeholder="Ít nhất 8 ký tự" required />
                <button type="button" class="pw-toggle" data-toggle-pw="reg-pw" aria-label="Hiện/ẩn mật khẩu">${eyeIcon(false)}</button>
              </div>
            </div>
            <div class="auth-field">
              <label for="reg-pw2">Xác nhận mật khẩu <span class="req">*</span></label>
              <div class="input-wrap">
                <input id="reg-pw2" class="form-control" type="password" value="${Utils.escapeHtml(regDraft.confirmPassword)}" placeholder="Nhập lại mật khẩu" required />
                <button type="button" class="pw-toggle" data-toggle-pw="reg-pw2" aria-label="Hiện/ẩn mật khẩu">${eyeIcon(false)}</button>
              </div>
            </div>
          </div>
          <p class="text-muted" style="font-size:12.5px;margin:-6px 0 12px">Tối thiểu 8 ký tự (dùng số điện thoại và mật khẩu này để đăng nhập lại sau này).</p>
          <label class="flex gap-2 mb-2" style="align-items:center;font-size:13.5px;color:#475569;cursor:pointer">
            <input type="checkbox" id="reg-terms" ${regDraft.agreeTerms ? 'checked' : ''} style="width:17px;height:17px;accent-color:#1d6cef" />
            <span>Tôi đồng ý với Điều khoản dịch vụ &amp; Chính sách bảo mật</span>
          </label>
          <button type="submit" class="btn btn-primary auth-submit">TIẾP TỤC &amp; NHẬN MÃ OTP</button>
        </form>
        <p class="auth-footer-text">Bạn đã có tài khoản? <button type="button" class="auth-link auth-link-danger" id="go-login-link">Đăng nhập</button></p>
      `;
    } else if (authMode === 'forgot') {
      formHtml = `
        <h1 class="auth-title">Quên mật khẩu</h1>
        <p class="auth-subtitle">Vui lòng nhập Số điện thoại đã đăng ký để nhận mã OTP</p>
        ${authError ? `<div class="auth-error">${Utils.escapeHtml(authError)}</div>` : ''}
        <form id="form-forgot" novalidate>
          <div class="auth-field">
            <label for="forgot-id">Số điện thoại <span class="req">*</span></label>
            <input id="forgot-id" class="form-control" type="tel" value="${Utils.escapeHtml(forgotDraft.identifier)}" placeholder="Nhập số điện thoại đã đăng ký (10 số)" maxlength="10" required />
          </div>
          <button type="submit" class="btn btn-primary auth-submit">GỬI MÃ OTP</button>
        </form>
        <p class="auth-footer-text"><button type="button" class="auth-link" id="go-login-link">← Quay lại Đăng nhập</button></p>
      `;
    } else if (authMode === 'otp') {
      const masked = otp && otp.target ? otp.target.replace(/^(\d{2})\d+(\d{3})$/, '$1*****$2') : '09*****001';
      formHtml = `
        <h1 class="auth-title">Xác nhận tài khoản</h1>
        <p class="auth-subtitle">Vui lòng nhập mã OTP 6 số đã gửi về <strong>${Utils.escapeHtml(masked)}</strong></p>
        ${otp ? `
          <div class="otp-preview-box">
            <div>
              <div style="font-size:12px;color:#1e3a8a;font-weight:600">Mã OTP xác thực (Mô phỏng SMS)</div>
              <div class="otp-code-display">${Utils.escapeHtml(otp.code)}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-autofill-otp">Điền nhanh OTP</button>
          </div>
        ` : ''}
        ${authError ? `<div class="auth-error">${Utils.escapeHtml(authError)}</div>` : ''}
        <form id="form-otp" novalidate>
          <div class="otp-inputs">
            ${[0, 1, 2, 3, 4, 5].map((i) => `<input class="otp-box" type="text" inputmode="numeric" maxlength="1" data-otp-idx="${i}" aria-label="Số OTP ${i + 1}" />`).join('')}
          </div>
          <p class="text-muted" style="text-align:center;font-size:13.5px;margin:0 0 14px">
            Mã OTP hết hạn sau <strong id="otp-ttl" class="text-primary">03:00</strong>
            &nbsp;·&nbsp;
            <button type="button" id="btn-resend-otp" class="auth-link" disabled>Gửi lại OTP (30s)</button>
          </p>
          <button type="submit" class="btn btn-primary auth-submit">${otp && otp.purpose === 'REGISTER' ? 'XÁC NHẬN ĐĂNG KÝ' : 'XÁC NHẬN OTP'}</button>
        </form>
        <p class="auth-footer-text"><button type="button" class="auth-link" id="go-register-link">← Quay lại sửa thông tin</button> &nbsp;·&nbsp; <button type="button" class="auth-link" id="go-login-link">Đăng nhập</button></p>
      `;
    } else if (authMode === 'reset') {
      formHtml = `
        <h1 class="auth-title">Đặt mật khẩu mới</h1>
        <p class="auth-subtitle">Mật khẩu mới tối thiểu 8 ký tự</p>
        ${authError ? `<div class="auth-error">${Utils.escapeHtml(authError)}</div>` : ''}
        <form id="form-reset" novalidate>
          <div class="auth-field">
            <label for="reset-pw">Mật khẩu mới <span class="req">*</span></label>
            <div class="input-wrap">
              <input id="reset-pw" class="form-control" type="password" placeholder="Nhập mật khẩu mới" required />
              <button type="button" class="pw-toggle" data-toggle-pw="reset-pw" aria-label="Hiện/ẩn mật khẩu">${eyeIcon(false)}</button>
            </div>
          </div>
          <div class="auth-field">
            <label for="reset-pw2">Xác nhận mật khẩu <span class="req">*</span></label>
            <div class="input-wrap">
              <input id="reset-pw2" class="form-control" type="password" placeholder="Nhập lại mật khẩu mới" required />
              <button type="button" class="pw-toggle" data-toggle-pw="reset-pw2" aria-label="Hiện/ẩn mật khẩu">${eyeIcon(false)}</button>
            </div>
          </div>
          <button type="submit" class="btn btn-primary auth-submit">CẬP NHẬT MẬT KHẨU</button>
        </form>
      `;
    }

    const demoBtnsHtml = isStaffPortal
      ? `
          <button type="button" class="demo-pill" data-demo-role="SALES">💼 Sales (Lê Minh Tuấn)</button>
          <button type="button" class="demo-pill" data-demo-role="DESIGNER">🎨 Designer (Trần Thị B)</button>
          <button type="button" class="demo-pill" data-demo-role="PRODUCE">🏭 Sản xuất &amp; Kho</button>
          <button type="button" class="demo-pill" data-demo-role="ADMIN">🛡️ Admin (Quách Học Kỳ)</button>
        `
      : `
          <button type="button" class="demo-pill" data-demo-role="CUSTOMER" data-demo-uid="KH01">👤 Nguyễn Văn A</button>
          <button type="button" class="demo-pill" data-demo-role="CUSTOMER" data-demo-uid="KH02">👤 Hoàng Việt Anh</button>
        `;

    root.innerHTML = `
      <div class="auth-card">
        <div class="auth-brand-col">
          <div class="auth-logo-wrap">
            <img src="assets/images/logo-hanger.png" alt="DesInk Logo" class="auth-logo-img" />
            <h2 class="brand-wordmark">DesInk</h2>
          </div>
          <div class="auth-tabs">
            <button type="button" class="auth-tab ${isReg ? 'active' : ''}" id="tab-register">Đăng ký</button>
            <button type="button" class="auth-tab ${!isReg ? 'active' : ''}" id="tab-login">${isStaffPortal ? 'Đăng nhập' : 'Đăng nhập'}</button>
          </div>
          <p class="auth-slogan">${isStaffPortal ? 'DesInk Workspace<br/>Hệ thống Nội bộ Nhân viên &amp; Quản lý' : 'Cổng Khách hàng DesInk<br/>Thiết kế &amp; Đặt in đồng phục theo yêu cầu'}</p>
        </div>
        <div class="auth-form-col">
          ${formHtml}
        </div>
      </div>

      <div class="demo-strip">
        <span class="demo-strip-label">Hoặc dùng tài khoản Demo có sẵn dữ liệu mẫu:</span>
        <div class="demo-btns">
          ${demoBtnsHtml}
        </div>
      </div>
    `;

    bindEvents(root);
  }

  function saveRegDraftFromDom(root) {
    const n = root.querySelector('#reg-name');
    const ph = root.querySelector('#reg-phone');
    const pw = root.querySelector('#reg-pw');
    const pw2 = root.querySelector('#reg-pw2');
    const role = root.querySelector('#reg-role');
    const t = root.querySelector('#reg-terms');
    if (n) regDraft.name = n.value;
    if (ph) regDraft.phone = ph.value;
    if (pw) regDraft.password = pw.value;
    if (pw2) regDraft.confirmPassword = pw2.value;
    if (role) regDraft.role = role.value;
    if (t) regDraft.agreeTerms = t.checked;
  }

  function bindEvents(root) {
    const tabReg = root.querySelector('#tab-register');
    const tabLogin = root.querySelector('#tab-login');
    if (tabReg) tabReg.onclick = () => { authError = ''; render('register'); };
    if (tabLogin) tabLogin.onclick = () => { authError = ''; render('login'); };

    const goReg = root.querySelector('#go-register-link');
    const goLogin = root.querySelector('#go-login-link');
    const goForgot = root.querySelector('#go-forgot');
    if (goReg) goReg.onclick = () => { authError = ''; render('register'); };
    if (goLogin) goLogin.onclick = () => { authError = ''; render('login'); };
    if (goForgot) goForgot.onclick = () => { authError = ''; render('forgot'); };

    root.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.onclick = () => {
        const input = root.querySelector('#' + btn.dataset.togglePw);
        if (!input) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.innerHTML = eyeIcon(!showing);
      };
    });

    root.querySelectorAll('[data-demo-role]').forEach((btn) => {
      btn.onclick = () => {
        const res = Store.quickDemoLogin(btn.dataset.demoRole, btn.dataset.demoUid);
        if (!res.ok) {
          window.DesInk.App.toast(res.error, 'error');
          return;
        }
        authError = '';
        window.DesInk.App.toast(`Đăng nhập Demo: ${res.user.name} (${Constants.ROLE_LABELS[res.user.role]})`, 'success');
        window.DesInk.App.onLoginSuccess(res.user);
      };
    });

    const fLogin = root.querySelector('#form-login');
    if (fLogin) {
      fLogin.onsubmit = (e) => {
        e.preventDefault();
        loginDraft.identifier = root.querySelector('#login-id').value;
        const res = Store.login(loginDraft.identifier, root.querySelector('#login-pw').value);
        if (!res.ok) {
          authError = res.error;
          render('login');
          return;
        }
        authError = '';
        window.DesInk.App.toast(`Xin chào, ${res.user.name}!`, 'success');
        window.DesInk.App.onLoginSuccess(res.user);
      };
    }

    const fReg = root.querySelector('#form-register');
    if (fReg) {
      fReg.onsubmit = (e) => {
        e.preventDefault();
        saveRegDraftFromDom(root);
        const res = Store.startRegister({
          name: regDraft.name,
          phone: regDraft.phone,
          password: regDraft.password,
          confirmPassword: regDraft.confirmPassword,
          role: regDraft.role,
          agreeTerms: regDraft.agreeTerms
        });
        if (!res.ok) {
          authError = res.error;
          render('register');
          return;
        }
        authError = '';
        window.DesInk.App.toast(`Mã OTP của bạn là: ${res.otp.code} (đã hiển thị ngay trên màn hình)`, 'success', 7000);
        render('otp');
      };
    }

    const fForgot = root.querySelector('#form-forgot');
    if (fForgot) {
      fForgot.onsubmit = (e) => {
        e.preventDefault();
        forgotDraft.identifier = root.querySelector('#forgot-id').value;
        const res = Store.startForgotPassword(forgotDraft.identifier);
        if (!res.ok) {
          authError = res.error;
          render('forgot');
          return;
        }
        authError = '';
        window.DesInk.App.toast(`Mã OTP đặt lại mật khẩu: ${res.otp.code}`, 'success', 7000);
        render('otp');
      };
    }

    const fOtp = root.querySelector('#form-otp');
    if (fOtp) {
      const boxes = Array.from(root.querySelectorAll('.otp-box'));
      if (boxes[0]) boxes[0].focus();
      boxes.forEach((box, idx) => {
        box.oninput = () => {
          box.value = box.value.replace(/\D/g, '').slice(0, 1);
          if (box.value && boxes[idx + 1]) boxes[idx + 1].focus();
        };
        box.onkeydown = (e) => {
          if (e.key === 'Backspace' && !box.value && boxes[idx - 1]) boxes[idx - 1].focus();
        };
        box.onpaste = (e) => {
          const text = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
          if (text.length) {
            e.preventDefault();
            boxes.forEach((b, i) => { b.value = text[i] || ''; });
            const next = Math.min(text.length, 5);
            if (boxes[next]) boxes[next].focus();
          }
        };
      });

      const fillBtn = root.querySelector('#btn-autofill-otp');
      if (fillBtn) {
        fillBtn.onclick = () => {
          const otp = Store.getPendingOtp();
          if (!otp) return;
          boxes.forEach((b, i) => { b.value = otp.code[i] || ''; });
          boxes[5].focus();
        };
      }

      const ttlEl = root.querySelector('#otp-ttl');
      const resendBtn = root.querySelector('#btn-resend-otp');
      const updateTimers = () => {
        const otp = Store.getPendingOtp();
        if (!otp) return clearOtpTimer();
        const leftTtl = Math.max(0, Math.ceil((otp.expiresAt - Date.now()) / 1000));
        const mm = String(Math.floor(leftTtl / 60)).padStart(2, '0');
        const ss = String(leftTtl % 60).padStart(2, '0');
        if (ttlEl) ttlEl.textContent = `${mm}:${ss}`;
        const leftResend = Math.max(0, Math.ceil((otp.resendAt - Date.now()) / 1000));
        if (resendBtn) {
          if (leftResend > 0) {
            resendBtn.disabled = true;
            resendBtn.textContent = `Gửi lại OTP (${leftResend}s)`;
          } else {
            resendBtn.disabled = false;
            resendBtn.textContent = 'Gửi lại OTP';
          }
        }
      };
      updateTimers();
      otpInterval = setInterval(updateTimers, 1000);

      if (resendBtn) {
        resendBtn.onclick = () => {
          const r = Store.resendOtp();
          if (!r.ok) {
            window.DesInk.App.toast(r.error, 'error');
            return;
          }
          window.DesInk.App.toast(`Đã gửi lại OTP mới: ${r.otp.code}`, 'success', 7000);
          authError = '';
          render('otp');
        };
      }

      fOtp.onsubmit = (e) => {
        e.preventDefault();
        const code = boxes.map((b) => b.value).join('');
        if (code.length < 6) {
          authError = 'Vui lòng nhập đầy đủ 6 chữ số OTP (hoặc bấm nút "Điền nhanh OTP").';
          render('otp');
          return;
        }
        const res = Store.verifyOtp(code);
        if (!res.ok) {
          authError = res.error;
          render('otp');
          return;
        }
        authError = '';
        if (res.purpose === 'REGISTER') {
          loginDraft.identifier = res.user.phone;
          regDraft = { name: '', phone: '', password: '', confirmPassword: '', role: 'SALES', agreeTerms: false };
          window.DesInk.App.toast(
            'Đăng ký tài khoản thành công! Vui lòng đăng nhập bằng số điện thoại và mật khẩu vừa tạo.',
            'success',
            6000
          );
          render('login');
        } else {
          window.DesInk.App.toast('Xác thực OTP thành công! Hãy nhập mật khẩu mới.', 'success');
          render('reset');
        }
      };
    }

    const fReset = root.querySelector('#form-reset');
    if (fReset) {
      fReset.onsubmit = (e) => {
        e.preventDefault();
        const res = Store.completePasswordReset(root.querySelector('#reset-pw').value, root.querySelector('#reset-pw2').value);
        if (!res.ok) {
          authError = res.error;
          render('reset');
          return;
        }
        authError = '';
        window.DesInk.App.toast('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.', 'success');
        render('login');
      };
    }
  }

  window.DesInk.AuthView = { render, clearOtpTimer };
})();
