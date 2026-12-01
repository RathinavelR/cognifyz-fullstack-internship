document.addEventListener('DOMContentLoaded', () => {
  const oauthOutput = document.getElementById('oauthOutput');
  const rateOutput = document.getElementById('rateOutput');
  const weatherOutput = document.getElementById('weatherOutput');
  const ghOutput = document.getElementById('ghOutput');

  async function sha256Base64Url(text) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  document.getElementById('runOauthBtn').addEventListener('click', async () => {
    const username = document.getElementById('oauthUser').value.trim() || 'cognifyz-intern';
    const verifier = `verifier_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    const challenge = await sha256Base64Url(verifier);

    const authRes = await fetch('/oauth/authorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: 'cognifyz-web', codeChallenge: challenge, username }),
    });
    const authData = await authRes.json();

    const tokenRes = await fetch('/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: authData.code, clientId: 'cognifyz-web', codeVerifier: verifier }),
    });
    const tokenData = await tokenRes.json();

    const userRes = await fetch('/oauth/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userData = await userRes.json();

    oauthOutput.textContent = JSON.stringify({ step1_code: authData, step2_token: tokenData, step3_userinfo: userData }, null, 2);
  });

  async function callPing() {
    const res = await fetch('/api/ping');
    const data = await res.json();
    return {
      status: res.status,
      limit: res.headers.get('X-RateLimit-Limit'),
      remaining: res.headers.get('X-RateLimit-Remaining'),
      body: data,
    };
  }

  document.getElementById('pingBtn').addEventListener('click', async () => {
    const result = await callPing();
    rateOutput.textContent = JSON.stringify(result, null, 2);
  });

  document.getElementById('burstBtn').addEventListener('click', async () => {
    const logs = [];
    for (let i = 1; i <= 12; i++) {
      const r = await callPing();
      logs.push(`#${i} -> HTTP ${r.status} (Remaining: ${r.remaining})`);
    }
    rateOutput.textContent = logs.join('\n');
  });

  document.getElementById('weatherBtn').addEventListener('click', async () => {
    const city = document.getElementById('cityInput').value.trim();
    const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    weatherOutput.textContent = JSON.stringify(await res.json(), null, 2);
  });

  document.getElementById('ghBtn').addEventListener('click', async () => {
    const user = document.getElementById('ghInput').value.trim();
    const res = await fetch(`/api/github/${encodeURIComponent(user)}`);
    ghOutput.textContent = JSON.stringify(await res.json(), null, 2);
  });
});
