/**
 * chart.js
 * Renderiza o gráfico da região factível e as linhas de restrição
 * usando Canvas 2D puro (sem dependências externas).
 */

const Chart = (() => {
  const COLORS = {
    c1:     '#3b82f6',  // Massa
    c2:     '#a855f7',  // Queijo
    c3:     '#06b6d4',  // Molho
    c4:     '#f43f5e',  // Calabresa
    region: 'rgba(34,197,94,0.15)',
    regionBorder: 'rgba(34,197,94,0.7)',
    optimal: '#eab308',
    grid:   'rgba(255,255,255,0.06)',
    axis:   'rgba(255,255,255,0.2)',
    text:   'rgba(255,255,255,0.55)',
    obj:    'rgba(255,154,60,0.7)',
  };

  const PAD = { top: 30, right: 30, bottom: 60, left: 60 };
  const MAX_X = 22, MAX_Y = 22;

  /** Transforma coordenadas do problema para pixels no canvas */
  function toPixel(canvas, px, py) {
    const w = canvas.width - PAD.left - PAD.right;
    const h = canvas.height - PAD.top - PAD.bottom;
    return {
      x: PAD.left + (px / MAX_X) * w,
      y: PAD.top  + (1 - py / MAX_Y) * h,
    };
  }

  /** Desenha eixos e grid */
  function drawAxes(ctx, canvas) {
    const w = canvas.width - PAD.left - PAD.right;
    const h = canvas.height - PAD.top - PAD.bottom;

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;

    // Grid horizontal e vertical
    for (let i = 0; i <= MAX_X; i += 2) {
      const px = PAD.left + (i / MAX_X) * w;
      ctx.beginPath(); ctx.moveTo(px, PAD.top); ctx.lineTo(px, PAD.top + h); ctx.stroke();
    }
    for (let i = 0; i <= MAX_Y; i += 2) {
      const py = PAD.top + (1 - i / MAX_Y) * h;
      ctx.beginPath(); ctx.moveTo(PAD.left, py); ctx.lineTo(PAD.left + w, py); ctx.stroke();
    }

    // Eixos
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top); ctx.lineTo(PAD.left, PAD.top + h + 10); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(PAD.left - 10, PAD.top + h); ctx.lineTo(PAD.left + w, PAD.top + h); ctx.stroke();

    // Labels dos eixos
    ctx.fillStyle = COLORS.text;
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i <= MAX_X; i += 2) {
      const px = PAD.left + (i / MAX_X) * w;
      ctx.fillText(i, px, PAD.top + h + 18);
    }
    ctx.textAlign = 'right';
    for (let i = 0; i <= MAX_Y; i += 2) {
      const py = PAD.top + (1 - i / MAX_Y) * h;
      ctx.fillText(i, PAD.left - 8, py + 4);
    }

    // Títulos dos eixos
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.textAlign = 'center';
    ctx.fillText('x₁ (Muçarela)', PAD.left + w / 2, PAD.top + h + 48);
    ctx.save();
    ctx.translate(16, PAD.top + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('x₂ (Calabresa)', 0, 0);
    ctx.restore();
  }

  /**
   * Calcula os dois pontos onde a reta ax1 + bx2 = c intercepta
   * os limites do gráfico [0, MAX_X] × [0, MAX_Y].
   */
  function clampLine(a, b, c) {
    const pts = [];
    if (Math.abs(b) > 1e-9) {
      // x1 = 0 → x2 = c/b
      let x2 = c / b;
      if (x2 >= 0 && x2 <= MAX_Y) pts.push({ x: 0, y: x2 });
      // x1 = MAX_X → x2 = (c - a*MAX_X)/b
      x2 = (c - a * MAX_X) / b;
      if (x2 >= 0 && x2 <= MAX_Y) pts.push({ x: MAX_X, y: x2 });
    }
    if (Math.abs(a) > 1e-9) {
      // x2 = 0 → x1 = c/a
      let x1 = c / a;
      if (x1 >= 0 && x1 <= MAX_X) pts.push({ x: x1, y: 0 });
      // x2 = MAX_Y → x1 = (c - b*MAX_Y)/a
      x1 = (c - b * MAX_Y) / a;
      if (x1 >= 0 && x1 <= MAX_X) pts.push({ x: x1, y: MAX_Y });
    }
    // Remove duplicatas
    const unique = [];
    pts.forEach(p => {
      if (!unique.some(q => Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01))
        unique.push(p);
    });
    return unique.slice(0, 2);
  }

  /** Desenha uma linha de restrição */
  function drawConstraintLine(ctx, canvas, a, b, c, color, label) {
    const pts = clampLine(a, b, c);
    if (pts.length < 2) return;
    const p0 = toPixel(canvas, pts[0].x, pts[0].y);
    const p1 = toPixel(canvas, pts[1].x, pts[1].y);

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label da reta
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2;
    ctx.fillStyle = color;
    ctx.font = '500 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, mx + 8, my - 8);
  }

  /** Preenche a região factível */
  function drawFeasibleRegion(ctx, canvas, vertices) {
    if (!vertices.length) return;
    ctx.fillStyle = COLORS.region;
    ctx.strokeStyle = COLORS.regionBorder;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    vertices.forEach((v, i) => {
      const p = toPixel(canvas, v.x1, v.x2);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  /** Desenha os vértices da região */
  function drawVertices(ctx, canvas, vertices, optimal) {
    vertices.forEach(v => {
      const p = toPixel(canvas, v.x1, v.x2);
      const isOpt = Math.abs(v.x1 - optimal.x1) < 0.01 && Math.abs(v.x2 - optimal.x2) < 0.01;

      ctx.beginPath();
      ctx.arc(p.x, p.y, isOpt ? 8 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isOpt ? COLORS.optimal : 'rgba(255,255,255,0.7)';
      ctx.fill();
      if (isOpt) {
        ctx.strokeStyle = 'rgba(234,179,8,0.4)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Coordenadas do vértice
      ctx.fillStyle = isOpt ? COLORS.optimal : 'rgba(255,255,255,0.55)';
      ctx.font = isOpt ? '600 11px JetBrains Mono, monospace' : '11px JetBrains Mono, monospace';
      ctx.textAlign = p.x > canvas.width / 2 ? 'right' : 'left';
      const offX = p.x > canvas.width / 2 ? -14 : 14;
      ctx.fillText(`(${v.x1.toFixed(1)}, ${v.x2.toFixed(1)})`, p.x + offX, p.y - 10);
    });
  }

  /** Desenha uma linha de nível da função objetivo (isolucrativa) */
  function drawObjectiveLine(ctx, canvas, z) {
    // 20x1 + 25x2 = z  →  x2 = (z - 20x1)/25
    const pts = clampLine(20, 25, z);
    if (pts.length < 2) return;
    const p0 = toPixel(canvas, pts[0].x, pts[0].y);
    const p1 = toPixel(canvas, pts[1].x, pts[1].y);

    ctx.strokeStyle = COLORS.obj;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = COLORS.obj;
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Z = ${z.toFixed(0)}`, p1.x + 4, p1.y - 4);
  }

  /** Função pública principal */
  function render(canvasId, result) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { vertices, optimal } = result;

    // Escala DPI para telas retina
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width  = rect.width  * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    // Reseta dimensões CSS
    canvas.style.width  = rect.width  + 'px';
    canvas.style.height = rect.height + 'px';

    // Fundo
    ctx.fillStyle = '#1e2235';
    ctx.roundRect?.(0, 0, rect.width, rect.height, 16);
    ctx.fill();

    drawAxes(ctx, { width: rect.width, height: rect.height });

    // Região factível
    drawFeasibleRegion(ctx, { width: rect.width, height: rect.height }, vertices);

    // Linhas de restrição
    const constraints = [
      { a: 0.5, b: 0.5, c: 10, color: COLORS.c1, label: 'Massa'     },
      { a: 0.3, b: 0.2, c: 5,  color: COLORS.c2, label: 'Queijo'    },
      { a: 0.2, b: 0.2, c: 4,  color: COLORS.c3, label: 'Molho'     },
      { a: 0.0, b: 0.15,c: 2,  color: COLORS.c4, label: 'Calabresa' },
    ];
    const cvs = { width: rect.width, height: rect.height };
    constraints.forEach(c => drawConstraintLine(ctx, cvs, c.a, c.b, c.c, c.color, c.label));

    // Linhas de nível Z (isolucrativas)
    [100, 200, 300, 400].forEach(z => drawObjectiveLine(ctx, cvs, z));
    // Linha ótima
    drawObjectiveLine(ctx, cvs, Math.round(optimal.z));

    // Vértices
    drawVertices(ctx, cvs, vertices, optimal);

    // Legenda
    buildLegend(constraints, COLORS);
  }

  function buildLegend(constraints, COLORS) {
    const el = document.getElementById('chartLegend');
    if (!el) return;
    el.innerHTML = `
      <div style="font-size:0.75rem;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:var(--text3);margin-bottom:8px;">Legenda</div>
      ${constraints.map(c => `
        <div class="legend-item">
          <div class="legend-color" style="background:${c.color};width:28px;height:3px;"></div>
          <span>${c.label}</span>
        </div>
      `).join('')}
      <div class="legend-item" style="margin-top:8px;">
        <div class="legend-color" style="background:rgba(34,197,94,0.6);width:28px;height:8px;border-radius:2px;"></div>
        <span>Região Factível</span>
      </div>
      <div class="legend-item">
        <div class="legend-dot" style="background:#eab308;"></div>
        <span>Ponto Ótimo</span>
      </div>
      <div class="legend-item">
        <div class="legend-color" style="background:rgba(255,154,60,0.7);width:28px;height:3px;border-style:dashed;"></div>
        <span>Iso-Lucro (Z)</span>
      </div>
    `;
  }

  return { render };
})();
