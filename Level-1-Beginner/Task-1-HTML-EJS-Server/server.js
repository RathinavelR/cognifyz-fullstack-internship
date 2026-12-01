const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Configure EJS as the server-side template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware to parse HTML form submissions and serve static CSS
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory store for submitted forms during server session
const submissions = [];

// GET / -> Render main HTML form page via EJS
app.get('/', (req, res) => {
  res.render('index', {
    title: 'Cognifyz Task 1 - SSR Form',
    error: null,
    formData: {},
    submissions,
  });
});

// POST /submit -> Handle form submission and render dynamic EJS confirmation page
app.post('/submit', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const track = (req.body.track || '').trim();
  const message = (req.body.message || '').trim();

  if (!name || !email || !track) {
    return res.status(400).render('index', {
      title: 'Cognifyz Task 1 - SSR Form',
      error: 'Please fill in Name, Email, and Preferred Track.',
      formData: { name, email, track, message },
      submissions,
    });
  }

  const record = {
    id: submissions.length + 1,
    name,
    email,
    track,
    message: message || 'No additional notes provided.',
    submittedAt: new Date().toLocaleString(),
  };

  submissions.unshift(record);

  // Dynamically generate the response HTML using EJS
  return res.status(201).render('result', {
    title: 'Submission Received',
    record,
    totalCount: submissions.length,
  });
});

// GET /submissions -> JSON endpoint for quick inspection
app.get('/submissions', (req, res) => {
  res.json({ total: submissions.length, submissions });
});

app.listen(PORT, () => {
  console.log(`Task 1 (EJS SSR Server) running at http://localhost:${PORT}`);
});
