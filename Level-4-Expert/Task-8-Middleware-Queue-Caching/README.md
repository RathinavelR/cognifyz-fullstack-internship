# Cognifyz Level 4 - Task 8: Advanced Server-Side Functionality

## Features
- **Custom Middleware Pipeline**: Request ID injection (`X-Request-Id`), response timing logger (`GET /api/logs`), body parsing, and error handling
- **Background Job Queue**: Asynchronous `TaskQueue` processor (`POST /api/jobs`, `GET /api/jobs`, `GET /api/jobs/:id`)
- **Server-Side TTL Caching**: `CacheStore` with `X-Cache: HIT | MISS`, cache stats, and `DELETE /api/cache` invalidation

## Run Instructions
```bash
npm install
npm start
```
Open `http://localhost:3008` in your browser.
