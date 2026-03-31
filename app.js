// 1. STATE: The Source of Truth
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// 2. SELECTORS: Grabbing HTML elements
const transactionForm = document.getElementById('transaction-form');
const transactionList = document.getElementById('transaction-list');
const totalBalance = document.getElementById('total-balance');
const totalIncome = document.getElementById('total-income');
const totalExpenses = document.getElementById('total-expenses');

function updateSummary() {
    const amounts = transactions.map(t => t.amount);

    const total = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);
    const income = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => (acc += item), 0).toFixed(2);
    const expense = (amounts
        .filter(item => item < 0)
        .reduce((acc, item) => (acc += item), 0) * -1).toFixed(2);

    totalBalance.innerText = `$${total}`;
    totalIncome.innerText = `$${income}`;
    totalExpenses.innerText = `$${expense}`;
}
function renderTransactions() {
    transactionList.innerHTML = ''; // Clear current list

    transactions.forEach(transaction => {
        const sign = transaction.amount < 0 ? '-' : '+';
        const rowClass = transaction.amount < 0 ? 'expense-row' : 'income-row';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${transaction.date}</td>
            <td>${transaction.description}</td>
            <td>${transaction.category}</td>
            <td class="${rowClass}">${sign}$${Math.abs(transaction.amount)}</td>
            <td><button onclick="deleteTransaction(${transaction.id})">x</button></td>
        `;
        transactionList.appendChild(row);
    });

    updateSummary();
    updateChart(); // We'll build this next
    localStorage.setItem('transactions', JSON.stringify(transactions));
}
transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const newTransaction = {
        id: Math.floor(Math.random() * 1000000),
        description: document.getElementById('desc').value,
        amount: parseFloat(document.getElementById('amount').value),
        category: document.getElementById('category').value,
        date: new Date().toLocaleDateString()
    };

    transactions.push(newTransaction);
    renderTransactions();
    transactionForm.reset();
});

function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    renderTransactions();
}
let myChart; // Global variable to hold the chart instance

function updateChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    // Group data by category
    const categories = [...new Set(transactions.map(t => t.category))];
    const categoryTotals = categories.map(cat => {
        return transactions
            .filter(t => t.category === cat && t.amount < 0)
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    });

    // If chart exists, destroy it before creating a new one (prevents glitches)
    if (myChart) myChart.destroy();

    myChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: categoryTotals,
                backgroundColor: ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#e67e22']
            }]
        },
        options: { responsive: true }
    });
}

// INITIAL CALL
renderTransactions();

// NAVIGATION SHOW/HIDE
const overviewSection = document.getElementById('overview');
const historySection = document.getElementById('history');
const navOverview = document.getElementById('nav-overview');
const navHistory = document.getElementById('nav-history');

function setActiveLink(activeLink) {
    navOverview.classList.remove('active');
    navHistory.classList.remove('active');
    activeLink.classList.add('active');
}

function showOverview() {
    overviewSection.classList.remove('hidden');
    historySection.classList.add('hidden');
    setActiveLink(navOverview);
}

function showHistory() {
    overviewSection.classList.add('hidden');
    historySection.classList.remove('hidden');
    setActiveLink(navHistory);
}

navOverview.addEventListener('click', (e) => {
    e.preventDefault();
    showOverview();
});

navHistory.addEventListener('click', (e) => {
    e.preventDefault();
    showHistory();
});

// Default initial state
showOverview();