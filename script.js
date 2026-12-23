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

// Visit & Product Click Tracking
const BASE_VISITS = 1003;
const VISIT_STORAGE_KEY = 'brewwithjo_local_visits';
const CLICKS_STORAGE_KEY = 'brewwithjo_product_clicks';
const PRODUCT_IDS = [
  'fermentation-kit',
  'airlock',
  'carboy-fermentation',
  'lalvin-ec-1118'
];
const visitCountEl = document.getElementById('visit-count');
const totalClicksEl = document.getElementById('product-clicks-total');

function getStoredClicks() {
  try {
    return JSON.parse(localStorage.getItem(CLICKS_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveStoredClicks(clicks) {
  try {
    localStorage.setItem(CLICKS_STORAGE_KEY, JSON.stringify(clicks));
  } catch {
    // Ignore storage quota errors
  }
}

function renderClickCounts(clicks) {
  let total = 0;
  document.querySelectorAll('[data-click-count]').forEach((badge) => {
    const id = badge.dataset.clickCount;
    const count = clicks[id] || 0;
    total += count;
    badge.textContent = `${count} ${count === 1 ? 'open' : 'opens'}`;
  });
  if (totalClicksEl) {
    totalClicksEl.textContent = total.toLocaleString();
  }
}

async function syncProductClickCounts() {
  const clicks = getStoredClicks();
  renderClickCounts(clicks);

  try {
    const results = await Promise.all(
      PRODUCT_IDS.map(async (id) => {
        const res = await fetch(`https://api.counterapi.dev/v1/brewwithjo/click-${id}`);
        if (!res.ok) return [id, clicks[id] || 0];
        const data = await res.json();
        return [id, typeof data.count === 'number' ? data.count : (clicks[id] || 0)];
      })
    );

    const synced = {};
    results.forEach(([id, count]) => {
      synced[id] = Math.max(count, clicks[id] || 0);
    });
    saveStoredClicks(synced);
    renderClickCounts(synced);
  } catch {
    // Keep local counts when offline
  }
}

function recordProductInteraction(productId, productName) {
  const clicks = getStoredClicks();
  clicks[productId] = (clicks[productId] || 0) + 1;
  saveStoredClicks(clicks);
  renderClickCounts(clicks);

  // Send custom event to Vercel Web Analytics when deployed
  if (typeof window.va === 'function') {
    window.va('event', {
      name: 'product_click',
      data: { productId, productName }
    });
  }

  // Increment per-product live counter and sync returned count
  fetch(`https://api.counterapi.dev/v1/brewwithjo/click-${productId}/up`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && typeof data.count === 'number') {
        const latest = getStoredClicks();
        latest[productId] = Math.max(data.count, latest[productId] || 0);
        saveStoredClicks(latest);
        renderClickCounts(latest);
      }
    })
    .catch(() => {});
}

async function trackSiteVisit() {
  // Always track local fallback visit count starting from BASE_VISITS (1,003)
  let localExtra = 0;
  try {
    const prev = parseInt(localStorage.getItem(VISIT_STORAGE_KEY) || '0', 10);
    localExtra = prev;
    localStorage.setItem(VISIT_STORAGE_KEY, String(prev + 1));
  } catch {
    // Ignore storage errors
  }

  if (visitCountEl) {
    visitCountEl.textContent = (BASE_VISITS + localExtra).toLocaleString();
  }

  // Fetch global visit counter across all visitors and add to BASE_VISITS
  try {
    const res = await fetch('https://api.counterapi.dev/v1/brewwithjo/visits-v2/up');
    if (res.ok) {
      const data = await res.json();
      if (typeof data.count === 'number' && visitCountEl) {
        const displayVisits = BASE_VISITS + Math.max(0, data.count - 1);
        visitCountEl.textContent = displayVisits.toLocaleString();
      }
    }
  } catch {
    // Keep local visit count on offline/blocked network
  }
}

syncProductClickCounts();
trackSiteVisit();

document.querySelectorAll('.track-product-link').forEach((link) => {
  link.addEventListener('click', () => {
    const productId = link.dataset.productId || 'unknown';
    const productName = link.dataset.productName || 'Product';
    recordProductInteraction(productId, productName);
  });
});

// Expanded Iframe Modal Viewer
const iframeModal = document.getElementById('iframe-modal');
const modalIframe = document.getElementById('modal-iframe');
const modalTitle = document.getElementById('modal-title');
const modalUrl = document.getElementById('modal-url');
const modalExternalLink = document.getElementById('modal-external-link');

function openIframeModal(url, title, productId) {
  if (!iframeModal || !modalIframe) return;
  modalIframe.src = url;
  if (modalTitle) modalTitle.textContent = title || 'Product Preview';
  if (modalUrl) modalUrl.textContent = url;
  if (modalExternalLink) modalExternalLink.href = url;
  iframeModal.classList.add('open');
  iframeModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  if (productId) {
    recordProductInteraction(productId, title || productId);
  }
}

function closeIframeModal() {
  if (!iframeModal || !modalIframe) return;
  iframeModal.classList.remove('open');
  iframeModal.setAttribute('aria-hidden', 'true');
  modalIframe.src = 'about:blank';
  document.body.style.overflow = '';
}

document.querySelectorAll('.expand-iframe-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    openIframeModal(btn.dataset.url, btn.dataset.title, btn.dataset.productId);
  });
});

document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', closeIframeModal);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && iframeModal && iframeModal.classList.contains('open')) {
    closeIframeModal();
  }
});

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
