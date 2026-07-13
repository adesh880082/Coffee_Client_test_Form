/* ==========================================================================
   quote.js
   Barista estimation, pricing calculation and quote-summary rendering.
   Pricing constants are intentionally isolated in CONFIG so this whole
   module can later be swapped for a POST /api/get-quote call without
   touching any other file.
   ========================================================================== */

window.CoffeeForm = window.CoffeeForm || {};

window.CoffeeForm.Quote = (function () {

  const CONFIG = {
    basePrice: 300,
    pricePerHour: 100,
    pricePerGuest: 3,
    taxRate: 0.08,
    guestsPerBarista: 50
  };

  function calculateBaristas(guests) {
    return Math.max(1, Math.ceil(guests / CONFIG.guestsPerBarista));
  }

  /**
   * Demo travel-fee logic. Replace with the value returned by
   * GET /api/check-service-area once the backend is available.
   */
  function calculateTravelFee(state) {
    return state.outsideServiceArea ? 75 : 0;
  }

  function calculate(state) {
    const baristas = calculateBaristas(state.guests);
    const travelFee = calculateTravelFee(state);
    const subtotal = CONFIG.basePrice
      + (state.hours * CONFIG.pricePerHour)
      + (state.guests * CONFIG.pricePerGuest)
      + travelFee;
    const taxes = subtotal * CONFIG.taxRate;
    const total = subtotal + taxes;

    return { baristas, travelFee, subtotal, taxes, total };
  }

  function formatCurrency(amount) {
    return '$' + amount.toFixed(2).replace(/\.00$/, '');
  }

  function formatTime(startTime, meridiem) {
    return startTime ? `${startTime} ${meridiem}` : '—';
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const [y, m, d] = dateStr.split('-');
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function render(state, els) {
    const result = calculate(state);

    els.summaryHours.textContent = `${state.hours} Hour${state.hours === 1 ? '' : 's'}`;
    els.summaryGuests.textContent = `${state.guests} Guests`;
    els.summaryAddress.textContent = state.address || '—';

    let dateText = formatDate(state.eventDate);
    if (state.multipleDays && state.endDate) {
      dateText += ` – ${formatDate(state.endDate)}`;
    }
    els.summaryDate.textContent = dateText;

    els.summaryTime.textContent = formatTime(state.startTime, state.meridiem);
    els.summaryBaristas.textContent = result.baristas;
    els.summaryTravelFee.textContent = result.travelFee > 0 ? formatCurrency(result.travelFee) : 'None';
    els.summarySubtotal.textContent = formatCurrency(result.subtotal);
    els.summaryTaxes.textContent = formatCurrency(result.taxes);
    els.summaryTotal.textContent = formatCurrency(result.total);

    return result;
  }

  return {
    CONFIG,
    calculateBaristas,
    calculateTravelFee,
    calculate,
    formatCurrency,
    formatDate,
    render
  };
})();
