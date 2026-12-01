// ============================================================================
// Cognifyz Technologies - Level 1 Task 2
// Frontend Interaction, Client-Side Validation, and API Integration
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Form and field references
  const form = document.getElementById('registrationForm');
  const fullNameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const ageInput = document.getElementById('age');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const genderInputs = document.querySelectorAll('input[name="gender"]');

  // Error message containers
  const fullNameError = document.getElementById('fullNameError');
  const emailError = document.getElementById('emailError');
  const phoneError = document.getElementById('phoneError');
  const ageError = document.getElementById('ageError');
  const genderError = document.getElementById('genderError');
  const passwordError = document.getElementById('passwordError');
  const confirmPasswordError = document.getElementById('confirmPasswordError');

  // UI feedback & control elements
  const togglePasswordBtn = document.getElementById('togglePassword');
  const toggleConfirmPasswordBtn = document.getElementById('toggleConfirmPassword');
  const strengthBar = document.getElementById('strengthBar');
  const strengthText = document.getElementById('strengthText');
  const statusBanner = document.getElementById('statusBanner');
  const submitBtn = document.getElementById('submitBtn');
  const resetBtn = document.getElementById('resetBtn');
  const userCountSpan = document.getElementById('userCount');
  const usersListContainer = document.getElementById('usersListContainer');
  const refreshUsersBtn = document.getElementById('refreshUsersBtn');

  // ==========================================================================
  // 1. Show / Hide Password Toggle
  // ==========================================================================
  function setupPasswordToggle(inputEl, buttonEl) {
    buttonEl.addEventListener('click', () => {
      const isHidden = inputEl.type === 'password';
      inputEl.type = isHidden ? 'text' : 'password';
      buttonEl.textContent = isHidden ? 'Hide' : 'Show';
      buttonEl.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });
  }

  setupPasswordToggle(passwordInput, togglePasswordBtn);
  setupPasswordToggle(confirmPasswordInput, toggleConfirmPasswordBtn);

  // ==========================================================================
  // 2. Password Strength Checker
  // ==========================================================================
  function evaluatePasswordStrength(password) {
    if (!password) {
      return { score: 0, label: 'Not entered', color: '#94a3b8', width: '0%' };
    }

    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) score++;

    if (score <= 2) {
      return { score, label: 'Weak', color: '#dc2626', width: '33%' };
    }
    if (score <= 4) {
      return { score, label: 'Medium', color: '#f59e0b', width: '66%' };
    }
    return { score, label: 'Strong', color: '#16a34a', width: '100%' };
  }

  function updateStrengthUI(password) {
    const result = evaluatePasswordStrength(password);
    strengthBar.style.width = result.width;
    strengthBar.style.backgroundColor = result.color;
    strengthText.textContent = `Password strength: ${result.label}`;
    strengthText.style.color = result.score === 0 ? '#64748b' : result.color;
  }

  // ==========================================================================
  // 3. Field Validation Helpers
  // ==========================================================================
  function setFieldState(inputEl, errorEl, message) {
    errorEl.textContent = message;
    if (inputEl) {
      inputEl.classList.remove('input-error', 'input-valid');
      if (message) {
        inputEl.classList.add('input-error');
      } else {
        inputEl.classList.add('input-valid');
      }
    }
  }

  function validateFullName() {
    const value = fullNameInput.value.trim();
    if (!value) {
      setFieldState(fullNameInput, fullNameError, 'Full name is required.');
      return false;
    }
    if (value.length < 2 || value.length > 100) {
      setFieldState(fullNameInput, fullNameError, 'Full name must be between 2 and 100 characters.');
      return false;
    }
    if (!/^[a-zA-Z\s.'-]+$/.test(value)) {
      setFieldState(fullNameInput, fullNameError, 'Full name can only contain letters, spaces, dots, hyphens, and apostrophes.');
      return false;
    }
    setFieldState(fullNameInput, fullNameError, '');
    return true;
  }

  function validateEmail() {
    const value = emailInput.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!value) {
      setFieldState(emailInput, emailError, 'Email address is required.');
      return false;
    }
    if (!emailRegex.test(value)) {
      setFieldState(emailInput, emailError, 'Enter a valid email address (e.g., name@example.com).');
      return false;
    }
    setFieldState(emailInput, emailError, '');
    return true;
  }

  function validatePhone() {
    const rawValue = phoneInput.value.trim();
    const digitsOnly = rawValue.replace(/[\s\-()]/g, '');
    if (!rawValue) {
      setFieldState(phoneInput, phoneError, 'Phone number is required.');
      return false;
    }
    if (!/^\d{10}$/.test(digitsOnly)) {
      setFieldState(phoneInput, phoneError, 'Phone number must be exactly 10 digits.');
      return false;
    }
    setFieldState(phoneInput, phoneError, '');
    return true;
  }

  function validateAge() {
    const rawValue = ageInput.value.trim();
    const ageNum = Number(rawValue);
    if (!rawValue) {
      setFieldState(ageInput, ageError, 'Age is required.');
      return false;
    }
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 120) {
      setFieldState(ageInput, ageError, 'Age must be a whole number between 13 and 120.');
      return false;
    }
    setFieldState(ageInput, ageError, '');
    return true;
  }

  function getSelectedGender() {
    const checked = document.querySelector('input[name="gender"]:checked');
    return checked ? checked.value : '';
  }

  function validateGender() {
    const selected = getSelectedGender();
    if (!selected) {
      genderError.textContent = 'Please select a gender.';
      return false;
    }
    genderError.textContent = '';
    return true;
  }

  function validatePassword() {
    const value = passwordInput.value;
    updateStrengthUI(value);

    if (!value) {
      setFieldState(passwordInput, passwordError, 'Password is required.');
      return false;
    }

    const strength = evaluatePasswordStrength(value);
    if (strength.score < 5) {
      setFieldState(
        passwordInput,
        passwordError,
        'Use at least 8 characters with uppercase, lowercase, a number, and a special character.'
      );
      return false;
    }

    setFieldState(passwordInput, passwordError, '');
    return true;
  }

  function validateConfirmPassword() {
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!confirmPassword) {
      setFieldState(confirmPasswordInput, confirmPasswordError, 'Please confirm your password.');
      return false;
    }
    if (password !== confirmPassword) {
      setFieldState(confirmPasswordInput, confirmPasswordError, 'Passwords do not match.');
      return false;
    }
    setFieldState(confirmPasswordInput, confirmPasswordError, '');
    return true;
  }

  function validateAllFields() {
    const vName = validateFullName();
    const vEmail = validateEmail();
    const vPhone = validatePhone();
    const vAge = validateAge();
    const vGender = validateGender();
    const vPass = validatePassword();
    const vConfirm = validateConfirmPassword();

    return vName && vEmail && vPhone && vAge && vGender && vPass && vConfirm;
  }

  // ==========================================================================
  // 4. Status Banner & Registered Users Display
  // ==========================================================================
  function showStatus(message, type) {
    statusBanner.textContent = message;
    statusBanner.classList.remove('status-success', 'status-error');
    statusBanner.classList.add(type === 'success' ? 'status-success' : 'status-error');
  }

  function hideStatus() {
    statusBanner.textContent = '';
    statusBanner.classList.remove('status-success', 'status-error');
    statusBanner.style.display = 'none';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderUsersList(users, totalUsers) {
    userCountSpan.textContent = String(totalUsers);

    if (!users || users.length === 0) {
      usersListContainer.innerHTML =
        '<p style="margin: 0; color: #64748b;">No users registered yet. Submit the form above to add a user.</p>';
      return;
    }

    const rowsHtml = users
      .map(
        (u) => `
          <tr>
            <td>#${escapeHtml(u.id)}</td>
            <td>${escapeHtml(u.fullName)}</td>
            <td>${escapeHtml(u.email)}</td>
            <td>${escapeHtml(u.phone)}</td>
            <td>${escapeHtml(u.age)}</td>
            <td>${escapeHtml(u.gender)}</td>
          </tr>
        `
      )
      .join('');

    usersListContainer.innerHTML = `
      <div class="users-table-wrapper">
        <table class="users-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Age</th>
              <th>Gender</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  async function fetchRegisteredUsers() {
    try {
      const response = await fetch('/users');
      const data = await response.json();
      if (response.ok && data.success) {
        renderUsersList(data.users, data.totalUsers);
      }
    } catch (err) {
      console.error('Could not load registered users:', err);
    }
  }

  // ==========================================================================
  // 5. Real-Time Validation Event Listeners
  // ==========================================================================
  fullNameInput.addEventListener('input', validateFullName);
  emailInput.addEventListener('input', validateEmail);
  phoneInput.addEventListener('input', validatePhone);
  ageInput.addEventListener('input', validateAge);
  genderInputs.forEach((radio) => radio.addEventListener('change', validateGender));

  passwordInput.addEventListener('input', () => {
    validatePassword();
    if (confirmPasswordInput.value) {
      validateConfirmPassword();
    }
  });
  confirmPasswordInput.addEventListener('input', validateConfirmPassword);

  refreshUsersBtn.addEventListener('click', fetchRegisteredUsers);

  // ==========================================================================
  // 6. Reset Button Handling
  // ==========================================================================
  function clearValidationUI() {
    [fullNameInput, emailInput, phoneInput, ageInput, passwordInput, confirmPasswordInput].forEach((input) => {
      input.classList.remove('input-error', 'input-valid');
    });
    [fullNameError, emailError, phoneError, ageError, genderError, passwordError, confirmPasswordError].forEach((el) => {
      el.textContent = '';
    });

    // Reset password visibility back to hidden
    passwordInput.type = 'password';
    togglePasswordBtn.textContent = 'Show';
    confirmPasswordInput.type = 'password';
    toggleConfirmPasswordBtn.textContent = 'Show';

    updateStrengthUI('');
  }

  resetBtn.addEventListener('click', () => {
    clearValidationUI();
    hideStatus();
  });

  // ==========================================================================
  // 7. Form Submit Handler (Client Validation -> Express POST /submit)
  // ==========================================================================
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideStatus();

    // Prevent invalid client-side submissions
    if (!validateAllFields()) {
      showStatus('Please fix the highlighted errors before submitting the form.', 'error');
      return;
    }

    const payload = {
      fullName: fullNameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput.value.trim(),
      age: Number(ageInput.value.trim()),
      gender: getSelectedGender(),
      password: passwordInput.value,
      confirmPassword: confirmPasswordInput.value,
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    try {
      const response = await fetch('/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // Display server-side field errors if returned
        if (result.errors) {
          if (result.errors.fullName) setFieldState(fullNameInput, fullNameError, result.errors.fullName);
          if (result.errors.email) setFieldState(emailInput, emailError, result.errors.email);
          if (result.errors.phone) setFieldState(phoneInput, phoneError, result.errors.phone);
          if (result.errors.age) setFieldState(ageInput, ageError, result.errors.age);
          if (result.errors.gender) genderError.textContent = result.errors.gender;
          if (result.errors.password) setFieldState(passwordInput, passwordError, result.errors.password);
          if (result.errors.confirmPassword) {
            setFieldState(confirmPasswordInput, confirmPasswordError, result.errors.confirmPassword);
          }
        }
        showStatus(result.message || 'Server validation failed. Please review your details.', 'error');
        return;
      }

      // Success: reset form, clear validation states, show success message, and refresh user list
      form.reset();
      clearValidationUI();
      showStatus(`${result.message} Total registered users: ${result.totalUsers}`, 'success');
      await fetchRegisteredUsers();
    } catch (err) {
      console.error('Submission error:', err);
      showStatus('Unable to connect to the server. Make sure the Express server is running.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Register Now';
    }
  });

  // Load initial user count and records on page load
  fetchRegisteredUsers();
});
