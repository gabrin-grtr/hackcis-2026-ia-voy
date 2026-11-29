# Comparativa sobre variables brutas (sin filtrar) frente a depuradas

Evaluado en rolling-origin (`semanas 39 a 43`) en `63.5 s` usando todas las `62` variables brutas + tensor diario de `28` días.

| modelo                               | Efectividad_Top20_media   | Captura_abs_media   |   AUC_medio |   PR_AUC_medio | Efect_Top20_AlDia   |   AUC_AlDia_medio |
|:-------------------------------------|:--------------------------|:--------------------|------------:|---------------:|:--------------------|------------------:|
| CatBoost Bruto (65 vars)             | 75.40 %                   | 68.62 %             |      0.9015 |         0.7829 | 51.55 %             |            0.7348 |
| XGBoost Bruto (64 vars)              | 75.80 %                   | 68.99 %             |      0.9022 |         0.7855 | 52.05 %             |            0.7374 |
| Red Multimodal Bruta (64 vars + 28d) | 73.00 %                   | 66.50 %             |      0.8934 |         0.7624 | 51.27 %             |            0.7339 |
| Ensamble Bruto (Cat+XGB+CNN)         | 76.00 %                   | 69.18 %             |      0.9059 |         0.7941 | 56.94 %             |            0.7506 |