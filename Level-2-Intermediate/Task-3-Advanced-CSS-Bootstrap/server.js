const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const enrollments = [];

app.post('/api/enroll', (req, res) => {
  const { name, email, track, experience } = req.body || {};
  if (!name || !email || !track) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and track selection are required.',
    });
  }
  const entry = {
    id: enrollments.length + 1,
    name: String(name).trim(),
    email: String(email).trim(),
    track: String(track).trim(),
    experience: String(experience || 'Beginner').trim(),
    createdAt: new Date().toISOString(),
  };
  enrollments.push(entry);
  return res.status(201).json({
    success: true,
    message: `Thank you, ${entry.name}! Your inquiry for ${entry.track} was received.`,
    totalEnrollments: enrollments.length,
    entry,
  });
});

app.get('/api/enrollments', (req, res) => {
  res.json({ success: true, total: enrollments.length, enrollments });
});

app.listen(PORT, () => {
  console.log(`Task 3 (Bootstrap & Advanced CSS) running at http://localhost:${PORT}`);
});
