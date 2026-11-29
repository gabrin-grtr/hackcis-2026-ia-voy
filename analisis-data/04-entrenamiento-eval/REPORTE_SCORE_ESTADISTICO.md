# Evaluación de algoritmo estadístico sin IA (validación cronológica)

- Entrenamiento estadístico de pesos: semanas `37–41` (`2487` cuotas).
- Validación cronológica ciega: semanas `42–43` (`994` cuotas, tasa base de atraso `23.34 %`; `595` cuotas al día con tasa `5.71 %`).

| Modelo estadístico                             | Captura Top 20 %   | Precisión Top 20 %   |   AUC-ROC |   PR-AUC | Captura Top 20 % (Al día)   |   AUC (Al día) |
|:-----------------------------------------------|:-------------------|:---------------------|----------:|---------:|:----------------------------|---------------:|
| 1. Baseline solo financiero (Leasing)          | 67.67 %            | 78.89 %              |    0.8962 |   0.7628 | 44.12 %                     |         0.6591 |
| 2. Score estadístico (Leasing + GPS + curva U) | 68.53 %            | 79.90 %              |    0.9009 |   0.7681 | 50.00 %                     |         0.6693 |
| 3. Score estadístico + Interacciones (ord 2-4) | 66.81 %            | 77.89 %              |    0.8958 |   0.7498 | 35.29 %                     |         0.6542 |