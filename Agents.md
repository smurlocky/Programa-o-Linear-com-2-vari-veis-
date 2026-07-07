# PL Pizza – Programação Linear com 2 Variáveis
> Fonte de verdade do projeto. Atualizar a cada ciclo.

## Tecnologias
- **HTML5** · Canvas 2D (gráfico puro, sem libs externas)
- **CSS3** · Vanilla CSS com design tokens, glassmorphism, dark mode
- **JavaScript ES2020** · Módulos inline, sem bundler
- **Fontes** · Inter + JetBrains Mono (Google Fonts)

## Regras de Negócio / Modelo PL

### Variáveis de Decisão
| Variável | Descrição |
|---|---|
| x₁ | Pizzas Muçarela produzidas |
| x₂ | Pizzas Calabresa produzidas |

### Função Objetivo
**Max Z = 20x₁ + 25x₂**

### Restrições
| Nº | Recurso | Inequação | Estoque |
|---|---|---|---|
| 1 | Massa     | 0,5x₁ + 0,5x₂ ≤ 10 | 10 kg |
| 2 | Queijo    | 0,3x₁ + 0,2x₂ ≤ 5  | 5 kg  |
| 3 | Molho     | 0,2x₁ + 0,2x₂ ≤ 4  | 4 kg  |
| 4 | Calabresa | 0,15x₂ ≤ 2          | 2 kg  |
| 5 | Não-neg.  | x₁ ≥ 0, x₂ ≥ 0     | –     |

> **Obs:** Restrições 1 e 3 são equivalentes (ambas reduzem a x₁+x₂ ≤ 20), portanto restrição 3 é redundante.

### Solução
| Tipo | x₁ | x₂ | Z |
|---|---|---|---|
| Contínua ótima | 6,67 | 13,33 | R$ 466,67 |
| **Inteira ótima** | **7** | **13** | **R$ 465** |

### Vértices da Região Factível
| Vértice | x₁ | x₂ | Z |
|---|---|---|---|
| A | 0 | 0 | R$ 0 |
| B | 16,67 | 0 | R$ 333,33 |
| C | 10 | 10 | R$ 450 |
| **D** | **6,67** | **13,33** | **R$ 466,67** |
| E | 0 | 13,33 | R$ 333,33 |

## Páginas / Seções
1. **Hero** – título, badge, descrição
2. **Formulação** – cards de receitas, estoque, modelo matemático
3. **Método Gráfico** – canvas com região factível, retas de restrição, linhas iso-lucro
4. **Vértices** – tabela com avaliação da FO em cada vértice
5. **Solução Ótima** – cards animados + barras de consumo de recursos
6. **Simulação Interativa** – sliders x₁/x₂ com verificação em tempo real

## Design System
- **Paleta**: Dark bg `#0d0f1a`, accent `#ff9a3c`, success `#22c55e`, danger `#f43f5e`
- **Restrições no gráfico**: azul, roxo, cyan, vermelho
- **Ponto ótimo**: amarelo-ouro `#eab308`
- **Animações**: fadeInUp nas seções, counter nas métricas, fill nas barras

## Arquivos
```
├── index.html   # Estrutura completa (sem frameworks)
├── style.css    # Design system + componentes
├── solver.js    # Motor PL: corner-point method + ILP brute-force
├── chart.js     # Canvas 2D renderer (região factível, retas, iso-lucro)
├── main.js      # Orquestração: solver → chart → DOM → simulador
└── Agents.md    # Este arquivo
```
