# Evaluación de arquitecturas robustas, ranking y red multimodal

Validación rolling-origin sobre `5` semanas (`39` a `43`), tiempo total de evaluación `61.8 s`.

| modelo                               | Efectividad_Top20_media   | Captura_abs_media   |   AUC_medio |   PR_AUC_medio | Efect_Top20_AlDia   |   AUC_AlDia_medio |
|:-------------------------------------|:--------------------------|:--------------------|------------:|---------------:|:--------------------|------------------:|
| 0. Baseline Solo Pagos               | 74.20 %                   | 67.49 %             |      0.8941 |         0.7688 | 52.81 %             |            0.7115 |
| 1. CatBoost (36 vars + categórica)   | 75.40 %                   | 68.53 %             |      0.9056 |         0.7881 | 54.87 %             |            0.7492 |
| 2. XGBoost (35 vars)                 | 75.40 %                   | 68.62 %             |      0.9033 |         0.7833 | 53.06 %             |            0.7455 |
| 3. LGBMRanker LambdaMART (semanal)   | 70.40 %                   | 63.94 %             |      0.8275 |         0.6828 | 29.04 %             |            0.5681 |
| 4. Red Multimodal (CNN+BiGRU+ResNet) | 73.60 %                   | 66.90 %             |      0.8882 |         0.7501 | 51.09 %             |            0.7264 |
| 5. Super-Ensamble Multimodal         | 75.80 %                   | 68.96 %             |      0.9016 |         0.7864 | 54.38 %             |            0.7422 |