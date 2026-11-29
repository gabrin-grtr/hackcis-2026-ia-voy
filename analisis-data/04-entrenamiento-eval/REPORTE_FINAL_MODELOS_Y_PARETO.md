# Entrenamiento fino de modelos y análisis Eficiencia vs Precisión

## 1. Desempeño de modelos especializados frente a referencia solo pagos
| Modelo                                       | Efectividad máx. Top 20 %   |   AUC-ROC | PR-AUC   | Brier   | Captura Al día (Top 20 %)   |
|:---------------------------------------------|:----------------------------|----------:|:---------|:--------|:----------------------------|
| Referencia Solo Pagos (5 vars)               | 77.89 %                     |    0.9034 | 0.8017   | 0.089   | 38.24 %                     |
| Global IA Compacto (15 vars: HGB+Splines+ET) | 79.40 %                     |    0.9102 | 0.8119   | 0.0889  | 50.00 %                     |
| Especialista Mora Nueva (Solo Al día)        | Aplica a contratos al día   |    0.6897 | -        | -       | 50.00 %                     |

## 2. Regresor de severidad (`dias_atraso_esperados`)
- `MAE`: **`2.26` días** | `RMSE`: **`3.39` días** | Correlación Spearman: **`0.6802`**.

## 3. Perfiles operativos identificados (GMM 4 clusters)
|   perfil |   cuotas |   tasa_atraso_pct |   dias_atraso_medio |
|---------:|---------:|------------------:|--------------------:|
|        1 |      193 |             60.1  |                7.15 |
|        2 |        6 |             33.33 |                2.67 |
|        3 |      776 |             14.69 |                2.39 |
|        0 |       19 |              0    |                0.68 |

## 4. Frontera Pareto: eficiencia frente a precisión (5 vs 15 vs 36 vs 64 variables)
| Esquema             |   Variables |   Train (ms) |   Inferencia (ms) |   Tamaño (KB) | Efectividad máx. Top 20 %   |   AUC-ROC |   PR-AUC |   Brier |   AUC (Al día) |
|:--------------------|------------:|-------------:|------------------:|--------------:|:----------------------------|----------:|---------:|--------:|---------------:|
| Solo pagos (5 vars) |           5 |        198.3 |              11.6 |         132.1 | 78.39 %                     |    0.9006 |   0.7979 |  0.089  |         0.6602 |
| Compacto (15 vars)  |          15 |        232.1 |               9.9 |         156.9 | 79.40 %                     |    0.91   |   0.8079 |  0.0872 |         0.7052 |
| Maestro (36 vars)   |          35 |        234.8 |              10.4 |         193.8 | 79.90 %                     |    0.9094 |   0.8019 |  0.0879 |         0.7044 |
| Bruto 1B (64 vars)  |          60 |        442.1 |             127.2 |         230.5 | 79.90 %                     |    0.9064 |   0.7908 |  0.0895 |         0.7027 |

![Equilibrio entre latencia operativa y precisión predictiva](pareto_eficiencia_vs_precision.png)