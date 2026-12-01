document.addEventListener('DOMContentLoaded', () => {
  const TOKEN_KEY = 'cognifyz_task6_token';
  const statusBox = document.getElementById('statusBox');
  const authSection = document.getElementById('authSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const recordsList = document.getElementById('recordsList');

  function showStatus(msg, type = 'success') {
    statusBox.textContent = msg;
    statusBox.className = `alert ${type}`;
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    document.getElementById('welcomeUser').textContent = `Welcome, ${user.fullName}`;
    document.getElementById('userEmail').textContent = user.email;
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    loadRecords();
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    authSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
  }

  async function loadRecords() {
    const res = await fetch('/api/records', {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.status === 401) {
      clearSession();
      return;
    }
    const data = await res.json();
    recordsList.innerHTML = '';
    if (!data.records || data.records.length === 0) {
      recordsList.innerHTML = '<p class="muted">No records stored yet.</p>';
      return;
    }
    data.records.forEach((rec) => {
      const row = document.createElement('div');
      row.className = 'record-row';
      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = rec.title;
      const details = document.createElement('div');
      details.className = 'muted';
      details.textContent = rec.details;
      info.append(title, details);

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        const dRes = await fetch(`/api/records/${rec.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        if (dRes.ok) loadRecords();
      });

      row.append(info, delBtn);
      recordsList.appendChild(row);
    });
  }

  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
      }),
    });
    const data = await res.json();
    if (!res.ok) return showStatus(data.message, 'error');
    showStatus('Registration successful! Logged in.');
    e.target.reset();
    setSession(data.token, data.user);
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value,
      }),
    });
    const data = await res.json();
    if (!res.ok) return showStatus(data.message, 'error');
    showStatus('Login successful!');
    e.target.reset();
    setSession(data.token, data.user);
  });

  document.getElementById('recordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/records', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({
        title: document.getElementById('recTitle').value,
        details: document.getElementById('recDetails').value,
      }),
    });
    const data = await res.json();
    if (!res.ok) return showStatus(data.message, 'error');
    e.target.reset();
    showStatus('Record saved to SQLite database.');
    loadRecords();
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    clearSession();
    showStatus('Logged out.');
  });

  // Restore session if token exists
  if (getToken()) {
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${getToken()}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.user) setSession(getToken(), d.user);
        else clearSession();
      })
      .catch(clearSession);
  }
});
