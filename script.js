// Mobile Navigation Toggle
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Product Category Filtering
const filterButtons = document.querySelectorAll('.filter-btn');
const productCards = document.querySelectorAll('.product-card');

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const selected = button.dataset.filter;

    filterButtons.forEach((btn) => {
      btn.classList.remove('active');
      btn.setAttribute('aria-selected', 'false');
    });
    button.classList.add('active');
    button.setAttribute('aria-selected', 'true');

    productCards.forEach((card) => {
      const category = card.dataset.category;
      const shouldShow = selected === 'all' || category === selected;
      card.classList.toggle('hidden', !shouldShow);
    });
  });
});

// Copy Product Link with Toast
const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

document.querySelectorAll('.copy-link-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const url = btn.dataset.url;
    const name = btn.dataset.name;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied ${name} link!`);
    } catch {
      showToast(`${name}: ${url}`);
    }
  });
});

// Interactive ABV Calculator
const ogInput = document.getElementById('og-input');
const fgInput = document.getElementById('fg-input');
const abvOutput = document.getElementById('abv-output');
const attenuationOutput = document.getElementById('attenuation-output');
const strengthOutput = document.getElementById('strength-output');

function calculateABV() {
  if (!ogInput || !fgInput || !abvOutput || !attenuationOutput || !strengthOutput) return;

  const og = parseFloat(ogInput.value);
  const fg = parseFloat(fgInput.value);

  if (Number.isNaN(og) || Number.isNaN(fg) || og <= fg) {
    abvOutput.textContent = '0.00%';
    attenuationOutput.textContent = '0%';
    strengthOutput.textContent = 'Check OG > FG';
    return;
  }

  // Standard homebrewing ABV formula
  const abv = (og - fg) * 131.25;
  const ogPoints = (og - 1) * 1000;
  const fgPoints = (fg - 1) * 1000;
  const attenuation = ogPoints > 0 ? Math.min(100, Math.max(0, ((ogPoints - fgPoints) / ogPoints) * 100)) : 0;

  abvOutput.textContent = `${abv.toFixed(2)}%`;
  attenuationOutput.textContent = `${Math.round(attenuation)}%`;

  if (abv < 4.5) {
    strengthOutput.textContent = 'Session Brew';
  } else if (abv < 8) {
    strengthOutput.textContent = 'Craft Beer';
  } else if (abv < 14) {
    strengthOutput.textContent = 'Wine / Mead';
  } else {
    strengthOutput.textContent = 'Strong Mead';
  }
}

if (ogInput && fgInput) {
  ogInput.addEventListener('input', calculateABV);
  fgInput.addEventListener('input', calculateABV);
  calculateABV();
}

document.querySelectorAll('.preset-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    if (!ogInput || !fgInput) return;
    ogInput.value = chip.dataset.og;
    fgInput.value = chip.dataset.fg;
    calculateABV();
  });
});

// Scroll Reveal Animation
const revealElements = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealElements.forEach((el) => observer.observe(el));
} else {
  revealElements.forEach((el) => el.classList.add('revealed'));
}

// Dynamic Year
const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}
