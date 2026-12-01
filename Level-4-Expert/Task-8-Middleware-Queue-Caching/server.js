const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3008;

// ============================================================================
// 1. Custom Middleware Pipeline (Body Parsing, Request ID & Structured Logging)
// ============================================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const requestLogs = [];

app.use((req, res, next) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  const start = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    if (!req.path.startsWith('/api/logs')) {
      requestLogs.unshift({
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        timestamp: new Date().toISOString(),
      });
      if (requestLogs.length > 50) requestLogs.pop();
    }
  });

  next();
});

app.use(express.static(path.join(__dirname, 'public')));

// ============================================================================
// 2. Server-Side TTL Cache Service
// ============================================================================
class CacheStore {
  constructor(defaultTtlMs = 15000) {
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }
    this.hits++;
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  clear() {
    this.store.clear();
  }

  stats() {
    return { size: this.store.size, hits: this.hits, misses: this.misses };
  }
}

const cache = new CacheStore(15000);

// ============================================================================
// 3. Background Task Queue Worker (Asynchronous Job Processor)
// ============================================================================
class TaskQueue {
  constructor() {
    this.jobs = [];
    this.queue = [];
    this.active = false;
  }

  enqueue(type, payload) {
    const job = {
      id: `job_${this.jobs.length + 1}`,
      type,
      payload,
      status: 'queued',
      progress: 0,
      result: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    this.jobs.unshift(job);
    this.queue.push(job);
    this.processNext();
    return job;
  }

  async processNext() {
    if (this.active || this.queue.length === 0) return;
    this.active = true;
    const job = this.queue.shift();

    try {
      job.status = 'processing';
      for (const step of [25, 60, 100]) {
        await new Promise((r) => setTimeout(r, 250));
        job.progress = step;
      }
      job.status = 'completed';
      job.completedAt = new Date().toISOString();
      job.result = `Processed "${job.type}" for ${JSON.stringify(job.payload)}`;
    } catch (err) {
      job.status = 'failed';
      job.result = err.message;
    } finally {
      this.active = false;
      if (this.queue.length > 0) this.processNext();
    }
  }
}

const jobQueue = new TaskQueue();

// ============================================================================
// 4. API Routes
// ============================================================================

// Cached heavy analytics endpoint (simulates 250ms DB/aggregation work on MISS)
app.get('/api/analytics', async (req, res) => {
  const cacheKey = 'analytics:summary';
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.json({ success: true, cacheStatus: 'HIT', stats: cache.stats(), data: cached });
  }

  // Simulated expensive calculation
  await new Promise((r) => setTimeout(r, 250));
  const computed = {
    activeUsers: 148,
    tasksCompleted: jobQueue.jobs.filter((j) => j.status === 'completed').length,
    totalJobs: jobQueue.jobs.length,
    generatedAt: new Date().toISOString(),
  };

  cache.set(cacheKey, computed, 15000);
  res.setHeader('X-Cache', 'MISS');
  return res.json({ success: true, cacheStatus: 'MISS', stats: cache.stats(), data: computed });
});

app.delete('/api/cache', (req, res) => {
  cache.clear();
  res.json({ success: true, message: 'Server cache cleared.', stats: cache.stats() });
});

// Background Job Queue endpoints
app.post('/api/jobs', (req, res) => {
  const { type, target } = req.body || {};
  if (!type) {
    return res.status(400).json({ success: false, message: 'Job type is required.' });
  }
  const job = jobQueue.enqueue(String(type).trim(), { target: String(target || 'default').trim() });
  return res.status(202).json({ success: true, job });
});

app.get('/api/jobs', (req, res) => {
  res.json({ success: true, total: jobQueue.jobs.length, jobs: jobQueue.jobs });
});

app.get('/api/jobs/:id', (req, res) => {
  const job = jobQueue.jobs.find((j) => j.id === req.params.id);
  if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
  return res.json({ success: true, job });
});

// Request Logs Inspector
app.get('/api/logs', (req, res) => {
  res.json({ success: true, logs: requestLogs });
});

// Centralized Error Middleware
app.use((err, req, res, next) => {
  console.error(`[${req.requestId}] Unhandled error:`, err);
  res.status(500).json({ success: false, requestId: req.requestId, message: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Task 8 (Middleware, Task Queue & Caching) running at http://localhost:${PORT}`);
});
