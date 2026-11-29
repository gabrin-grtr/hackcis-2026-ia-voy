# Evaluación del Ensamble Unificado (Micro-dinámica + CatBoost + XGBoost + CNN-BiGRU)

Evaluado en rolling-origin (`semanas 39` a `43`) en `83.2 s`.

| modelo                                      | Efectividad_Top20_media   | Captura_abs_media   |   AUC_medio |   PR_AUC_medio | Efect_Top20_AlDia   |   AUC_AlDia_medio |
|:--------------------------------------------|:--------------------------|:--------------------|------------:|---------------:|:--------------------|------------------:|
| 0. Baseline Solo Pagos                      | 74.20 %                   | 67.49 %             |      0.8941 |         0.7688 | 52.81 %             |            0.7115 |
| 1. Ensamble Unificado (Cat+XGB+CNN)         | 74.60 %                   | 67.82 %             |      0.9107 |         0.7894 | 61.17 %             |            0.7882 |
| 2. Ensamble Unificado + Especialista Al día | 74.60 %                   | 67.83 %             |      0.9106 |         0.7898 | 63.00 %             |            0.7878 |