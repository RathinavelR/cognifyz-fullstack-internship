# Cognifyz Level 4 - Task 7: Advanced API Usage & External API Integration

## Features
- **OAuth 2.0 Authorization Code + PKCE Flow** (`/oauth/authorize`, `/oauth/token`, `/oauth/userinfo`)
- **External API Integration** (`GET /api/weather?city=...` via Open-Meteo & `GET /api/github/:username` via GitHub REST API)
- **Sliding-Window Rate Limiter** (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `429 Too Many Requests`)

## Run Instructions
```bash
npm install
npm start
```
Open `http://localhost:3007` in your browser.
