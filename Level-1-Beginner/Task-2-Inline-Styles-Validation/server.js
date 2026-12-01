const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================================
// Middleware Configuration
// ============================================================================
// Parse incoming JSON request bodies (used by fetch() submissions)
app.use(express.json());
// Parse URL-encoded form submissions (fallback if submitted as standard HTML form)
app.use(express.urlencoded({ extended: true }));
// Serve static frontend files from the "public" directory
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================================
// Temporary In-Memory Storage (No Database Used)
// ============================================================================
// Stores validated user objects during the server's runtime.
// Plain-text passwords are NEVER stored in this array.
const registeredUsers = [];

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generates a salted SHA-256/scrypt hash for a password using Node's built-in crypto.
 * Used so plain-text passwords are never stored in memory.
 * @param {string} password
 * @returns {string}
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derivedKey}`;
}

/**
 * Validates registration fields independently on the server.
 * Never trust client-side validation alone.
 * @param {object} data
 * @returns {{ isValid: boolean, errors: object, sanitized: object }}
 */
function validateRegistrationInput(data) {
  const errors = {};

  const fullName = typeof data.fullName === 'string' ? data.fullName.trim() : '';
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const rawPhone = typeof data.phone === 'string' ? data.phone.trim() : String(data.phone || '').trim();
  const phoneDigits = rawPhone.replace(/[\s\-()]/g, '');
  const ageNum = Number(data.age);
  const password = typeof data.password === 'string' ? data.password : '';
  const confirmPassword = typeof data.confirmPassword === 'string' ? data.confirmPassword : '';
  const gender = typeof data.gender === 'string' ? data.gender.trim() : '';

  // 1. Full Name validation
  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Full name must be between 2 and 100 characters.';
  } else if (!/^[a-zA-Z\s.'-]+$/.test(fullName)) {
    errors.fullName = 'Full name can only contain letters, spaces, dots, hyphens, and apostrophes.';
  }

  // 2. Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!emailRegex.test(email)) {
    errors.email = 'Please provide a valid email address (e.g., name@example.com).';
  }

  // 3. Phone Number validation (10-digit numeric phone number)
  if (!rawPhone) {
    errors.phone = 'Phone number is required.';
  } else if (!/^\d{10}$/.test(phoneDigits)) {
    errors.phone = 'Phone number must contain exactly 10 digits.';
  }

  // 4. Age validation
  if (data.age === undefined || data.age === null || String(data.age).trim() === '') {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 120) {
    errors.age = 'Age must be a whole number between 13 and 120.';
  }

  // 5. Gender validation
  const allowedGenders = ['Male', 'Female', 'Other'];
  if (!gender) {
    errors.gender = 'Please select a gender.';
  } else if (!allowedGenders.includes(gender)) {
    errors.gender = 'Please select a valid gender option (Male, Female, or Other).';
  }

  // 6. Password strength validation
  if (!password) {
    errors.password = 'Password is required.';
  } else {
    const hasMinLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password);

    if (!hasMinLength || !hasUpper || !hasLower || !hasNumber || !hasSpecial) {
      errors.password =
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.';
    }
  }

  // 7. Confirm Password validation
  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      fullName,
      email,
      phone: phoneDigits,
      age: ageNum,
      gender,
      passwordHash: password ? hashPassword(password) : '',
    },
  };
}

// ============================================================================
// API Routes
// ============================================================================

/**
 * POST /submit
 * Validates registration input on the server and temporarily stores valid user data.
 */
app.post('/submit', (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Invalid request payload.',
        errors: {},
      });
    }

    const { isValid, errors, sanitized } = validateRegistrationInput(req.body);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Server validation failed. Please correct the highlighted fields.',
        errors,
      });
    }

    // Create user record without any plain-text password
    const newUserRecord = {
      id: registeredUsers.length + 1,
      fullName: sanitized.fullName,
      email: sanitized.email,
      phone: sanitized.phone,
      age: sanitized.age,
      gender: sanitized.gender,
      passwordHash: sanitized.passwordHash,
      registeredAt: new Date().toISOString(),
    };

    registeredUsers.push(newUserRecord);

    // Return safe user details (exclude passwordHash from API response)
    const publicUser = {
      id: newUserRecord.id,
      fullName: newUserRecord.fullName,
      email: newUserRecord.email,
      phone: newUserRecord.phone,
      age: newUserRecord.age,
      gender: newUserRecord.gender,
      registeredAt: newUserRecord.registeredAt,
    };

    return res.status(201).json({
      success: true,
      message: `Registration successful! Welcome, ${publicUser.fullName}.`,
      user: publicUser,
      totalUsers: registeredUsers.length,
    });
  } catch (err) {
    console.error('Error processing registration:', err);
    return res.status(500).json({
      success: false,
      message: 'An unexpected server error occurred. Please try again later.',
    });
  }
});

/**
 * GET /users
 * Returns the list of temporarily stored users (without password fields) and total count.
 */
app.get('/users', (req, res) => {
  try {
    const publicUsers = registeredUsers.map(({ passwordHash, ...safeUser }) => safeUser);
    return res.status(200).json({
      success: true,
      totalUsers: publicUsers.length,
      users: publicUsers,
    });
  } catch (err) {
    console.error('Error retrieving users:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve registered users.',
    });
  }
});

// Handle malformed JSON errors gracefully
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }
  return next(err);
});

// Fallback 404 handler for unknown API routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Requested endpoint was not found.',
  });
});

// ============================================================================
// Start Server
// ============================================================================
app.listen(PORT, () => {
  console.log(`Cognifyz Task 2 Server running at http://localhost:${PORT}`);
});
