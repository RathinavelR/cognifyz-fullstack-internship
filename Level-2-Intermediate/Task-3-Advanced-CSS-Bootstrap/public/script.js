document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('enrollForm');
  const alertBox = document.getElementById('enrollAlert');
  const trackSelect = document.getElementById('enrollTrack');
  const heroEnrollCount = document.getElementById('heroEnrollCount');

  // Pre-select track when user clicks any track card button
  document.querySelectorAll('.select-track-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      trackSelect.value = btn.dataset.track;
      document.getElementById('enroll').scrollIntoView({ behavior: 'smooth' });
    });
  });

  async function refreshCount() {
    try {
      const res = await fetch('/api/enrollments');
      const data = await res.json();
      if (data.success) heroEnrollCount.textContent = String(data.total);
    } catch (err) {
      console.error(err);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('enrollName').value.trim(),
      email: document.getElementById('enrollEmail').value.trim(),
      track: trackSelect.value,
      experience: document.getElementById('enrollExp').value,
    };

    try {
      const res = await fetch('/api/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      alertBox.className = `alert ${res.ok ? 'alert-success' : 'alert-danger'}`;
      alertBox.textContent = data.message;
      if (res.ok) {
        form.reset();
        heroEnrollCount.textContent = String(data.totalEnrollments);
      }
    } catch (err) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = 'Could not reach server.';
    }
  });

  refreshCount();
});
