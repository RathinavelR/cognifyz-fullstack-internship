document.addEventListener('DOMContentLoaded', () => {
  const routes = ['/register', '/directory', '/insights'];
  let cachedMembers = [];

  // Elements
  const form = document.getElementById('memberForm');
  const banner = document.getElementById('formBanner');
  const usernameEl = document.getElementById('username');
  const fullNameEl = document.getElementById('fullName');
  const emailEl = document.getElementById('email');
  const dobEl = document.getElementById('dob');
  const roleEl = document.getElementById('role');
  const passwordEl = document.getElementById('password');
  const confirmEl = document.getElementById('confirmPassword');
  const termsEl = document.getElementById('acceptTerms');
  const searchInput = document.getElementById('searchInput');
  const themeToggle = document.getElementById('themeToggle');

  // --------------------------------------------------------------------------
  // 1. Client-Side Hash Router (#/register, #/directory, #/insights)
  // --------------------------------------------------------------------------
  function renderRoute() {
    const hash = window.location.hash.replace('#', '') || '/register';
    const activeRoute = routes.includes(hash) ? hash : '/register';

    routes.forEach((r) => {
      const section = document.getElementById(`view-${r.slice(1)}`);
      if (section) section.classList.toggle('hidden', r !== activeRoute);
    });

    document.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.route === activeRoute);
    });

    if (activeRoute === '/directory') renderDirectory(searchInput.value);
    if (activeRoute === '/insights') renderInsights();
  }

  window.addEventListener('hashchange', renderRoute);

  // --------------------------------------------------------------------------
  // 2. Dynamic Theme Toggle (DOM manipulation)
  // --------------------------------------------------------------------------
  themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    themeToggle.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  });

  // --------------------------------------------------------------------------
  // 3. Live Profile Preview DOM Updates
  // --------------------------------------------------------------------------
  function calcAge(dobStr) {
    if (!dobStr) return '--';
    const dob = new Date(dobStr);
    if (Number.isNaN(dob.getTime())) return '--';
    const diff = Date.now() - dob.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  }

  function updatePreview() {
    const name = fullNameEl.value.trim() || 'Your Name';
    document.getElementById('previewName').textContent = name;
    document.getElementById('previewAvatar').textContent = name.charAt(0).toUpperCase();
    document.getElementById('previewRole').textContent = roleEl.value;
    document.getElementById('previewUsername').textContent = usernameEl.value.trim() || 'username';
    document.getElementById('previewEmail').textContent = emailEl.value.trim() || 'email@example.com';
    document.getElementById('previewAge').textContent = calcAge(dobEl.value);
  }

  [usernameEl, fullNameEl, emailEl, dobEl, roleEl].forEach((el) => {
    el.addEventListener('input', updatePreview);
    el.addEventListener('change', updatePreview);
  });

  // --------------------------------------------------------------------------
  // 4. Complex Validation Rules
  // --------------------------------------------------------------------------
  function updatePasswordChecklist(pwd) {
    const checks = {
      'chk-len': pwd.length >= 8,
      'chk-upper': /[A-Z]/.test(pwd),
      'chk-lower': /[a-z]/.test(pwd),
      'chk-num': /\d/.test(pwd),
      'chk-spec': /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd) && !/\s/.test(pwd),
    };
    Object.entries(checks).forEach(([id, ok]) => {
      document.getElementById(id).classList.toggle('passed', ok);
    });
    return Object.values(checks).every(Boolean);
  }

  function validateForm() {
    let ok = true;
    const setErr = (id, msg) => {
      document.getElementById(id).textContent = msg;
      if (msg) ok = false;
    };

    const uname = usernameEl.value.trim();
    setErr('usernameErr', /^[a-zA-Z0-9_]{4,20}$/.test(uname) ? '' : 'Username must be 4-20 alphanumeric or _ characters.');

    const fname = fullNameEl.value.trim();
    setErr('fullNameErr', fname.length >= 2 ? '' : 'Enter at least 2 characters.');

    const email = emailEl.value.trim();
    setErr('emailErr', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Enter a valid email address.');

    const age = calcAge(dobEl.value);
    setErr('dobErr', typeof age === 'number' && age >= 13 && age <= 100 ? '' : 'Age must be between 13 and 100.');

    const pwdOk = updatePasswordChecklist(passwordEl.value);
    setErr('passwordErr', pwdOk ? '' : 'Complete all password checklist requirements.');

    setErr('confirmPasswordErr', confirmEl.value && confirmEl.value === passwordEl.value ? '' : 'Passwords must match.');
    setErr('termsErr', termsEl.checked ? '' : 'Please accept the terms to continue.');

    return ok;
  }

  passwordEl.addEventListener('input', () => updatePasswordChecklist(passwordEl.value));

  // --------------------------------------------------------------------------
  // 5. Server Sync + Dynamic Directory & Insights
  // --------------------------------------------------------------------------
  async function loadMembers() {
    try {
      const res = await fetch('/api/members');
      const data = await res.json();
      if (data.success) {
        cachedMembers = data.members;
        document.getElementById('navMemberCount').textContent = String(cachedMembers.length);
        renderDirectory(searchInput.value);
        renderInsights();
      }
    } catch (err) {
      console.error(err);
    }
  }

  function renderDirectory(filter = '') {
    const grid = document.getElementById('directoryGrid');
    const q = filter.trim().toLowerCase();
    const list = cachedMembers.filter(
      (m) => m.fullName.toLowerCase().includes(q) || m.username.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
    );
    if (list.length === 0) {
      grid.innerHTML = '<p class="muted">No matching members found.</p>';
      return;
    }
    grid.innerHTML = '';
    list.forEach((m) => {
      const card = document.createElement('div');
      card.className = 'member-tile';
      card.innerHTML = `
        <strong>${m.fullName}</strong>
        <div class="preview-meta">@${m.username}</div>
        <div class="badge-role">${m.role}</div>
        <div class="preview-meta">${m.email}</div>
      `;
      grid.appendChild(card);
    });
  }

  function renderInsights() {
    const box = document.getElementById('insightsContent');
    const byRole = cachedMembers.reduce((acc, m) => {
      acc[m.role] = (acc[m.role] || 0) + 1;
      return acc;
    }, {});
    box.innerHTML = `
      <div class="member-tile"><h3>${cachedMembers.length}</h3><p class="muted">Total Members</p></div>
      <div class="member-tile"><h3>${byRole['Full Stack Intern'] || 0}</h3><p class="muted">Full Stack Interns</p></div>
      <div class="member-tile"><h3>${byRole['Frontend Engineer'] || 0}</h3><p class="muted">Frontend Engineers</p></div>
      <div class="member-tile"><h3>${byRole['Backend Developer'] || 0}</h3><p class="muted">Backend Developers</p></div>
    `;
  }

  searchInput.addEventListener('input', (e) => renderDirectory(e.target.value));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    banner.className = 'banner hidden';

    if (!validateForm()) {
      banner.className = 'banner error';
      banner.textContent = 'Please resolve the highlighted validation errors.';
      return;
    }

    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameEl.value.trim(),
          fullName: fullNameEl.value.trim(),
          email: emailEl.value.trim(),
          role: roleEl.value,
          dob: dobEl.value,
          password: passwordEl.value,
          confirmPassword: confirmEl.value,
          acceptTerms: termsEl.checked,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        banner.className = 'banner error';
        banner.textContent = data.message || 'Server validation failed.';
        return;
      }

      form.reset();
      updatePasswordChecklist('');
      updatePreview();
      banner.className = 'banner success';
      banner.textContent = `Welcome @${data.member.username}! Profile added to directory.`;
      await loadMembers();
    } catch (err) {
      banner.className = 'banner error';
      banner.textContent = 'Network error while saving profile.';
    }
  });

  renderRoute();
  loadMembers();
});
