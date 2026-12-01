const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3004;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const members = [];

app.post('/api/members', (req, res) => {
  const { username, fullName, email, role, dob, password, confirmPassword, acceptTerms } = req.body || {};
  const errors = {};

  if (!username || !/^[a-zA-Z0-9_]{4,20}$/.test(String(username).trim())) {
    errors.username = 'Username must be 4-20 alphanumeric/underscore characters.';
  } else if (members.some((m) => m.username.toLowerCase() === String(username).trim().toLowerCase())) {
    errors.username = 'Username is already taken.';
  }
  if (!fullName || String(fullName).trim().length < 2) {
    errors.fullName = 'Full name is required (min 2 chars).';
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())) {
    errors.email = 'Valid email is required.';
  }
  if (!dob) {
    errors.dob = 'Date of birth is required.';
  }
  const pwd = String(password || '');
  if (
    pwd.length < 8 ||
    !/[A-Z]/.test(pwd) ||
    !/[a-z]/.test(pwd) ||
    !/\d/.test(pwd) ||
    !/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd) ||
    /\s/.test(pwd)
  ) {
    errors.password = 'Password does not meet complexity requirements.';
  }
  if (pwd !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (!acceptTerms) {
    errors.acceptTerms = 'You must accept the terms.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed.', errors });
  }

  const member = {
    id: members.length + 1,
    username: String(username).trim(),
    fullName: String(fullName).trim(),
    email: String(email).trim().toLowerCase(),
    role: String(role || 'Full Stack Intern').trim(),
    dob,
    joinedAt: new Date().toISOString(),
  };

  members.push(member);
  return res.status(201).json({ success: true, member, total: members.length });
});

app.get('/api/members', (req, res) => {
  res.json({ success: true, total: members.length, members });
});

app.listen(PORT, () => {
  console.log(`Task 4 (Complex Validation & SPA Routing) running at http://localhost:${PORT}`);
});
