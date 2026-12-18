(function () {
  'use strict';

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('show');
    });
  }, { threshold: 0.05 });

  // Examples from the prototype’s signals endpoint.
  const signalContent = {
    cash: {
      title: 'Cash runway · Sample',
      headline: '14 months of runway',
      body: 'Runway estimates how long cash lasts at the current burn rate. The sample signal shows 14 months.',
      qa: '“How would a rise in monthly burn affect cash runway?”'
    },
    acquisition: {
      title: 'Acquisition cost · Sample',
      headline: 'Monitor customer acquisition cost',
      body: 'Acquisition cost measures the spend needed to win a customer. The simulator shows how changes affect payback and the lifetime-value-to-acquisition-cost ratio.',
      qa: '“How does higher acquisition cost change our payback period?”'
    },
    unit: {
      title: 'Margin · Sample',
      headline: 'Margin is marked healthy',
      body: 'The Command Center shows operating margin by segment. The simulator uses gross margin as an input to estimate customer profitability.',
      qa: '“How does lower gross margin change customer lifetime value?”'
    }
  };

  function initFade() {
    document.querySelectorAll('.fade').forEach(el => {
      if (el.dataset.fadeBound) return;
      el.dataset.fadeBound = '1';
      observer.observe(el);
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      if (r.top < vh && r.bottom > 0) {
        el.classList.add('show');
      }
    });
  }

  function initSignals() {
    const tabs = document.querySelectorAll('.signal-tab');
    const panelTitle = document.getElementById('signal-title');
    const panelHeadline = document.getElementById('signal-headline');
    const panelBody = document.getElementById('signal-body');
    const panelQA = document.getElementById('signal-qa');

    if (!tabs.length || !panelTitle || !panelHeadline || !panelBody || !panelQA) return;

    tabs.forEach(tab => {
      if (tab.dataset.signalBound) return;
      tab.dataset.signalBound = '1';
      tab.addEventListener('click', () => {
        const key = tab.dataset.signal;
        if (!signalContent[key]) return;
        tabs.forEach(t => t.setAttribute('aria-selected', 'false'));
        tab.setAttribute('aria-selected', 'true');

        const { title, headline, body, qa } = signalContent[key];
        panelTitle.textContent = title;
        panelHeadline.textContent = headline;
        panelBody.textContent = body;
        panelQA.textContent = qa;
      });
    });
  }

  function initCFOBuddy() {
    initFade();
    initSignals();
  }

  async function mountPageSections() {
    const slots = [...document.querySelectorAll('[data-page-section]')];
    if (!slots.length) return;

    await Promise.all(slots.map(async slot => {
      const url = slot.dataset.pageSection;
      if (!url) return;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const section = doc.querySelector('main section');
        if (!section) return;

        // Preserve single-H1 hierarchy on the all-in-one page by promoting section H1 -> H2.
        const h1 = section.querySelector('h1');
        if (h1) {
          const h2 = document.createElement('h2');
          for (const attr of h1.attributes) h2.setAttribute(attr.name, attr.value);
          h2.innerHTML = h1.innerHTML;
          h1.replaceWith(h2);
        }

        slot.replaceWith(document.importNode(section, true));
      } catch (err) {
        // Fallback if opened over file:// without a server
        slot.removeAttribute('aria-busy');
      }
    }));

    initCFOBuddy();

    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target) target.scrollIntoView();
    }
  }

  window.initCFOBuddy = initCFOBuddy;
  initCFOBuddy();
  mountPageSections();
})();
