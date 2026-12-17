const money = value => new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL"
}).format(Number(value || 0));

const integer = value => new Intl.NumberFormat("pt-BR").format(Number(value || 0));

const dateLabel = value => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) :
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

let supabaseClient;
let charts = {};

function setConnection(ok, message) {
  document.getElementById("connectionDot").classList.toggle("online", ok);
  document.getElementById("connectionText").textContent = message;
}

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 4200);
}

async function readView(name) {
  const { data, error } = await supabaseClient.from(name).select("*");
  if (error) throw new Error(`${name}: ${error.message}`);
  return data || [];
}

function destroyChart(id) {
  if (charts[id]) charts[id].destroy();
}

function baseChartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#111b2d",
        titleColor: "#fff",
        bodyColor: "#dbe4f0",
        padding: 12,
        cornerRadius: 10
      }
    }
  };
}

function renderRevenue(rows) {
  const sorted = [...rows].sort((a, b) => String(a.dia).localeCompare(String(b.dia)));
  destroyChart("revenue");
  charts.revenue = new Chart(document.getElementById("revenueChart"), {
    type: "line",
    data: {
      labels: sorted.map(r => dateLabel(r.dia)),
      datasets: [{
        label: "Faturamento",
        data: sorted.map(r => Number(r.faturamento || 0)),
        borderColor: "#8b7cff",
        backgroundColor: "rgba(139,124,255,.13)",
        fill: true,
        tension: .36,
        borderWidth: 3,
        pointRadius: 3,
        pointHoverRadius: 6
      }]
    },
    options: {
      ...baseChartOptions(),
      interaction: { intersect: false, mode: "index" },
      scales: {
        x: { grid: { display: false }, ticks: { color: "#8390a5", maxTicksLimit: 9 } },
        y: { beginAtZero: true, grid: { color: "rgba(139,153,176,.12)" },
          ticks: { color: "#8390a5", callback: v => "R$ " + v } }
      },
      plugins: { ...baseChartOptions().plugins, tooltip: {
        ...baseChartOptions().plugins.tooltip,
        callbacks: { label: ctx => " " + money(ctx.parsed.y) }
      }}
    }
  });
}

function renderPayments(rows) {
  const order = ["Aprovado", "Pendente", "Recusado"];
  const colors = ["#35c99a", "#f4b860", "#f17886"];
  const map = Object.fromEntries(rows.map(r => [r.status_pagamento, Number(r.quantidade_vendas || 0)]));
  const values = order.map(k => map[k] || 0);
  destroyChart("payment");
  charts.payment = new Chart(document.getElementById("paymentChart"), {
    type: "doughnut",
    data: { labels: order, datasets: [{ data: values, backgroundColor: colors, borderWidth: 0, hoverOffset: 7 }] },
    options: { ...baseChartOptions(), cutout: "72%", plugins: {
      ...baseChartOptions().plugins,
      tooltip: { ...baseChartOptions().plugins.tooltip, callbacks: {
        label: ctx => ` ${ctx.label}: ${integer(ctx.raw)} vendas`
      }}
    }}
  });
  document.getElementById("paymentLegend").innerHTML = order.map((label, i) =>
    `<div><span class="legend-color" style="background:${colors[i]}"></span><span>${label}</span><strong>${integer(values[i])}</strong></div>`
  ).join("");
}

function renderMethods(rows) {
  destroyChart("method");
  charts.method = new Chart(document.getElementById("methodChart"), {
    type: "bar",
    data: {
      labels: rows.map(r => r.metodo_pagamento || "Não informado"),
      datasets: [{ data: rows.map(r => Number(r.valor_total || 0)),
        backgroundColor: ["#6e8cff", "#38c8b0", "#b08aff", "#f3b65f"],
        borderRadius: 8, maxBarThickness: 54 }]
    },
    options: {
      ...baseChartOptions(),
      scales: {
        x: { grid: { display: false }, ticks: { color: "#8390a5" } },
        y: { beginAtZero: true, grid: { color: "rgba(139,153,176,.12)" },
          ticks: { color: "#8390a5", callback: v => "R$ " + v } }
      },
      plugins: { ...baseChartOptions().plugins, tooltip: {
        ...baseChartOptions().plugins.tooltip,
        callbacks: { label: ctx => " " + money(ctx.parsed.y) }
      }}
    }
  });
}

function renderShows(rows) {
  const sorted = [...rows].sort((a, b) => Number(b.faturamento || 0) - Number(a.faturamento || 0));
  destroyChart("shows");
  charts.shows = new Chart(document.getElementById("showsChart"), {
    type: "bar",
    data: {
      labels: sorted.map(r => r.titulo),
      datasets: [{ label: "Faturamento", data: sorted.map(r => Number(r.faturamento || 0)),
        backgroundColor: ["#8b7cff", "#6e8cff", "#38c8b0", "#f3b65f", "#e77f9b"],
        borderRadius: 7, maxBarThickness: 48 }]
    },
    options: {
      ...baseChartOptions(),
      indexAxis: "y",
      scales: {
        x: { beginAtZero: true, grid: { color: "rgba(139,153,176,.12)" },
          ticks: { color: "#8390a5", callback: v => "R$ " + v } },
        y: { grid: { display: false }, ticks: { color: "#c6d0df" } }
      },
      plugins: { ...baseChartOptions().plugins, tooltip: {
        ...baseChartOptions().plugins.tooltip,
        callbacks: { label: ctx => " " + money(ctx.parsed.x) }
      }}
    }
  });
}

function renderOccupancy(rows) {
  const body = document.getElementById("occupancyBody");
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="7" class="empty-cell">Nenhuma apresentação encontrada.</td></tr>';
    return;
  }
  body.innerHTML = rows.map(r => {
    const pct = Number(r.ocupacao_percentual || 0);
    const date = r.data_hora ? new Date(r.data_hora).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    }) : "—";
    return `<tr>
      <td class="show-name">${escapeHtml(r.titulo || "—")}</td>
      <td>${escapeHtml(r.teatro || "—")}</td>
      <td>${date}</td>
      <td>${integer(r.assentos_vendidos)}</td>
      <td>${integer(r.assentos_reservados)}</td>
      <td>${integer(r.capacidade)}</td>
      <td><div class="occupancy-cell"><div class="progress"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div><strong>${pct.toLocaleString("pt-BR", {maximumFractionDigits: 2})}%</strong></div></td>
    </tr>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function loadDashboard() {
  const btn = document.getElementById("refreshBtn");
  btn.disabled = true;
  btn.classList.add("loading");
  try {
    if (!window.SUPABASE_CONFIG ||
        !window.SUPABASE_CONFIG.url ||
        !window.SUPABASE_CONFIG.anonKey ||
        window.SUPABASE_CONFIG.url.includes("SEU-PROJETO") ||
        window.SUPABASE_CONFIG.anonKey.includes("SUA_CHAVE")) {
      throw new Error("Preencha a URL e a chave publishable no arquivo config.js.");
    }

    if (!supabaseClient) {
      supabaseClient = window.supabase.createClient(
        window.SUPABASE_CONFIG.url,
        window.SUPABASE_CONFIG.anonKey
      );
    }

    const [summaryRows, daily, shows, occupancy, payments, methods] = await Promise.all([
      readView("vw_bi_resumo"),
      readView("vw_bi_faturamento_diario"),
      readView("vw_bi_espetaculos"),
      readView("vw_bi_ocupacao"),
      readView("vw_bi_pagamentos"),
      readView("vw_bi_metodos_pagamento")
    ]);

    const summary = summaryRows[0] || {};
    document.getElementById("revenueValue").textContent = money(summary.faturamento_total);
    document.getElementById("approvedValue").textContent = integer(summary.vendas_aprovadas);
    document.getElementById("ticketsValue").textContent = integer(summary.ingressos_vendidos);
    document.getElementById("customersValue").textContent = integer(summary.clientes_com_compra);
    document.getElementById("pendingValue").textContent = integer(summary.vendas_pendentes);
    document.getElementById("rejectedValue").textContent = integer(summary.vendas_recusadas);
    document.getElementById("showsValue").textContent = integer(shows.length);

    renderRevenue(daily);
    renderPayments(payments);
    renderMethods(methods);
    renderShows(shows);
    renderOccupancy(occupancy);

    document.getElementById("setupNotice").classList.add("hidden");
    document.getElementById("updatedAt").textContent =
      "Atualizado às " + new Date().toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});
    setConnection(true, "Supabase conectado");
    toast("Dashboard atualizado com sucesso.");
  } catch (error) {
    console.error(error);
    setConnection(false, "Falha na conexão");
    document.getElementById("setupNotice").classList.remove("hidden");
    document.getElementById("setupNotice").querySelector("strong").textContent = "Não foi possível carregar os dados";
    document.getElementById("setupNotice").querySelector("p").textContent = error.message;
    toast(error.message);
  } finally {
    btn.disabled = false;
    btn.classList.remove("loading");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("refreshBtn").addEventListener("click", loadDashboard);
  loadDashboard();
});
