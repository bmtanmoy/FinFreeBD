/* ===== HELPERS ===== */
const money = (x) => "৳" + Math.round(x).toLocaleString("en-IN");
const num = (id) => {
  const v = parseFloat(document.getElementById(id).value);
  return isNaN(v) || v < 0 ? 0 : v;
};
const $ = (id) => document.getElementById(id);

const charts = {};
function drawChart(canvasId, config) {
  if (charts[canvasId]) charts[canvasId].destroy();
  config.options = config.options || {};
  config.options.animation = { duration: 1400, easing: "easeOutQuart" };
  charts[canvasId] = new Chart($(canvasId), config);
}

// raw দিলে সংখ্যাটা 0 থেকে গুনে গুনে উঠবে (count-up animation)
function statCard(label, value, type = "", raw = null, kind = "money") {
  const data = raw === null ? "" : ` data-raw="${raw}" data-kind="${kind}"`;
  return `<div class="stat ${type}"><small>${label}</small><strong${data}>${value}</strong></div>`;
}

function setCards(id, html) {
  const box = $(id);
  box.innerHTML = html;
  box.querySelectorAll("[data-raw]").forEach((el) => {
    const end = parseFloat(el.dataset.raw);
    const kind = el.dataset.kind;
    const finalText = el.textContent;
    const startTime = performance.now();
    const duration = 1200;
    function tick(now) {
      const p = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = end * eased;
      el.textContent = kind === "pct" ? v.toFixed(1) + "%" : money(v);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = finalText;
    }
    requestAnimationFrame(tick);
  });
}

function guideItem(text, type = "") {
  return `<li class="${type}">${text}</li>`;
}

function showResult(id) {
  const el = $(id);
  el.classList.remove("hidden");
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ===== TABS ===== */
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    document
      .querySelectorAll(".panel")
      .forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $("tab-" + btn.dataset.tab).classList.add("active");
  });
});

/* ===== 1. EXPENSE TRACKER ===== */
const CATEGORIES = [
  ["rent", "Rent / Housing"],
  ["food", "Food & Groceries"],
  ["transport", "Transport"],
  ["bills", "Bills"],
  ["education", "Education"],
  ["health", "Health"],
  ["loan", "Loan / EMI"],
  ["shopping", "Shopping & Fun"],
  ["other", "Other"],
];

$("trackerForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const income = num("t-income");
  const saved = num("t-saved");
  const values = {};
  CATEGORIES.forEach(([key]) => (values[key] = num("exp-" + key)));

  const totalExp = Object.values(values).reduce((a, b) => a + b, 0);
  const left = income - totalExp;
  const rate = income > 0 ? (left / income) * 100 : 0;

  // Summary cards
  setCards(
    "trackerCards",
    statCard("Income", money(income), "", income) +
      statCard("Total Expense", money(totalExp), "", totalExp) +
      statCard("Money Left", money(left), left >= 0 ? "good" : "bad", left) +
      statCard(
        "Savings Rate",
        rate.toFixed(1) + "%",
        rate >= 20 ? "good" : rate < 0 ? "bad" : "",
        rate,
        "pct",
      ),
  );

  // আগে result দেখাই, তারপর chart আঁকি (যাতে animation ঠিকমতো চলে)
  showResult("trackerResult");

  // Doughnut chart
  const labels = [];
  const data = [];
  CATEGORIES.forEach(([key, label]) => {
    if (values[key] > 0) {
      labels.push(label);
      data.push(values[key]);
    }
  });
  if (left > 0) {
    labels.push("Left Over (Savings)");
    data.push(left);
  }

  drawChart("expenseChart", {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: [
            "#0f9d58",
            "#4285f4",
            "#f4b400",
            "#db4437",
            "#ab47bc",
            "#00acc1",
            "#ff7043",
            "#9e9d24",
            "#8d6e63",
            "#26a69a",
          ],
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: "Where Your Money Went This Month" },
        legend: { position: "bottom" },
        tooltip: {
          callbacks: { label: (c) => " " + c.label + ": " + money(c.parsed) },
        },
      },
    },
  });

  // Guidelines
  const g = [];
  const needs =
    values.rent +
    values.food +
    values.transport +
    values.bills +
    values.education +
    values.health +
    values.loan;
  const wants = values.shopping + values.other;

  if (income <= 0) {
    g.push(
      guideItem(
        "Please enter your monthly income to get a proper guideline.",
        "warn",
      ),
    );
  } else {
    if (left < 0) {
      g.push(
        guideItem(
          `You spent <b>${money(-left)} more</b> than you earn. First priority: cut Shopping/Other and look for a way to earn more. Do not start investing until income covers expenses.`,
          "bad",
        ),
      );
    } else if (rate < 10) {
      g.push(
        guideItem(
          "Your savings rate is below 10%. Try to reach at least 20% by trimming Shopping and Other expenses.",
          "warn",
        ),
      );
    } else if (rate < 20) {
      g.push(
        guideItem(
          "Good start. Push your savings rate toward 20% or more to speed up financial freedom.",
        ),
      );
    } else {
      g.push(
        guideItem(
          `Great! You save <b>${rate.toFixed(1)}%</b> of your income. Keep this habit and invest it every month.`,
        ),
      );
    }

    // 50/30/20 check
    const needsPct = (needs / income) * 100;
    const wantsPct = (wants / income) * 100;
    g.push(
      guideItem(
        `50/30/20 check: Needs = <b>${needsPct.toFixed(0)}%</b> (target 50%), Wants = <b>${wantsPct.toFixed(0)}%</b> (target 30%), Savings = <b>${rate.toFixed(0)}%</b> (target 20%).`,
        needsPct > 60 || wantsPct > 35 ? "warn" : "",
      ),
    );

    if (values.rent / income > 0.35)
      g.push(
        guideItem(
          "Rent is more than 35% of your income. Consider a cheaper place or sharing if possible.",
          "warn",
        ),
      );
    if (values.food / income > 0.3)
      g.push(
        guideItem(
          "Food is more than 30% of your income. Cooking at home and bulk buying can cut this.",
          "warn",
        ),
      );
    if (values.loan / income > 0.3)
      g.push(
        guideItem(
          "Loan/EMI is more than 30% of income. Pay off high-interest debt first.",
          "bad",
        ),
      );
    if (values.shopping / income > 0.15)
      g.push(
        guideItem(
          "Shopping & Fun is above 15% of income. This is the easiest area to cut.",
          "warn",
        ),
      );
  }

  // Emergency fund
  if (totalExp > 0) {
    const target = totalExp * 6;
    const covered = saved / totalExp;
    if (saved < target) {
      g.push(
        guideItem(
          `Emergency fund: you have <b>${covered.toFixed(1)} months</b> of expenses saved. Target is 6 months (<b>${money(target)}</b>). Build this first in a bank savings account, DPS or FDR.`,
          "warn",
        ),
      );
    } else {
      g.push(
        guideItem(
          `Emergency fund is complete (${covered.toFixed(1)} months covered). You can invest your monthly savings for growth.`,
        ),
      );
    }

    // Where to put leftover
    if (left > 0) {
      let plan;
      if (saved < target) {
        plan = `Suggested split of your <b>${money(left)}</b>: 50% (${money(left * 0.5)}) emergency fund, 30% (${money(left * 0.3)}) DPS/Sanchayapatra, 20% (${money(left * 0.2)}) mutual fund.`;
      } else {
        plan = `Suggested split of your <b>${money(left)}</b>: 40% (${money(left * 0.4)}) mutual funds/stocks, 30% (${money(left * 0.3)}) Sanchayapatra/bonds/FDR, 15% (${money(left * 0.15)}) gold, 15% (${money(left * 0.15)}) learning a skill or side business. See the "Where to Invest" tab for links.`;
      }
      g.push(guideItem(plan));
    }
  }

  $("trackerGuide").innerHTML = g.join("");
});

/* ===== 2. SIP CALCULATOR ===== */
$("sipForm").addEventListener("submit", (e) => {
  e.preventDefault();

  let monthly = num("s-monthly");
  const annualRate = num("s-rate");
  const years = Math.max(1, Math.round(num("s-years")));
  const step = num("s-step");
  const r = annualRate / 100 / 12;

  let balance = 0;
  let invested = 0;
  const labels = [];
  const investedArr = [];
  const valueArr = [];

  for (let m = 0; m < years * 12; m++) {
    if (m > 0 && m % 12 === 0) monthly *= 1 + step / 100;
    balance = balance * (1 + r) + monthly;
    invested += monthly;
    if (m % 12 === 11) {
      labels.push("Year " + (m + 1) / 12);
      investedArr.push(Math.round(invested));
      valueArr.push(Math.round(balance));
    }
  }

  const gain = balance - invested;
  setCards(
    "sipCards",
    statCard("Total Invested", money(invested), "", invested) +
      statCard("Profit (Returns)", money(gain), "good", gain) +
      statCard("Final Value", money(balance), "good", balance),
  );

  showResult("sipResult");

  drawChart("sipChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Total Invested",
          data: investedArr,
          borderColor: "#4285f4",
          backgroundColor: "rgba(66,133,244,.15)",
          fill: true,
          tension: 0.3,
        },
        {
          label: "Portfolio Value",
          data: valueArr,
          borderColor: "#0f9d58",
          backgroundColor: "rgba(15,157,88,.15)",
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        title: { display: true, text: "SIP Growth Over Time" },
        tooltip: {
          callbacks: {
            label: (c) => " " + c.dataset.label + ": " + money(c.parsed.y),
          },
        },
      },
      scales: { y: { ticks: { callback: (v) => money(v) } } },
    },
  });
});

/* ===== 3. SWP CALCULATOR ===== */
$("swpForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const corpus = num("w-corpus");
  const withdraw = num("w-withdraw");
  const annualRate = num("w-rate");
  const years = Math.max(1, Math.round(num("w-years")));
  const r = annualRate / 100 / 12;

  let balance = corpus;
  let totalWithdrawn = 0;
  let monthsLasted = 0;
  const labels = ["Start"];
  const balArr = [Math.round(corpus)];

  for (let m = 0; m < years * 12; m++) {
    balance = balance * (1 + r) - withdraw;
    if (balance <= 0) {
      totalWithdrawn += withdraw + balance; // last partial withdrawal
      balance = 0;
      monthsLasted = m + 1;
      if (m % 12 !== 11) {
        labels.push("Year " + ((m + 1) / 12).toFixed(1));
        balArr.push(0);
      }
      break;
    }
    totalWithdrawn += withdraw;
    monthsLasted = m + 1;
    if (m % 12 === 11) {
      labels.push("Year " + (m + 1) / 12);
      balArr.push(Math.round(balance));
    }
  }

  const ranOut = balance <= 0;
  const lastText = ranOut
    ? `${Math.floor(monthsLasted / 12)} yrs ${monthsLasted % 12} months`
    : `${years}+ years`;

  setCards(
    "swpCards",
    statCard("Starting Corpus", money(corpus), "", corpus) +
      statCard("Total Withdrawn", money(totalWithdrawn), "", totalWithdrawn) +
      statCard("Money Left", money(balance), ranOut ? "bad" : "good", balance) +
      statCard("Money Lasts For", lastText, ranOut ? "bad" : "good"),
  );

  showResult("swpResult");

  drawChart("swpChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Remaining Balance",
          data: balArr,
          borderColor: "#db4437",
          backgroundColor: "rgba(219,68,55,.12)",
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        title: { display: true, text: "Balance After Monthly Withdrawals" },
        tooltip: {
          callbacks: {
            label: (c) => " " + c.dataset.label + ": " + money(c.parsed.y),
          },
        },
      },
      scales: {
        y: { beginAtZero: true, ticks: { callback: (v) => money(v) } },
      },
    },
  });
});

/* ===== 4. FINANCIAL FREEDOM PLANNER ===== */
// Required monthly saving to hit a target in N years (monthly compounding)
function requiredMonthly(target, current, monthlyRate, years) {
  const n = years * 12;
  if (monthlyRate === 0) return Math.max(0, (target - current) / n);
  const growth = Math.pow(1 + monthlyRate, n);
  return Math.max(
    0,
    ((target - current * growth) * monthlyRate) / (growth - 1),
  );
}

$("freedomForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const age = num("f-age");
  const income = num("f-income");
  const expense = num("f-expense");
  const current = num("f-current");
  const saving = num("f-saving");
  const ret = num("f-return");
  const inflation = num("f-inflation");
  const swr = num("f-swr") || 4;

  if (expense <= 0) {
    alert("Please enter your monthly expense.");
    return;
  }

  // Work in "today's money": use real return (return minus inflation)
  const realAnnual = (1 + ret / 100) / (1 + inflation / 100) - 1;
  const rm = Math.pow(1 + realAnnual, 1 / 12) - 1;

  // Freedom number: yearly expense / safe withdrawal rate (today's money)
  const target = (expense * 12) / (swr / 100);

  // Simulate month by month
  const MAX_YEARS = 60;
  let balance = current;
  let months = 0;
  const labels = ["Age " + age];
  const balArr = [Math.round(balance)];
  const targetArr = [Math.round(target)];

  while (balance < target && months < MAX_YEARS * 12) {
    balance = balance * (1 + rm) + saving;
    months++;
    if (months % 12 === 0) {
      labels.push("Age " + (age + months / 12));
      balArr.push(Math.round(balance));
      targetArr.push(Math.round(target));
    }
  }

  const reached = balance >= target;
  const yrs = months / 12;
  const freedomAge = age + yrs;
  const savingRate = income > 0 ? (saving / income) * 100 : 0;

  setCards(
    "freedomCards",
    statCard("Your Freedom Number", money(target), "", target) +
      statCard(
        "Years Needed",
        reached ? yrs.toFixed(1) + " years" : MAX_YEARS + "+ years",
        reached ? "good" : "bad",
      ) +
      statCard(
        "Freedom Age",
        reached ? Math.ceil(freedomAge) + " years old" : "Not reachable yet",
        reached ? "good" : "bad",
      ) +
      statCard("Monthly Passive Income", money(expense) + " / month", "", expense),
  );

  showResult("freedomResult");

  drawChart("freedomChart", {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Your Investments",
          data: balArr,
          borderColor: "#0f9d58",
          backgroundColor: "rgba(15,157,88,.15)",
          fill: true,
          tension: 0.3,
        },
        {
          label: "Freedom Number",
          data: targetArr,
          borderColor: "#f4b400",
          borderDash: [6, 6],
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        title: {
          display: true,
          text: "Road to Financial Freedom (in today's money)",
        },
        tooltip: {
          callbacks: {
            label: (c) => " " + c.dataset.label + ": " + money(c.parsed.y),
          },
        },
      },
      scales: {
        y: { beginAtZero: true, ticks: { callback: (v) => money(v) } },
      },
    },
  });

  // Roadmap
  const g = [];
  const emergency = expense * 6;

  g.push(
    guideItem(
      `<b>Know your number.</b> To live on ${money(expense)}/month forever, you need about <b>${money(target)}</b> invested (yearly expense ÷ ${swr}% withdrawal rate). This is in today's money, so inflation is already adjusted.`,
    ),
  );

  g.push(
    guideItem(
      `<b>Build a 6-month emergency fund:</b> ${money(emergency)}. Keep it in a bank account, DPS or FDR. Do not touch it for investing.`,
      current < emergency ? "warn" : "",
    ),
  );

  g.push(
    guideItem(
      "<b>Clear high-interest debt</b> (credit card, personal loan) before investing heavily. A 15%+ loan costs more than most investments earn.",
    ),
  );

  if (saving <= 0) {
    g.push(
      guideItem(
        "<b>Start investing something every month.</b> Even ৳1,000 is fine. Automate it on salary day, before you spend.",
        "bad",
      ),
    );
  } else {
    g.push(
      guideItem(
        `<b>Pay yourself first.</b> Invest <b>${money(saving)}</b> (${savingRate.toFixed(0)}% of income) on salary day. Increase it by 10% every year.`,
        savingRate >= 20 ? "" : "warn",
      ),
    );
  }

  const equity = yrs > 10 || !reached ? 60 : 40;
  const fixed = yrs > 10 || !reached ? 30 : 45;
  const gold = 100 - equity - fixed;
  g.push(
    guideItem(
      `<b>Suggested mix:</b> ${equity}% mutual funds/stocks, ${fixed}% Sanchayapatra/bonds/FDR, ${gold}% gold. Open the "Where to Invest" tab for links.`,
    ),
  );

  const need10 = requiredMonthly(target, current, rm, 10);
  const need15 = requiredMonthly(target, current, rm, 15);
  g.push(
    guideItem(
      `<b>Want it faster?</b> To be free in 15 years you need to invest about <b>${money(need15)}/month</b>. For 10 years: <b>${money(need10)}/month</b>.${income > 0 ? ` Your income is ${money(income)}, so ${need10 > income ? "raise your income first with skills or a side business." : "it may be possible if you cut expenses or grow income."}` : ""}`,
    ),
  );

  g.push(
    guideItem(
      "<b>Raise your income.</b> A better skill, freelancing or a business makes a bigger difference than squeezing expenses. Keep your expenses stable while income grows.",
    ),
  );

  g.push(
    guideItem(
      "<b>Review every 6 months.</b> Update this planner with your real numbers. Returns are never guaranteed, so treat results as an estimate.",
    ),
  );

  if (!reached) {
    g.unshift(
      guideItem(
        `<b>At your current numbers, freedom is more than ${MAX_YEARS} years away.</b> Increase your monthly investment, reduce expenses, or both. Check the "Want it faster?" step below.`,
        "bad",
      ),
    );
  }

  $("freedomGuide").innerHTML = g.join("");
});