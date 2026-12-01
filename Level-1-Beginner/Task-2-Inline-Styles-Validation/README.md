# Cognifyz Technologies — Level 1 Task 2

**Inline Styles, Basic Interaction, and Server-Side Validation**

A beginner-friendly full-stack user registration application built with **HTML5**, **CSS3 (with inline styles)**, **JavaScript**, **Node.js**, and **Express.js**.

---

## Project Structure

```text
cognifyz-task-2/
├── public/
│   ├── index.html     # Registration form with inline styles
│   ├── style.css      # Responsive rules, hover/focus states, validation classes
│   └── script.js      # Client-side validation, password visibility & API calls
├── server.js          # Express server, server-side validation, in-memory storage
├── package.json       # Project metadata and dependencies
└── README.md          # Setup, execution, and testing guide
```

---

## Features Implemented

1. **HTML5 Registration Form**
   - Full Name, Email Address, Phone Number, Age, Gender (Male/Female/Other), Password, Confirm Password, Submit, and Reset buttons.
2. **Inline Styles + Responsive CSS**
   - Clean Cognifyz-inspired centered card layout on a light gradient background, with rounded corners, padding, borders, hover states, and mobile responsiveness.
3. **Client-Side JavaScript Interaction**
   - Show/Hide toggles for both Password and Confirm Password.
   - Real-time validation for name, email format, 10-digit phone number, age (13–120), gender selection, password strength meter (Weak/Medium/Strong), and password matching.
   - Blocks invalid submissions and shows inline field errors + status banner.
4. **Server-Side Validation (`POST /submit`)**
   - Independently validates every field on the Express server (never relying on client-side validation alone).
   - Returns `400 Bad Request` with structured field errors when invalid, or `201 Created` when valid.
5. **Temporary In-Memory Storage (`GET /users`)**
   - Validated users are stored in an in-memory JavaScript array (no MongoDB/MySQL).
   - Plain-text passwords are **never** stored—passwords are salted and hashed with Node's built-in `crypto.scryptSync`, and `GET /users` omits password data entirely.
   - Displays the live total number of registered users and user records table.

---

## Installation & Running Instructions

1. **Open a terminal inside the project folder:**
   ```bash
   cd C:\Users\ADMIN\Downloads\cognifyz-task-2
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the Node.js / Express server:**
   ```bash
   npm start
   ```
   *(Or run `node server.js`)*

4. **Open in your browser:**
   ```
   http://localhost:3000
   ```

---

## Testing Guide

### 1. Valid Submission Test (Frontend)
- Fill in:
  - **Full Name:** `Priya Sharma`
  - **Email:** `priya.sharma@example.com`
  - **Phone:** `9876543210`
  - **Age:** `22`
  - **Gender:** `Female`
  - **Password:** `Strong@123`
  - **Confirm Password:** `Strong@123`
- Click **Register Now**.
- **Expected Result:** Green success banner appears, `Total Registered Users` increments to `1`, and the user appears in the **Registered Users (Server Memory)** table without any password displayed.

### 2. Invalid Client-Side Validation Test
- Enter an invalid email (`priya@`), a 5-digit phone number (`12345`), weak password (`abc`), or mismatched Confirm Password.
- **Expected Result:** Inline red error messages appear immediately, the form is blocked from submitting, and an error banner warns to fix the highlighted fields.

### 3. Direct Server-Side Validation Test (Bypassing Browser)
You can verify that `server.js` validates independently using `curl` or PowerShell:

**Invalid request (missing/bad fields):**
```bash
curl -X POST http://localhost:3000/submit -H "Content-Type: application/json" -d "{\"fullName\":\"A\",\"email\":\"bad-email\",\"phone\":\"123\",\"age\":10,\"gender\":\"Invalid\",\"password\":\"weak\",\"confirmPassword\":\"diff\"}"
```
- **Expected Result:** HTTP `400` with JSON `success: false` and detailed `errors` per field.

**Valid request:**
```bash
curl -X POST http://localhost:3000/submit -H "Content-Type: application/json" -d "{\"fullName\":\"Rahul Verma\",\"email\":\"rahul@example.com\",\"phone\":\"9876543210\",\"age\":24,\"gender\":\"Male\",\"password\":\"Secure@2026\",\"confirmPassword\":\"Secure@2026\"}"
```
- **Expected Result:** HTTP `201` with `success: true`, sanitized `user` object (no plain-text password), and updated `totalUsers`.

**Retrieve stored users:**
```bash
curl http://localhost:3000/users
```
