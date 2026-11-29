# Entrenamiento profundo y validación rolling-origin (semanas 39 a 43)

Búsqueda de hiperparámetros (`48` configuraciones LightGBM/XGBoost) + validación cronológica en `5` cortes semanales (`12.6 s`).

## Promedio en 5 semanas de validación cronológica
| modelo                      | Efectividad_Top20_media   | Captura_abs_media   |   AUC_medio |   PR_AUC_medio | Efect_Top20_AlDia   |   AUC_AlDia_medio |
|:----------------------------|:--------------------------|:--------------------|------------:|---------------:|:--------------------|------------------:|
| Baseline Solo Pagos         | 74.40 %                   | 67.81 %             |      0.8936 |         0.7643 | 54.85 %             |            0.6958 |
| LightGBM (15 vars)          | 74.40 %                   | 67.69 %             |      0.8982 |         0.7699 | 50.10 %             |            0.7309 |
| XGBoost (15 vars)           | 75.20 %                   | 68.47 %             |      0.9028 |         0.7767 | 53.46 %             |            0.7483 |
| MLP Red Neuronal (15 vars)  | 66.00 %                   | 59.74 %             |      0.8022 |         0.6232 | 26.49 %             |            0.5325 |
| Stacking + Especialista GPS | 74.60 %                   | 67.89 %             |      0.9001 |         0.775  | 53.46 %             |            0.7374 |

## Detalle semana a semana (Baseline vs Stacking + Especialista GPS)
|   semana_iso | modelo                      |   efectividad_max |   cap_abs |    auc |   pr_auc |   efect_al_dia |   auc_al_dia |
|-------------:|:----------------------------|------------------:|----------:|-------:|---------:|---------------:|-------------:|
|           39 | Baseline Solo Pagos         |              0.74 |    0.7048 | 0.896  |   0.7889 |         0.5806 |       0.7546 |
|           39 | Stacking + Especialista GPS |              0.72 |    0.6857 | 0.9028 |   0.7589 |         0.6452 |       0.8011 |
|           40 | Baseline Solo Pagos         |              0.71 |    0.703  | 0.8881 |   0.7212 |         0.5217 |       0.705  |
|           40 | Stacking + Especialista GPS |              0.7  |    0.6931 | 0.8844 |   0.736  |         0.4348 |       0.7038 |
|           41 | Baseline Solo Pagos         |              0.71 |    0.6339 | 0.885  |   0.7401 |         0.64   |       0.7299 |
|           41 | Stacking + Especialista GPS |              0.72 |    0.6429 | 0.8933 |   0.76   |         0.6    |       0.7797 |
|           42 | Baseline Solo Pagos         |              0.74 |    0.6981 | 0.8877 |   0.7171 |         0.5    |       0.6875 |
|           42 | Stacking + Especialista GPS |              0.74 |    0.6981 | 0.8944 |   0.7641 |         0.5556 |       0.6905 |
|           43 | Baseline Solo Pagos         |              0.82 |    0.6508 | 0.9113 |   0.8543 |         0.5    |       0.6021 |
|           43 | Stacking + Especialista GPS |              0.85 |    0.6746 | 0.9258 |   0.8562 |         0.4375 |       0.7119 |