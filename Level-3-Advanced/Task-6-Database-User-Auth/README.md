# Cognifyz Level 3 - Task 6: Database Integration & User Authentication

## Features
- Persistent **SQLite** database (`data/app.db`) powered by Node's built-in `node:sqlite`
- Salted password hashing (`crypto.scryptSync` + `crypto.timingSafeEqual`)
- Signed Bearer token authentication (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`)
- Protected endpoints (`/api/records`) enforced by `requireAuth` middleware

## Run Instructions
```bash
npm install
npm start
```
Open `http://localhost:3006` in your browser.
