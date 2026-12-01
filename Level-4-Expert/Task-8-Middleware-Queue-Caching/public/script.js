document.addEventListener('DOMContentLoaded', () => {
  const cacheOutput = document.getElementById('cacheOutput');
  const jobsList = document.getElementById('jobsList');
  const logsOutput = document.getElementById('logsOutput');

  async function refreshLogs() {
    const res = await fetch('/api/logs');
    const data = await res.json();
    logsOutput.textContent = JSON.stringify((data.logs || []).slice(0, 10), null, 2);
  }

  async function refreshJobs() {
    const res = await fetch('/api/jobs');
    const data = await res.json();
    if (!data.jobs || data.jobs.length === 0) {
      jobsList.textContent = 'No jobs queued yet.';
      return;
    }
    jobsList.innerHTML = '';
    data.jobs.slice(0, 5).forEach((job) => {
      const div = document.createElement('div');
      div.className = 'job-item';
      div.textContent = `${job.id} | ${job.type} | ${job.status.toUpperCase()} (${job.progress}%)`;
      jobsList.appendChild(div);
    });
  }

  document.getElementById('fetchAnalyticsBtn').addEventListener('click', async () => {
    const t0 = performance.now();
    const res = await fetch('/api/analytics');
    const elapsedMs = (performance.now() - t0).toFixed(1);
    const data = await res.json();
    cacheOutput.textContent = JSON.stringify(
      {
        httpCacheHeader: res.headers.get('X-Cache'),
        requestId: res.headers.get('X-Request-Id'),
        clientMeasuredMs: Number(elapsedMs),
        ...data,
      },
      null,
      2
    );
    refreshLogs();
  });

  document.getElementById('clearCacheBtn').addEventListener('click', async () => {
    const res = await fetch('/api/cache', { method: 'DELETE' });
    cacheOutput.textContent = JSON.stringify(await res.json(), null, 2);
    refreshLogs();
  });

  document.getElementById('enqueueBtn').addEventListener('click', async () => {
    await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: document.getElementById('jobType').value,
        target: document.getElementById('jobTarget').value,
      }),
    });
    await refreshJobs();
    setTimeout(refreshJobs, 900);
    refreshLogs();
  });

  document.getElementById('refreshLogsBtn').addEventListener('click', refreshLogs);

  refreshJobs();
  refreshLogs();
});
