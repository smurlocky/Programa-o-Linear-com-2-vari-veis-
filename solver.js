/**
 * solver.js
 * Resolve o problema de PL via análise de vértices (corner-point method).
 * Também implementa busca exaustiva para solução inteira.
 *
 * Problema: Max Z = 20x1 + 25x2
 * Restrições:
 *   (1) 0.5x1 + 0.5x2 <= 10   (massa)
 *   (2) 0.3x1 + 0.2x2 <= 5    (queijo)
 *   (3) 0.2x1 + 0.2x2 <= 4    (molho)  → equivalente a (1)
 *   (4) 0.15x2 <= 2             (calabresa)
 *   (5) x1 >= 0, x2 >= 0
 */

const LP = {
  // Função objetivo
  objective: (x1, x2) => 20 * x1 + 25 * x2,

  // Verifica factibilidade (com tolerância numérica)
  isFeasible(x1, x2, tol = 1e-6) {
    return (
      0.5 * x1 + 0.5 * x2 <= 10 + tol &&
      0.3 * x1 + 0.2 * x2 <= 5 + tol  &&
      0.2 * x1 + 0.2 * x2 <= 4 + tol  &&
      0.15 * x2             <= 2 + tol &&
      x1 >= -tol && x2 >= -tol
    );
  },

  /**
   * Calcula a interseção entre duas retas definidas por:
   *   a1*x + b1*y = c1
   *   a2*x + b2*y = c2
   * Retorna null se paralelas.
   */
  intersect(a1, b1, c1, a2, b2, c2) {
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) < 1e-12) return null;
    const x = (c1 * b2 - c2 * b1) / det;
    const y = (a1 * c2 - a2 * c1) / det;
    return { x, y };
  },

  /**
   * Gera todos os vértices candidatos da região factível
   * intersectando pares de retas de contorno.
   * Incluindo eixos (x1=0 e x2=0).
   */
  getCandidateVertices() {
    // Retas de contorno: a*x1 + b*x2 = c
    const lines = [
      { a: 0.5, b: 0.5, c: 10, label: 'Massa'     },
      { a: 0.3, b: 0.2, c: 5,  label: 'Queijo'    },
      { a: 0.2, b: 0.2, c: 4,  label: 'Molho'     },
      { a: 0.0, b: 0.15,c: 2,  label: 'Calabresa' },
      { a: 1.0, b: 0.0, c: 0,  label: 'x1=0'      },  // x1 = 0
      { a: 0.0, b: 1.0, c: 0,  label: 'x2=0'      },  // x2 = 0
    ];

    const candidates = [];
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const pt = this.intersect(
          lines[i].a, lines[i].b, lines[i].c,
          lines[j].a, lines[j].b, lines[j].c,
        );
        if (pt) candidates.push({ x1: pt.x, x2: pt.y });
      }
    }
    return candidates;
  },

  /**
   * Resolve o PL contínuo retornando todos os vértices factíveis
   * e o ponto ótimo.
   */
  solveContinuous() {
    const candidates = this.getCandidateVertices();
    const feasible = candidates
      .filter(p => this.isFeasible(p.x1, p.x2))
      .map(p => ({
        x1: Math.max(0, p.x1),
        x2: Math.max(0, p.x2),
        z:  this.objective(Math.max(0, p.x1), Math.max(0, p.x2)),
      }));

    // Remove duplicatas (dentro de tolerância)
    const unique = [];
    feasible.forEach(p => {
      const dup = unique.find(q => Math.abs(q.x1 - p.x1) < 0.001 && Math.abs(q.x2 - p.x2) < 0.001);
      if (!dup) unique.push(p);
    });

    // Ordena por ângulo para formar o polígono convexo
    const cx = unique.reduce((s, p) => s + p.x1, 0) / unique.length;
    const cy = unique.reduce((s, p) => s + p.x2, 0) / unique.length;
    unique.sort((a, b) => Math.atan2(a.x2 - cy, a.x1 - cx) - Math.atan2(b.x2 - cy, b.x1 - cx));

    const optimal = unique.reduce((best, p) => (p.z > best.z ? p : best), unique[0]);
    return { vertices: unique, optimal };
  },

  /**
   * Resolve o PL inteiro por busca exaustiva sobre inteiros não-negativos.
   */
  solveInteger() {
    let best = { x1: 0, x2: 0, z: 0 };
    for (let x1 = 0; x1 <= 22; x1++) {
      for (let x2 = 0; x2 <= 22; x2++) {
        if (this.isFeasible(x1, x2)) {
          const z = this.objective(x1, x2);
          if (z > best.z) best = { x1, x2, z };
        }
      }
    }
    return best;
  },

  /**
   * Calcula o consumo de cada recurso para uma solução (x1, x2).
   */
  resourceUsage(x1, x2) {
    return [
      { label: '🌾 Massa',     used: 0.5  * x1 + 0.5  * x2, total: 10, unit: 'kg' },
      { label: '🧀 Queijo',    used: 0.3  * x1 + 0.2  * x2, total: 5,  unit: 'kg' },
      { label: '🍅 Molho',     used: 0.2  * x1 + 0.2  * x2, total: 4,  unit: 'kg' },
      { label: '🌶️ Calabresa', used: 0.15 * x2,              total: 2,  unit: 'kg' },
    ];
  },
};
