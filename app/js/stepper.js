/* ==========================================================================
   stepper.js
   Screen navigation, animated transitions and progress indicator.
   ========================================================================== */

window.CoffeeForm = window.CoffeeForm || {};

window.CoffeeForm.Stepper = (function () {

  const STEP_ORDER = ['landing', 'step1', 'step2', 'step3', 'step4', 'success'];
  const STEP_COUNT = 4; // step1..step4 are the numbered/progress-tracked steps

  let screens = {};
  let progressContainer, progressFill, progressLabel, dots;
  let current = 'landing';
  const SLIDE_MS = 250;

  function init() {
    STEP_ORDER.forEach(name => {
      screens[name] = document.getElementById('screen-' + name);
    });
    progressContainer = document.getElementById('progressContainer');
    progressFill = document.getElementById('progressFill');
    progressLabel = document.getElementById('progressLabel');
    dots = Array.from(document.querySelectorAll('.dot'));
    show('landing', { animate: false });
  }

  function stepIndex(name) {
    const match = /^step(\d)$/.exec(name);
    return match ? Number(match[1]) : null;
  }

  function updateProgress(name) {
    const idx = stepIndex(name);
    if (!idx) {
      progressContainer.hidden = true;
      return;
    }
    progressContainer.hidden = false;
    const pct = ((idx - 1) / (STEP_COUNT - 1)) * 100;
    progressFill.style.width = pct + '%';
    progressLabel.textContent = `Step ${idx} of ${STEP_COUNT}`;

    dots.forEach(dot => {
      const dotNum = Number(dot.dataset.dot);
      dot.classList.toggle('completed', dotNum < idx);
      dot.classList.toggle('active', dotNum === idx);
    });
  }

  function show(name, opts = {}) {
    const animate = opts.animate !== false;
    const previous = screens[current];
    const next = screens[name];
    if (!next || next === previous) return;

    updateProgress(name);

    if (!animate || !previous) {
      if (previous) previous.classList.remove('active');
      next.classList.add('active');
      current = name;
      focusHeading(next);
      return;
    }

    previous.classList.add('slide-out');
    window.setTimeout(() => {
      previous.classList.remove('active', 'slide-out');
      next.classList.add('active');
      current = name;
      focusHeading(next);
    }, SLIDE_MS);
  }

  function focusHeading(screenEl) {
    const heading = screenEl.querySelector('.step-heading, h1, h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  function current_() {
    return current;
  }

  return {
    init,
    show,
    current: current_
  };
})();
