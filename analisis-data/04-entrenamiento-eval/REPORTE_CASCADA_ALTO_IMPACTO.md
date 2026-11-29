# Evaluación de Pipeline en Cascada con Micro-dinámica y Z-scores propios

Evaluado en rolling-origin (`semanas 39` a `43`) en `34.2 s` con `48` características.

| modelo                                                | Efectividad_Top20_media   | Captura_abs_media   |   AUC_medio |   PR_AUC_medio | Efect_Top20_AlDia   |   AUC_AlDia_medio |
|:------------------------------------------------------|:--------------------------|:--------------------|------------:|---------------:|:--------------------|------------------:|
| 0. Baseline Solo Pagos                                | 74.20 %                   | 67.49 %             |      0.8941 |         0.7688 | 52.81 %             |            0.7115 |
| 1. Global Enriquecido (Micro-dinámica + Z-score)      | 74.80 %                   | 68.00 %             |      0.9111 |         0.7877 | 63.24 %             |            0.7897 |
| 2. Cascada Especializada (Carril Al día + Recurrente) | 75.20 %                   | 68.38 %             |      0.9109 |         0.7878 | 65.31 %             |            0.7887 |

## Detalle semana a semana
|   semana_iso | modelo                                                |   efectividad_top20 |   captura_abs |    auc |   pr_auc |   efect_al_dia |   auc_al_dia |
|-------------:|:------------------------------------------------------|--------------------:|--------------:|-------:|---------:|---------------:|-------------:|
|           39 | 0. Baseline Solo Pagos                                |                0.73 |        0.6952 | 0.8919 |   0.7766 |         0.6129 |       0.7389 |
|           39 | 1. Global Enriquecido (Micro-dinámica + Z-score)      |                0.72 |        0.6857 | 0.9076 |   0.7966 |         0.6129 |       0.8039 |
|           39 | 2. Cascada Especializada (Carril Al día + Recurrente) |                0.73 |        0.6952 | 0.9097 |   0.7993 |         0.6452 |       0.8104 |
|           40 | 0. Baseline Solo Pagos                                |                0.68 |        0.6733 | 0.8791 |   0.7025 |         0.4348 |       0.7152 |
|           40 | 1. Global Enriquecido (Micro-dinámica + Z-score)      |                0.69 |        0.6832 | 0.9065 |   0.7622 |         0.6087 |       0.7896 |
|           40 | 2. Cascada Especializada (Carril Al día + Recurrente) |                0.7  |        0.6931 | 0.9066 |   0.7633 |         0.6957 |       0.79   |
|           41 | 0. Baseline Solo Pagos                                |                0.72 |        0.6429 | 0.8855 |   0.7574 |         0.6    |       0.7414 |
|           41 | 1. Global Enriquecido (Micro-dinámica + Z-score)      |                0.73 |        0.6518 | 0.8967 |   0.7218 |         0.6    |       0.7917 |
|           41 | 2. Cascada Especializada (Carril Al día + Recurrente) |                0.73 |        0.6518 | 0.8942 |   0.7207 |         0.64   |       0.7783 |
|           42 | 0. Baseline Solo Pagos                                |                0.73 |        0.6887 | 0.8959 |   0.753  |         0.5556 |       0.7082 |
|           42 | 1. Global Enriquecido (Micro-dinámica + Z-score)      |                0.73 |        0.6887 | 0.9093 |   0.7889 |         0.7778 |       0.7993 |
|           42 | 2. Cascada Especializada (Carril Al día + Recurrente) |                0.73 |        0.6887 | 0.909  |   0.7888 |         0.7222 |       0.801  |
|           43 | 0. Baseline Solo Pagos                                |                0.85 |        0.6746 | 0.9181 |   0.8545 |         0.4375 |       0.6537 |
|           43 | 1. Global Enriquecido (Micro-dinámica + Z-score)      |                0.87 |        0.6905 | 0.9356 |   0.8689 |         0.5625 |       0.7638 |
|           43 | 2. Cascada Especializada (Carril Al día + Recurrente) |                0.87 |        0.6905 | 0.9351 |   0.8669 |         0.5625 |       0.7638 |