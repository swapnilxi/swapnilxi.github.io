const tabs = Array.from(document.querySelectorAll('[role="tab"]'));

function openWorkflow(id, { focus = false, updateUrl = false } = {}) {
  const panelId = id === 'discount' ? 'formulas' : id;
  const selected = tabs.find(tab => tab.getAttribute('aria-controls') === panelId) ?? tabs[0];
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
  if (id === 'discount' && calculator.value !== 'discount') {
    calculator.value = 'discount';
    selectFormula();
  }
  if (updateUrl) history.replaceState(null, '', `#${id}`);
  if (focus) selected.focus();
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => openWorkflow(tab.getAttribute('aria-controls'), { updateUrl: true }));
  tab.addEventListener('keydown', event => {
    const positions = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    openWorkflow(tabs[positions[event.key]].getAttribute('aria-controls'), { focus: true, updateUrl: true });
  });
}

for (const link of document.querySelectorAll('[data-workflow]')) {
  link.hidden = false;
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openWorkflow(link.dataset.workflow, { focus: true, updateUrl: true });
  });
}
const sampleReports = [
  {
    title: 'Cash runway',
    matches: /\b(cash|runway|burn|liquidity)\b/i,
    metrics: '8.4 months of runway and ₹1.45M in monthly cash burn.',
    insight: 'At the current burn rate, the sample company has 8.4 months before its cash balance runs out.',
    action: 'Use Financial Strategist to see how a change in monthly operating costs affects runway.',
  },
  {
    title: 'Margins and repeat orders',
    matches: /\b(margins?|unit economics|profit|repeat)\b/i,
    metrics: '31.2% gross margin and a 46% repeat rate.',
    insight: 'The gross margin measures how much revenue remains after the cost of sales. The repeat rate tracks returning customers.',
    action: 'Compare contribution per order at different prices and variable costs in the Formula Lab.',
  },
  {
    title: 'Discount sensitivity',
    matches: /\b(discounts?|discounting|promotions?)\b/i,
    metrics: 'At a price of ₹400 and variable cost of ₹280, a 5% discount reduces contribution per order from ₹120 to ₹100.',
    insight: 'At the lower contribution per order, the business needs 20% more orders to earn the same total contribution.',
    action: 'Use Formula Lab to compare contribution per order at different discount rates.',
  },
  {
    title: 'Fulfillment cost',
    matches: /\b(fulfillment|delivery|deliveries|congestion|operations)\b/i,
    metrics: 'The scenario starts with ₹280 in variable cost per order.',
    insight: 'Added packing or delivery costs reduce contribution per order by the same amount when prices stay fixed.',
    action: 'Raise the variable cost per order in Financial Strategist to see what it does to the break-even order count.',
  },
];

const question = document.getElementById('question');
const reportPanel = document.getElementById('sample-report');
const askFeedback = document.getElementById('ask-feedback');
let currentReport;

for (const prompt of document.querySelectorAll('[data-question]')) {
  prompt.addEventListener('click', () => {
    question.value = prompt.dataset.question;
    question.focus();
  });
}

document.getElementById('ask-form').addEventListener('submit', event => {
  event.preventDefault();
  const query = question.value.trim();
  const reports = sampleReports.filter(report => report.matches.test(query));
  reportPanel.hidden = reports.length === 0;
  askFeedback.textContent = reports.length
    ? 'Sample answer ready.'
    : 'Ask about cash runway, margins, discounts or fulfillment to see a sample answer.';
  if (reports.length === 0) return;

  const title = reports.map(report => report.title).join(' and ');
  const metrics = reports.map(report => report.metrics).join(' ');
  const insight = reports.map(report => report.insight).join(' ');
  const action = reports.map(report => report.action).join(' ');
  document.getElementById('report-title').textContent = title;
  document.getElementById('report-metrics').textContent = metrics;
  document.getElementById('report-insight').textContent = insight;
  document.getElementById('report-action').textContent = action;
  currentReport = `# CFOBuddy sample report\n\n${query}\n\n## ${title}\n\n${metrics}\n\n## Insight\n\n${insight}\n\n## Next step in the sample\n\n${action}\n`;
});

document.getElementById('download-report').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([currentReport], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cfobuddy-sample-report.md';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fieldSpecs = {
  price: { label: 'Price per order (₹)', value: 400 },
  unitCost: { label: 'Variable cost per order (₹)', value: 280 },
  cash: { label: 'Cash balance (₹)', value: 5000000 },
  revenue: { label: 'Monthly revenue (₹)', value: 3000000 },
  fixedCost: { label: 'Monthly fixed cost (₹)', value: 1500000 },
  monthlyCost: { label: 'Monthly variable cost (₹)', value: 1000000 },
  margin: { label: 'Contribution per order (₹)', value: 120, min: -1e12 },
  discount: { label: 'Discount (%)', value: 5, max: 100 },
  orders: { label: 'Monthly orders', value: 120000, step: 1 },
  growth: { label: 'Order growth (%)', value: 15, min: -100 },
};

const formulas = {
  unit: {
    title: 'Unit economics',
    expression: 'Contribution per order = price − variable cost',
    fields: ['price', 'unitCost'],
    calculate({ price, unitCost }) {
      const margin = price - unitCost;
      return [
        ['Contribution per order', inr.format(margin)],
        ['Contribution margin', price > 0 ? `${number.format(margin / price * 100)}%` : 'No sale price'],
      ];
    },
  },
  runway: {
    title: 'Cash burn and runway',
    expression: 'Runway = cash balance ÷ positive monthly cash burn',
    fields: ['cash', 'revenue', 'fixedCost', 'monthlyCost'],
    calculate({ cash, revenue, fixedCost, monthlyCost }) {
      const burn = fixedCost + monthlyCost - revenue;
      return [
        ['Monthly cash burn', inr.format(burn)],
        ['Cash runway', burn > 0 ? `${number.format(cash / burn)} months` : 'No net cash burn'],
      ];
    },
  },
  breakEven: {
    title: 'Break-even orders',
    expression: 'Break-even volume = fixed cost ÷ positive contribution per order',
    fields: ['fixedCost', 'margin'],
    calculate({ fixedCost, margin }) {
      return [['Orders to break even', margin > 0 ? number.format(Math.ceil(fixedCost / margin)) : 'No positive contribution']];
    },
  },
  discount: {
    title: 'Discount impact',
    expression: 'Discounted price = price × (1 − discount percentage ÷ 100)',
    fields: ['price', 'discount', 'unitCost'],
    calculate({ price, discount, unitCost }) {
      const discountedPrice = price * (1 - discount / 100);
      return [
        ['Discounted price', inr.format(discountedPrice)],
        ['Contribution per order', inr.format(discountedPrice - unitCost)],
      ];
    },
  },
};

function renderFields(container, names) {
  container.replaceChildren(...names.map(name => {
    const spec = fieldSpecs[name];
    const label = document.createElement('label');
    label.className = 'field';
    label.textContent = spec.label;
    const input = document.createElement('input');
    input.type = 'number';
    input.name = name;
    input.value = spec.value;
    input.min = spec.min ?? 0;
    input.max = spec.max ?? 1e12;
    input.step = spec.step ?? 0.01;
    input.required = true;
    label.append(input);
    return label;
  }));
}

function resultCard(title, values) {
  const card = document.createElement('div');
  card.className = 'detail-card';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const list = document.createElement('dl');
  list.className = 'result-values';
  for (const [label, value] of values) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    list.append(row);
  }
  card.append(heading, list);
  return card;
}

function readInputs(form) {
  return Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, Number(value)]));
}

const modelForm = document.getElementById('model-form');
const modelResults = document.getElementById('model-results');
const modelStatus = document.getElementById('model-status');
renderFields(document.getElementById('model-fields'), Object.keys(fieldSpecs).filter(name => name !== 'margin'));

function renderModel() {
  const input = readInputs(modelForm);
  const margin = input.price - input.unitCost;
  const projectedOrders = Math.round(input.orders * (1 + input.growth / 100));
  const scenario = [
    ['Projected monthly orders', number.format(projectedOrders)],
    ['Projected revenue', inr.format(projectedOrders * input.price)],
    ['Projected contribution', inr.format(projectedOrders * margin)],
  ];
  modelResults.replaceChildren(
    resultCard(formulas.unit.title, formulas.unit.calculate(input)),
    resultCard(formulas.runway.title, formulas.runway.calculate(input)),
    resultCard(formulas.breakEven.title, formulas.breakEven.calculate({ ...input, margin })),
    resultCard(formulas.discount.title, formulas.discount.calculate(input)),
    resultCard('Order growth at list price', scenario),
  );
}

renderModel();
modelForm.addEventListener('input', () => { modelStatus.textContent = 'Run the model to update these results.'; });
modelForm.addEventListener('submit', event => {
  event.preventDefault();
  renderModel();
  modelStatus.textContent = 'Model results updated.';
});

const calculator = document.getElementById('calculator');
const formulaForm = document.getElementById('formula-form');
const formulaFields = document.getElementById('formula-fields');
const formulaResults = document.getElementById('formula-results');
const formulaStatus = document.getElementById('formula-status');

function selectFormula() {
  const formula = formulas[calculator.value];
  document.getElementById('formula-expression').textContent = formula.expression;
  renderFields(formulaFields, formula.fields);
  formulaResults.replaceChildren();
  formulaStatus.textContent = '';
}

selectFormula();
calculator.addEventListener('change', () => {
  selectFormula();
  if (location.hash === '#discount') history.replaceState(null, '', '#formulas');
});
formulaFields.addEventListener('input', () => {
  if (formulaResults.childElementCount) formulaStatus.textContent = 'Calculate again to update these results.';
});
formulaForm.addEventListener('submit', event => {
  event.preventDefault();
  const formula = formulas[calculator.value];
  formulaResults.replaceChildren(resultCard(formula.title, formula.calculate(readInputs(formulaForm))));
  formulaStatus.textContent = 'Calculation complete.';
});

document.querySelector('.tablist').hidden = false;
openWorkflow(location.hash.slice(1));
window.addEventListener('hashchange', () => openWorkflow(location.hash.slice(1)));
