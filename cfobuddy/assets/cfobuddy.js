(function () {
  'use strict';

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('show');
    });
  }, { threshold: 0.05 });

  document.querySelectorAll('.fade').forEach(el => {
    observer.observe(el);
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (r.top < vh && r.bottom > 0) {
      el.classList.add('show');
    }
  });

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

  const tabs = document.querySelectorAll('.signal-tab');
  const panelTitle = document.getElementById('signal-title');
  const panelHeadline = document.getElementById('signal-headline');
  const panelBody = document.getElementById('signal-body');
  const panelQA = document.getElementById('signal-qa');

  if (tabs.length && panelTitle && panelHeadline && panelBody && panelQA) {
    tabs.forEach(tab => {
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
})();
