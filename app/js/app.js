/* ==========================================================================
   app.js
   Application state, DOM wiring, quantity selectors, step navigation glue,
   backend API stubs (ready to be swapped for real endpoints) and the
   isolated address-autocomplete integration point.
   ========================================================================== */

(function () {
  'use strict';

  const Validation = window.CoffeeForm.Validation;
  const Quote = window.CoffeeForm.Quote;
  const Stepper = window.CoffeeForm.Stepper;

  const QTY_RULES = {
    hours: { min: 1, max: 24, step: 1, default: 2 },
    guests: { min: 25, max: 1000, step: 25, default: 100 }
  };

  const state = {
    hours: QTY_RULES.hours.default,
    guests: QTY_RULES.guests.default,
    address: '',
    eventDate: '',
    multipleDays: false,
    endDate: '',
    startTime: '8:00',
    meridiem: 'AM',
    outsideServiceArea: false,
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    eventType: '',
    instructions: ''
  };

  let els = {};

  /* --------------------------------------------------------------------
   * Backend API stubs
   * Each function currently resolves with mocked data after a short
   * delay. Swap the body for a real fetch() call to the noted endpoint
   * without changing any calling code.
   * ------------------------------------------------------------------ */
  const API = {
    // GET /api/check-service-area?address=...
    checkServiceArea(address) {
      return new Promise(resolve => {
        window.setTimeout(() => {
          const outside = /\bfar\b|\bremote\b|\d{5}9$/i.test(address);
          resolve({ outsideServiceArea: outside, travelFee: outside ? 75 : 0 });
        }, 350);
      });
    },
    // POST /api/check-availability { address, eventDate, endDate, startTime, meridiem }
    checkAvailability(payload) {
      return new Promise(resolve => {
        window.setTimeout(() => resolve({ available: true }), 400);
      });
    },
    // POST /api/get-quote { ...full form state }
    getQuote(payload) {
      return new Promise(resolve => {
        window.setTimeout(() => resolve(Quote.calculate(payload)), 300);
      });
    },
    // POST /api/book-event { ...full form state }
    bookEvent(payload) {
      return new Promise(resolve => {
        window.setTimeout(() => resolve({ confirmed: true, reference: 'CQ-' + Date.now() }), 500);
      });
    }
  };

  /* --------------------------------------------------------------------
   * Address autocomplete — isolated integration point.
   * When a Google Maps API key/script is available, call
   * AddressAutocomplete.attach(els.eventAddress) after the Places
   * library has loaded. Until then this is a no-op plain text field.
   * ------------------------------------------------------------------ */
  const AddressAutocomplete = {
    attach(inputEl) {
      if (!window.google || !window.google.maps || !window.google.maps.places) return;
      const autocomplete = new google.maps.places.Autocomplete(inputEl, { types: ['geocode'] });
      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (place && place.formatted_address) {
          inputEl.value = place.formatted_address;
        }
      });
    }
  };

  function cacheEls() {
    els = {
      hoursValue: document.getElementById('hoursValue'),
      guestsValue: document.getElementById('guestsValue'),
      ctaGetQuote: document.getElementById('ctaGetQuote'),

      eventAddress: document.getElementById('eventAddress'),
      addressError: document.getElementById('addressError'),
      step1Back: document.getElementById('step1Back'),
      step1Continue: document.getElementById('step1Continue'),

      eventDate: document.getElementById('eventDate'),
      eventDateError: document.getElementById('eventDateError'),
      multipleDays: document.getElementById('multipleDays'),
      endDateGroup: document.getElementById('endDateGroup'),
      endDate: document.getElementById('endDate'),
      endDateError: document.getElementById('endDateError'),
      startTime: document.getElementById('startTime'),
      checkAvailabilityBtn: document.getElementById('checkAvailabilityBtn'),
      serviceAreaBanner: document.getElementById('serviceAreaBanner'),
      serviceAreaBannerClose: document.getElementById('serviceAreaBannerClose'),
      step2Back: document.getElementById('step2Back'),
      step2Continue: document.getElementById('step2Continue'),

      firstName: document.getElementById('firstName'),
      firstNameError: document.getElementById('firstNameError'),
      lastName: document.getElementById('lastName'),
      lastNameError: document.getElementById('lastNameError'),
      email: document.getElementById('email'),
      emailError: document.getElementById('emailError'),
      phone: document.getElementById('phone'),
      phoneError: document.getElementById('phoneError'),
      company: document.getElementById('company'),
      eventType: document.getElementById('eventType'),
      instructions: document.getElementById('instructions'),
      step3Back: document.getElementById('step3Back'),
      step3ViewQuote: document.getElementById('step3ViewQuote'),

      summaryHours: document.getElementById('summaryHours'),
      summaryGuests: document.getElementById('summaryGuests'),
      summaryAddress: document.getElementById('summaryAddress'),
      summaryDate: document.getElementById('summaryDate'),
      summaryTime: document.getElementById('summaryTime'),
      summaryBaristas: document.getElementById('summaryBaristas'),
      summaryTravelFee: document.getElementById('summaryTravelFee'),
      summarySubtotal: document.getElementById('summarySubtotal'),
      summaryTaxes: document.getElementById('summaryTaxes'),
      summaryTotal: document.getElementById('summaryTotal'),
      step4Back: document.getElementById('step4Back'),
      step4BookNow: document.getElementById('step4BookNow'),

      successStatus: document.getElementById('successStatus'),
      downloadQuoteBtn: document.getElementById('downloadQuoteBtn'),
      bookEventBtn: document.getElementById('bookEventBtn'),
      backHomeBtn: document.getElementById('backHomeBtn')
    };
  }

  /* ------------------------------ Quantity selectors ------------------------------ */

  function updateQtyDisplay(field) {
    const rule = QTY_RULES[field];
    const valueEl = field === 'hours' ? els.hoursValue : els.guestsValue;
    valueEl.textContent = state[field];

    const wrapper = valueEl.closest('.quantity-selector');
    const minusBtn = wrapper.querySelector('.qty-minus');
    const plusBtn = wrapper.querySelector('.qty-plus');
    minusBtn.disabled = state[field] <= rule.min;
    plusBtn.disabled = state[field] >= rule.max;
  }

  function stepQty(field, direction) {
    const rule = QTY_RULES[field];
    const nextValue = state[field] + (direction * rule.step);
    state[field] = Math.min(rule.max, Math.max(rule.min, nextValue));
    updateQtyDisplay(field);
  }

  function bindQuantitySelectors() {
    document.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.target;
        const direction = btn.classList.contains('qty-plus') ? 1 : -1;
        stepQty(field, direction);
      });
    });
    updateQtyDisplay('hours');
    updateQtyDisplay('guests');
  }

  /* ------------------------------ Time dropdown ------------------------------ */

  function populateStartTimeOptions() {
    const times = [];
    for (let h = 12, first = true; ; ) {
      for (const m of ['00', '30']) {
        times.push(`${h}:${m}`);
      }
      h = h === 12 ? 1 : h + 1;
      if (h === 12 && !first) break;
      first = false;
    }
    els.startTime.innerHTML = times.map(t => `<option value="${t}">${t}</option>`).join('');
    els.startTime.value = state.startTime;
  }

  function bindMeridiemToggle() {
    document.querySelectorAll('.meridiem-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.meridiem-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.meridiem = btn.dataset.meridiem;
      });
    });
  }

  /* ------------------------------ Step 2 helpers ------------------------------ */

  function today() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }

  function bindMultipleDaysToggle() {
    els.multipleDays.addEventListener('change', () => {
      state.multipleDays = els.multipleDays.checked;
      els.endDateGroup.classList.toggle('expanded', state.multipleDays);
      if (!state.multipleDays) {
        els.endDate.value = '';
        state.endDate = '';
        Validation.clearError(els.endDate, els.endDateError);
      }
    });
  }

  function bindCheckAvailability() {
    els.checkAvailabilityBtn.addEventListener('click', async () => {
      els.checkAvailabilityBtn.disabled = true;
      const originalHtml = els.checkAvailabilityBtn.innerHTML;
      els.checkAvailabilityBtn.innerHTML = 'Checking&hellip;';

      const areaResult = await API.checkServiceArea(state.address);
      state.outsideServiceArea = areaResult.outsideServiceArea;
      await API.checkAvailability({
        address: state.address,
        eventDate: els.eventDate.value,
        startTime: els.startTime.value,
        meridiem: state.meridiem
      });

      els.serviceAreaBanner.hidden = !state.outsideServiceArea;
      els.checkAvailabilityBtn.disabled = false;
      els.checkAvailabilityBtn.innerHTML = originalHtml;
    });

    els.serviceAreaBannerClose.addEventListener('click', () => {
      els.serviceAreaBanner.hidden = true;
    });
  }

  /* ------------------------------ Navigation ------------------------------ */

  function goToStep1() {
    Stepper.show('step1');
  }

  function bindLanding() {
    els.ctaGetQuote.addEventListener('click', goToStep1);
  }

  function bindStep1() {
    els.step1Back.addEventListener('click', () => Stepper.show('landing'));
    els.step1Continue.addEventListener('click', () => {
      state.address = els.eventAddress.value.trim();
      if (!Validation.validateStep1(els)) return;
      Stepper.show('step2');
    });
    Validation.clearErrorOnInput(els.eventAddress, els.addressError);
    AddressAutocomplete.attach(els.eventAddress);
  }

  function bindStep2() {
    els.eventDate.min = today();
    els.endDate.min = today();

    els.step2Back.addEventListener('click', () => Stepper.show('step1'));
    els.step2Continue.addEventListener('click', () => {
      state.eventDate = els.eventDate.value;
      state.endDate = els.endDate.value;
      state.startTime = els.startTime.value;
      if (!Validation.validateStep2(els)) return;
      Stepper.show('step3');
    });

    Validation.clearErrorOnInput(els.eventDate, els.eventDateError);
    Validation.clearErrorOnInput(els.endDate, els.endDateError);
  }

  function bindStep3() {
    els.step3Back.addEventListener('click', () => Stepper.show('step2'));
    els.step3ViewQuote.addEventListener('click', () => {
      state.firstName = els.firstName.value.trim();
      state.lastName = els.lastName.value.trim();
      state.email = els.email.value.trim();
      state.phone = els.phone.value.trim();
      state.company = els.company.value.trim();
      state.eventType = els.eventType.value;
      state.instructions = els.instructions.value.trim();

      if (!Validation.validateStep3(els)) return;

      Quote.render(state, els);
      Stepper.show('step4');
    });

    [els.firstName, els.lastName, els.email, els.phone].forEach(input => {
      const errorEl = document.getElementById(input.id + 'Error');
      Validation.clearErrorOnInput(input, errorEl);
    });
  }

  function bindStep4() {
    els.step4Back.addEventListener('click', () => Stepper.show('step3'));
    els.step4BookNow.addEventListener('click', async () => {
      els.step4BookNow.disabled = true;
      await API.bookEvent(state);
      els.step4BookNow.disabled = false;
      Stepper.show('success');
    });
  }

  /* ------------------------------ Success screen ------------------------------ */

  function buildQuoteText() {
    const result = Quote.calculate(state);
    return [
      'Coffee Catering — Instant Quote',
      '--------------------------------',
      `Hours of Service: ${state.hours}`,
      `Guests: ${state.guests}`,
      `Address: ${state.address}`,
      `Date: ${Quote.formatDate(state.eventDate)}${state.multipleDays ? ' – ' + Quote.formatDate(state.endDate) : ''}`,
      `Time: ${state.startTime} ${state.meridiem}`,
      `Estimated Baristas: ${result.baristas}`,
      `Travel Fee: ${Quote.formatCurrency(result.travelFee)}`,
      `Subtotal: ${Quote.formatCurrency(result.subtotal)}`,
      `Taxes: ${Quote.formatCurrency(result.taxes)}`,
      `Estimated Total: ${Quote.formatCurrency(result.total)}`,
      '',
      `Contact: ${state.firstName} ${state.lastName} — ${state.email} — ${state.phone}`
    ].join('\n');
  }

  function bindSuccess() {
    els.downloadQuoteBtn.addEventListener('click', () => {
      const blob = new Blob([buildQuoteText()], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'coffee-catering-quote.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    els.bookEventBtn.addEventListener('click', async () => {
      els.bookEventBtn.disabled = true;
      const result = await API.bookEvent(state);
      els.successStatus.textContent = result.confirmed
        ? `Booking confirmed — reference ${result.reference}.`
        : '';
      els.bookEventBtn.disabled = false;
    });

    els.backHomeBtn.addEventListener('click', () => {
      Stepper.show('landing');
    });
  }

  /* ------------------------------ Init ------------------------------ */

  function init() {
    cacheEls();
    Stepper.init();
    bindQuantitySelectors();
    populateStartTimeOptions();
    bindMeridiemToggle();
    bindMultipleDaysToggle();
    bindCheckAvailability();
    bindLanding();
    bindStep1();
    bindStep2();
    bindStep3();
    bindStep4();
    bindSuccess();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
