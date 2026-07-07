/**
 * main.js
 * Orquestra solver, gráfico, tabela de vértices, solução ótima e simulador.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ── 1. Resolver ──────────────────────────────────────────────
  const continuous = LP.solveContinuous();
  const integer    = LP.solveInteger();

  // ── 2. Gráfico ───────────────────────────────────────────────
  Chart.render('lpChart', continuous);

  // Re-renderiza ao redimensionar janela
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => Chart.render('lpChart', continuous), 200);
  });

  // ── 3. Tabela de Vértices ─────────────────────────────────────
  const tbody = document.getElementById('vertexBody');
  const vertices = continuous.vertices;
  const optV     = continuous.optimal;

  vertices.forEach((v, i) => {
    const isOpt = Math.abs(v.x1 - optV.x1) < 0.01 && Math.abs(v.x2 - optV.x2) < 0.01;
    const tr = document.createElement('tr');
    if (isOpt) tr.classList.add('optimal');

    const label = String.fromCharCode(65 + i); // A, B, C...
    tr.innerHTML = `
      <td>${label}</td>
      <td>${v.x1.toFixed(2)}</td>
      <td>${v.x2.toFixed(2)}</td>
      <td>R$ ${v.z.toFixed(2)}</td>
      <td>
        <span class="status-badge ${isOpt ? 'status-optimal' : 'status-feasible'}">
          ${isOpt ? '★ Ótimo' : 'Factível'}
        </span>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // ── 4. Solução Ótima (inteira) ────────────────────────────────
  document.getElementById('valX1').textContent = integer.x1;
  document.getElementById('valX2').textContent = integer.x2;
  document.getElementById('valZ').textContent  = `R$${integer.z}`;

  // Barras de recursos
  renderResourceBars(integer.x1, integer.x2);

  // Nota sobre solução inteira vs contínua
  const diff = continuous.optimal.z - integer.z;
  document.getElementById('integerNote').innerHTML = `
    <strong>💡 Nota:</strong> A solução contínua ótima é 
    <em>x₁ ≈ ${continuous.optimal.x1.toFixed(2)}, x₂ ≈ ${continuous.optimal.x2.toFixed(2)}</em>
    com Z ≈ R$${continuous.optimal.z.toFixed(2)}.
    Como pizzas são unidades inteiras, a 
    <strong>solução inteira ótima</strong> é
    <em>x₁ = ${integer.x1}, x₂ = ${integer.x2}</em>
    com Z = <strong>R$${integer.z}</strong>
    (diferença de R$${diff.toFixed(2)} em relação ao ótimo contínuo).
  `;

  // Anima os valores com counter
  animateValue('valX1', 0, integer.x1, 1200);
  animateValue('valX2', 0, integer.x2, 1200);
  animateProfit('valZ', 0, integer.z, 1400);

  // ── 5. Simulação Interativa ───────────────────────────────────
  const sliderX1  = document.getElementById('sliderX1');
  const sliderX2  = document.getElementById('sliderX2');
  const lblX1     = document.getElementById('lblX1');
  const lblX2     = document.getElementById('lblX2');
  const simResult = document.getElementById('simResult');

  function updateSim() {
    const x1 = parseInt(sliderX1.value, 10);
    const x2 = parseInt(sliderX2.value, 10);
    lblX1.textContent = x1;
    lblX2.textContent = x2;

    const z         = LP.objective(x1, x2);
    const feasible  = LP.isFeasible(x1, x2);
    const resources = LP.resourceUsage(x1, x2);

    const resHTML = resources.map(r => {
      const pct  = (r.used / r.total) * 100;
      const cls  = pct >= 100 ? 'bad' : pct >= 80 ? 'warn' : 'ok';
      return `
        <div class="sim-metric">
          <div class="sim-metric-label">${r.label}</div>
          <div class="sim-metric-value ${cls}">
            ${r.used.toFixed(2)}/${r.total}${r.unit}
            <span style="font-size:0.7rem;opacity:0.7">(${pct.toFixed(0)}%)</span>
          </div>
        </div>`;
    }).join('');

    const zColor     = feasible ? (z >= integer.z ? '#22c55e' : '#f0f2ff') : '#f43f5e';
    const feasLabel  = feasible
      ? '✅ Solução factível'
      : '❌ Inviável – alguma restrição violada';

    simResult.innerHTML = `
      ${resHTML}
      <div class="sim-metric">
        <div class="sim-metric-label">💰 Lucro Z</div>
        <div class="sim-metric-value" style="color:${zColor};font-size:1.5rem;">
          R$${z.toFixed(0)}
        </div>
      </div>
      <div class="sim-feasible-label" style="color:${feasible ? '#22c55e' : '#f43f5e'}">
        ${feasLabel}
      </div>
    `;
  }

  sliderX1.addEventListener('input', updateSim);
  sliderX2.addEventListener('input', updateSim);
  updateSim();
});

// ── Helpers ──────────────────────────────────────────────────────

/**
 * Anima um número de start a end em ms milissegundos.
 * @param {string} id  - ID do elemento DOM
 */
function animateValue(id, start, end, ms) {
  const el = document.getElementById(id);
  if (!el) return;
  const startTime = performance.now();
  const step = (now) => {
    const t = Math.min((now - startTime) / ms, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(start + (end - start) * ease);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function animateProfit(id, start, end, ms) {
  const el = document.getElementById(id);
  if (!el) return;
  const startTime = performance.now();
  const step = (now) => {
    const t    = Math.min((now - startTime) / ms, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    el.textContent = `R$${Math.round(start + (end - start) * ease)}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Renderiza as barras de consumo de recursos para (x1, x2).
 */
function renderResourceBars(x1, x2) {
  const container = document.getElementById('resourceBars');
  if (!container) return;
  const resources = LP.resourceUsage(x1, x2);

  container.innerHTML = resources.map(r => {
    const pct   = Math.min((r.used / r.total) * 100, 100);
    const cls   = pct >= 100 ? 'full' : pct >= 75 ? 'warning' : 'used';
    return `
      <div class="res-row">
        <div class="res-label">${r.label}</div>
        <div class="res-bar-track">
          <div class="res-bar-fill ${cls}" style="width:0%" data-target="${pct.toFixed(1)}%"></div>
        </div>
        <div class="res-numbers">${r.used.toFixed(2)} / ${r.total} ${r.unit}</div>
      </div>`;
  }).join('');

  // Anima barras com delay
  requestAnimationFrame(() => {
    container.querySelectorAll('.res-bar-fill').forEach((bar, i) => {
      setTimeout(() => {
        bar.style.transition = 'width 0.9s cubic-bezier(0.4, 0, 0.2, 1)';
        bar.style.width = bar.dataset.target;
      }, i * 120);
    });
  });
}
