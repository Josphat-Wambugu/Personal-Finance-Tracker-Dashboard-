const CHART_COLORS = {
  income: '#4ade80',
  expense: '#f87171',
  accent: '#c8b89a',
  line1: '#c8b89a',
  line2: '#5a5650',
  cats: ['#c8b89a','#4ade80','#f87171','#fbbf24','#60a5fa','#a78bfa','#34d399','#fb923c','#f472b6','#94a3b8']
};

const CHART_DEFAULTS = {
  color: '#8a8680',
  borderColor: 'rgba(255,255,255,0.07)',
  font: { family: "'DM Mono', monospace", size: 11 }
};

Chart.defaults.color = CHART_DEFAULTS.color;
Chart.defaults.font.family = CHART_DEFAULTS.font.family;
Chart.defaults.font.size = CHART_DEFAULTS.font.size;

let pieChart = null, barChart = null, lineChart = null;

function destroyCharts() {
  [pieChart, barChart, lineChart].forEach(c => { if (c) c.destroy(); });
}

function buildPieChart(labels, data) {
  if (pieChart) pieChart.destroy();
  const ctx = document.getElementById('pie-chart');
  if (!ctx) return;
  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: CHART_COLORS.cats.slice(0, data.length),
        borderColor: '#141619',
        borderWidth: 3,
        hoverBorderColor: '#1c1f24'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            padding: 14,
            font: { size: 11 }
          }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: $${ctx.raw.toFixed(2)}`
          }
        }
      }
    }
  });
}

function buildBarChart(incomeTotal, expenseTotal) {
  if (barChart) barChart.destroy();
  const ctx = document.getElementById('bar-chart');
  if (!ctx) return;
  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['This Month'],
      datasets: [
        {
          label: 'Income',
          data: [incomeTotal],
          backgroundColor: 'rgba(74,222,128,0.25)',
          borderColor: CHART_COLORS.income,
          borderWidth: 1.5,
          borderRadius: 6,
        },
        {
          label: 'Expenses',
          data: [expenseTotal],
          backgroundColor: 'rgba(248,113,113,0.25)',
          borderColor: CHART_COLORS.expense,
          borderWidth: 1.5,
          borderRadius: 6,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { boxWidth: 10, boxHeight: 10, padding: 14 }
        },
        tooltip: {
          callbacks: { label: ctx => ` ${ctx.dataset.label}: $${ctx.raw.toFixed(2)}` }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 } }
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: {
            font: { size: 11 },
            callback: v => '$' + v.toLocaleString()
          },
          beginAtZero: true
        }
      }
    }
  });
}

function buildLineChart(currentMonthData, lastMonthData) {
  if (lineChart) lineChart.destroy();
  const ctx = document.getElementById('line-chart');
  if (!ctx) return;

  const maxDay = 31;
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);

  function toCumulative(dayMap) {
    let cum = 0;
    return days.map(d => {
      cum += (dayMap[d] || 0);
      return cum;
    });
  }

  lineChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: days.map(d => `Day ${d}`),
      datasets: [
        {
          label: 'This Month',
          data: toCumulative(currentMonthData),
          borderColor: CHART_COLORS.line1,
          backgroundColor: 'rgba(200,184,154,0.06)',
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
          fill: true
        },
        {
          label: 'Last Month',
          data: toCumulative(lastMonthData),
          borderColor: CHART_COLORS.line2,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.4,
          borderDash: [4, 3]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { boxWidth: 10, boxHeight: 10, padding: 16 } },
        tooltip: {
          callbacks: { label: ctx => ` ${ctx.dataset.label}: $${ctx.raw.toFixed(2)}` }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: 8,
            font: { size: 11 }
          }
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: {
            font: { size: 11 },
            callback: v => '$' + v.toLocaleString()
          },
          beginAtZero: true
        }
      }
    }
  });
}