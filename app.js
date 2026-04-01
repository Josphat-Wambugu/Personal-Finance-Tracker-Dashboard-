// ──────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────
const CATEGORIES = ['Housing','Food','Transport','Health','Entertainment','Shopping','Utilities','Salary','Freelance','Other'];
const EXPENSE_CATS = ['Housing','Food','Transport','Health','Entertainment','Shopping','Utilities','Other'];

let state = {
  transactions: [],
  budgetSettings: {
    incomeGoal: '',
    limits: {}
  }
};

let currentTxType = 'expense';

// ──────────────────────────────────────────────
// STORAGE
// ──────────────────────────────────────────────
function saveToLocalStorage() {
  localStorage.setItem('ledger_state', JSON.stringify(state));
}

function loadFromLocalStorage() {
  const raw = localStorage.getItem('ledger_state');
  if (raw) {
    try { state = JSON.parse(raw); } catch(e) { console.warn('Could not parse stored state'); }
  }
}

// ──────────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────────
function showPage(pageId) {
  document.querySelectorAll('.page-content').forEach(pg => {
    pg.style.display = 'none';
  });
  document.getElementById(pageId).style.display = 'block';

  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  const navMap = {
    'page-overview': 'nav-overview',
    'page-dashboard': 'nav-dashboard',
    'page-transactions': 'nav-transactions'
  };
  const navBtn = document.getElementById(navMap[pageId]);
  if (navBtn) navBtn.classList.add('active');

  if (pageId === 'page-overview') renderOverview();
  if (pageId === 'page-dashboard') renderDashboard();
  if (pageId === 'page-transactions') renderTransactions();
}

// ──────────────────────────────────────────────
// CALCULATIONS
// ──────────────────────────────────────────────
function calcTotals() {
  const income = state.transactions
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expenses = state.transactions
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  return { income, expenses, net: income - expenses };
}

function calcByCategory() {
  const result = {};
  state.transactions
    .filter(t => t.type === 'expense')
    .forEach(t => {
      result[t.category] = (result[t.category] || 0) + t.amount;
    });
  return result;
}

function getMonthTransactions(monthOffset = 0) {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const y = target.getFullYear(), m = target.getMonth();
  return state.transactions.filter(t => {
    const d = new Date(t.date);
    return d.getFullYear() === y && d.getMonth() === m;
  });
}

function buildDayMap(transactions) {
  const map = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const d = new Date(t.date).getDate();
    map[d] = (map[d] || 0) + t.amount;
  });
  return map;
}

// ──────────────────────────────────────────────
// OVERVIEW PAGE
// ──────────────────────────────────────────────
function renderOverview() {
  const { income, expenses, net } = calcTotals();
  const goal = parseFloat(state.budgetSettings.incomeGoal) || 0;
  const incomeCount = state.transactions.filter(t => t.type === 'income').length;
  const expenseCount = state.transactions.filter(t => t.type === 'expense').length;

  el('ov-net-balance').textContent = fmt(net);
  el('ov-net-balance').className = 'stat-value ' + (net >= 0 ? 'green' : 'red');
  el('ov-net-sub').textContent = net >= 0 ? 'You\'re in the green' : 'Spending exceeds income';

  el('ov-total-income').textContent = fmt(income);
  el('ov-income-count').textContent = `${incomeCount} entr${incomeCount === 1 ? 'y' : 'ies'}`;

  el('ov-total-expenses').textContent = fmt(expenses);
  el('ov-expense-count').textContent = `${expenseCount} entr${expenseCount === 1 ? 'y' : 'ies'}`;

  if (goal > 0) {
    const remaining = goal - expenses;
    el('ov-budget-remaining').textContent = fmt(remaining);
    el('ov-budget-remaining').className = 'stat-value ' + (remaining >= 0 ? '' : 'red');
    const pct = Math.min(100, Math.round((expenses / goal) * 100));
    el('ov-budget-pct').textContent = `${pct}% of budget used`;
  } else {
    el('ov-budget-remaining').textContent = '—';
    el('ov-budget-remaining').className = 'stat-value';
    el('ov-budget-pct').textContent = 'Set income goal to track';
  }

  // Income goal input
  const goalInput = el('income-goal');
  if (goalInput && document.activeElement !== goalInput) {
    goalInput.value = state.budgetSettings.incomeGoal || '';
  }

  // Progress bar
  if (goal > 0) {
    const pct = Math.min(100, (income / goal) * 100);
    el('income-progress-bar').style.width = pct + '%';
    el('income-progress-label').textContent = `${Math.round(pct)}% of income goal reached`;
  } else {
    el('income-progress-bar').style.width = '0%';
    el('income-progress-label').textContent = '0% — set a goal above';
  }

  renderBudgetLimits();
  renderCategoryBars();
}

function renderBudgetLimits() {
  const grid = el('budget-limits-grid');
  grid.innerHTML = EXPENSE_CATS.map(cat => {
    const val = state.budgetSettings.limits[cat] || '';
    return `
      <div class="budget-limit-item">
        <label>${cat}</label>
        <div class="input-prefix">
          <span>$</span>
          <input type="number" min="0" placeholder="—" value="${val}"
            oninput="updateLimit('${cat}', this.value)"
            style="padding:7px 10px 7px 22px; font-size:12px;">
        </div>
      </div>`;
  }).join('');
}

function renderCategoryBars() {
  const catSpend = calcByCategory();
  const container = el('category-bars');
  const activeCats = Object.keys(catSpend).filter(c => catSpend[c] > 0);

  if (activeCats.length === 0) {
    container.innerHTML = `<p style="color:var(--text3);font-size:12px;font-family:var(--mono)">No expenses recorded yet.</p>`;
    return;
  }

  container.innerHTML = activeCats.map(cat => {
    const spent = catSpend[cat];
    const limit = parseFloat(state.budgetSettings.limits[cat]) || 0;
    let pct = 100, color = 'var(--amber)';
    if (limit > 0) {
      pct = Math.min(110, (spent / limit) * 100);
      color = pct >= 100 ? 'var(--red)' : pct > 80 ? 'var(--amber)' : 'var(--green)';
    }
    const label = limit > 0
      ? `$${spent.toFixed(0)} / $${limit} limit`
      : `$${spent.toFixed(0)} spent`;
    return `
      <div class="cat-bar-row">
        <span class="cat-bar-name">${cat}</span>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
        <span class="cat-bar-amount">${label}</span>
      </div>`;
  }).join('');
}

function updateLimit(cat, val) {
  if (!state.budgetSettings.limits) state.budgetSettings.limits = {};
  state.budgetSettings.limits[cat] = val;
  saveToLocalStorage();
  renderCategoryBars();
}

function saveSettings() {
  state.budgetSettings.incomeGoal = el('income-goal').value;
  saveToLocalStorage();
  renderOverview();
}

// ──────────────────────────────────────────────
// DASHBOARD PAGE
// ──────────────────────────────────────────────
function renderDashboard() {
  const catSpend = calcByCategory();
  const labels = Object.keys(catSpend);
  const data = labels.map(k => catSpend[k]);

  buildPieChart(labels.length ? labels : ['No data'], labels.length ? data : [1]);

  const { income, expenses } = calcTotals();
  buildBarChart(income, expenses);

  const curDayMap = buildDayMap(getMonthTransactions(0));
  const prevDayMap = buildDayMap(getMonthTransactions(-1));
  buildLineChart(curDayMap, prevDayMap);
}

// ──────────────────────────────────────────────
// TRANSACTIONS PAGE
// ──────────────────────────────────────────────
function setType(type) {
  currentTxType = type;
  el('btn-expense').classList.toggle('active', type === 'expense');
  el('btn-income').classList.toggle('active', type === 'income');
}

function addTransaction() {
  const desc = el('tx-desc').value.trim();
  const amount = parseFloat(el('tx-amount').value);
  const category = el('tx-category').value;
  const date = el('tx-date').value;
  const msg = el('form-msg');

  if (!desc) { showMsg(msg, 'Description required', 'error'); return; }
  if (!amount || amount <= 0) { showMsg(msg, 'Enter a valid amount', 'error'); return; }
  if (!date) { showMsg(msg, 'Date is required', 'error'); return; }

  const tx = {
    id: Date.now() + Math.random(),
    desc, amount, category, date,
    type: currentTxType
  };

  state.transactions.unshift(tx);
  saveToLocalStorage();
  renderTransactions();
  showMsg(msg, 'Entry added ✓', 'success');

  el('tx-desc').value = '';
  el('tx-amount').value = '';
}

function deleteTransaction(id) {
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveToLocalStorage();
  renderTransactions();
}

function renderTransactions() {
  const query = (el('search-input')?.value || '').toLowerCase();
  const filtered = state.transactions.filter(t =>
    t.desc.toLowerCase().includes(query) ||
    t.category.toLowerCase().includes(query)
  );

  const tbody = el('tx-tbody');
  const empty = el('tx-empty');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.classList.add('visible');
    return;
  }

  empty.classList.remove('visible');
  tbody.innerHTML = filtered.map(t => {
    const sign = t.type === 'income' ? '+' : '−';
    const cls = t.type === 'income' ? 'income' : 'expense';
    const d = new Date(t.date + 'T00:00:00');
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `
      <tr>
        <td class="tx-desc-col">${escHtml(t.desc)}</td>
        <td><span class="tx-cat-pill">${t.category}</span></td>
        <td class="tx-date">${dateStr}</td>
        <td class="tx-amount ${cls}">${sign}$${t.amount.toFixed(2)}</td>
        <td><button class="tx-delete" onclick="deleteTransaction(${t.id})" title="Delete">✕</button></td>
      </tr>`;
  }).join('');
}

// ──────────────────────────────────────────────
// UTILITIES
// ──────────────────────────────────────────────
function el(id) { return document.getElementById(id); }

function fmt(n) {
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  return sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function showMsg(el, text, type) {
  el.textContent = text;
  el.className = 'form-msg ' + type;
  setTimeout(() => { el.textContent = ''; el.className = 'form-msg'; }, 2500);
}

// ──────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────
function init() {
  loadFromLocalStorage();

  // Set month badge
  const now = new Date();
  const monthBadge = el('current-month-badge');
  if (monthBadge) {
    monthBadge.textContent = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  // Set default date for tx form
  const txDate = el('tx-date');
  if (txDate) txDate.value = now.toISOString().split('T')[0];

  renderOverview();
}

document.addEventListener('DOMContentLoaded', init);