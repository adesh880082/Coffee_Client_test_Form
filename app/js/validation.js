/* ==========================================================================
   validation.js
   Required-field, email, phone and date validation helpers.
   ========================================================================== */

window.CoffeeForm = window.CoffeeForm || {};

window.CoffeeForm.Validation = (function () {

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^[+]?[\d\s().-]{7,}$/;

  function isEmail(value) {
    return EMAIL_RE.test(String(value || '').trim());
  }

  function isPhone(value) {
    const digits = String(value || '').replace(/\D/g, '');
    return PHONE_RE.test(String(value || '').trim()) && digits.length >= 7;
  }

  function isRequired(value) {
    return String(value || '').trim().length > 0;
  }

  function showError(inputEl, errorEl, message) {
    if (inputEl) inputEl.classList.add('error');
    if (errorEl) errorEl.textContent = message;
  }

  function clearError(inputEl, errorEl) {
    if (inputEl) inputEl.classList.remove('error');
    if (errorEl) errorEl.textContent = '';
  }

  function clearErrorOnInput(inputEl, errorEl) {
    if (!inputEl) return;
    inputEl.addEventListener('input', () => clearError(inputEl, errorEl));
    inputEl.addEventListener('change', () => clearError(inputEl, errorEl));
  }

  /** Step 1 — address must not be empty */
  function validateStep1(els) {
    const value = els.eventAddress.value;
    if (!isRequired(value)) {
      showError(els.eventAddress, els.addressError, 'Please enter your event address.');
      return false;
    }
    clearError(els.eventAddress, els.addressError);
    return true;
  }

  /** Step 2 — event date required, end date required when multi-day */
  function validateStep2(els) {
    let valid = true;

    if (!isRequired(els.eventDate.value)) {
      showError(els.eventDate, els.eventDateError, 'Please select your event date.');
      valid = false;
    } else {
      clearError(els.eventDate, els.eventDateError);
    }

    if (els.multipleDays.checked) {
      if (!isRequired(els.endDate.value)) {
        showError(els.endDate, els.endDateError, 'Please select an end date.');
        valid = false;
      } else if (els.eventDate.value && els.endDate.value < els.eventDate.value) {
        showError(els.endDate, els.endDateError, 'End date cannot be before the event date.');
        valid = false;
      } else {
        clearError(els.endDate, els.endDateError);
      }
    } else {
      clearError(els.endDate, els.endDateError);
    }

    return valid;
  }

  /** Step 3 — name required, email + phone valid */
  function validateStep3(els) {
    let valid = true;

    if (!isRequired(els.firstName.value)) {
      showError(els.firstName, els.firstNameError, 'First name is required.');
      valid = false;
    } else {
      clearError(els.firstName, els.firstNameError);
    }

    if (!isRequired(els.lastName.value)) {
      showError(els.lastName, els.lastNameError, 'Last name is required.');
      valid = false;
    } else {
      clearError(els.lastName, els.lastNameError);
    }

    if (!isRequired(els.email.value)) {
      showError(els.email, els.emailError, 'Email is required.');
      valid = false;
    } else if (!isEmail(els.email.value)) {
      showError(els.email, els.emailError, 'Please enter a valid email address.');
      valid = false;
    } else {
      clearError(els.email, els.emailError);
    }

    if (!isRequired(els.phone.value)) {
      showError(els.phone, els.phoneError, 'Phone number is required.');
      valid = false;
    } else if (!isPhone(els.phone.value)) {
      showError(els.phone, els.phoneError, 'Please enter a valid phone number.');
      valid = false;
    } else {
      clearError(els.phone, els.phoneError);
    }

    return valid;
  }

  return {
    isEmail,
    isPhone,
    isRequired,
    showError,
    clearError,
    clearErrorOnInput,
    validateStep1,
    validateStep2,
    validateStep3
  };
})();
