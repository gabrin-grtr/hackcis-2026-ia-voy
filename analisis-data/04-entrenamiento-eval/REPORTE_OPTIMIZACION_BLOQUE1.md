# Optimización del Bloque 1: vector compacto y especialistas

- Dimensiones reducidas de `35` a **`18` variables de entrada** (`6` financieras, `3` componentes PCA de sub-bloques lineales colineales y `9` señales no lineales/cambio).
- Tiempo de inferencia sobre `994` cuotas: **`73.8 ms`** (`0.074 ms` por cuota).

| Modelo                                | Captura Top 20 %   | Precisión Top 20 %   |   AUC-ROC |   PR-AUC | Captura Top 20 % (Al día)   |   AUC (Al día) |
|:--------------------------------------|:-------------------|:---------------------|----------:|---------:|:----------------------------|---------------:|
| 1. Baseline solo financiero (6 vars)  | 68.97 %            | 80.40 %              |    0.9005 |   0.778  | 41.18 %                     |         0.6491 |
| 2. HGB compacto (18 vars)             | 68.53 %            | 79.90 %              |    0.9095 |   0.7997 | 52.94 %                     |         0.7062 |
| 3. Random Forest compacto (18 vars)   | 68.53 %            | 79.90 %              |    0.9048 |   0.7888 | 41.18 %                     |         0.6785 |
| 4. Ensamble RF+HGB compacto (18 vars) | 68.10 %            | 79.40 %              |    0.9087 |   0.7935 | 50.00 %                     |         0.6947 |
| 5. Ensamble + Especialista GPS al día | 68.10 %            | 79.40 %              |    0.9077 |   0.7924 | 47.06 %                     |         0.6888 |