const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3005;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory REST resource collection (seeded with sample tasks)
let nextId = 3;
const items = [
  {
    id: 1,
    title: 'Design RESTful API Endpoints',
    category: 'Backend',
    priority: 'High',
    status: 'Completed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: 'Connect Frontend Fetch Client',
    category: 'Full Stack',
    priority: 'Medium',
    status: 'In Progress',
    createdAt: new Date().toISOString(),
  },
];

// GET /api/items (supports optional ?status=... and ?q=...)
app.get('/api/items', (req, res) => {
  const { status, q } = req.query;
  let result = [...items];
  if (status && status !== 'All') {
    result = result.filter((item) => item.status === status);
  }
  if (q) {
    const term = String(q).toLowerCase();
    result = result.filter(
      (item) => item.title.toLowerCase().includes(term) || item.category.toLowerCase().includes(term)
    );
  }
  res.json({ success: true, total: result.length, items: result });
});

// GET /api/items/:id
app.get('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const item = items.find((i) => i.id === id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }
  return res.json({ success: true, item });
});

// POST /api/items
app.post('/api/items', (req, res) => {
  const { title, category, priority, status } = req.body || {};
  if (!title || String(title).trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Title is required (min 2 characters).' });
  }
  const newItem = {
    id: nextId++,
    title: String(title).trim(),
    category: String(category || 'General').trim(),
    priority: ['Low', 'Medium', 'High'].includes(priority) ? priority : 'Medium',
    status: ['Pending', 'In Progress', 'Completed'].includes(status) ? status : 'Pending',
    createdAt: new Date().toISOString(),
  };
  items.push(newItem);
  return res.status(201).json({ success: true, item: newItem });
});

// PUT /api/items/:id
app.put('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }
  const { title, category, priority, status } = req.body || {};
  if (title !== undefined && String(title).trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Title must be at least 2 characters.' });
  }

  items[idx] = {
    ...items[idx],
    title: title !== undefined ? String(title).trim() : items[idx].title,
    category: category !== undefined ? String(category).trim() : items[idx].category,
    priority: ['Low', 'Medium', 'High'].includes(priority) ? priority : items[idx].priority,
    status: ['Pending', 'In Progress', 'Completed'].includes(status) ? status : items[idx].status,
    updatedAt: new Date().toISOString(),
  };
  return res.json({ success: true, item: items[idx] });
});

// DELETE /api/items/:id
app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }
  const [deleted] = items.splice(idx, 1);
  return res.json({ success: true, deleted });
});

app.listen(PORT, () => {
  console.log(`Task 5 (RESTful CRUD API) running at http://localhost:${PORT}`);
});
