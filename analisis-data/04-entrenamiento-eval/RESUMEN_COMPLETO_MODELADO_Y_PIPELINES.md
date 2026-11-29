# Registro consolidado de pruebas, pipelines y modelos (Bloque 1)

Este documento reúne todas las pruebas y *pipelines* evaluados bajo validación cronológica estricta (entrenamiento siempre anterior a cada semana evaluada, sin fuga temporal).

---

## 1. Clasificadores estadísticos simples (validación semanas `42–43`)

| Método | Efectividad sobre máximo posible (Top 20 %) | Captura absoluta | AUC-ROC | PR-AUC | Captura Al día (Top 20 %) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Lineal solo financiero (`5` vars) | `79.40 %` | `68.10 %` | `0.8982` | `0.7737` | `41.18 %` |
| Lineal completo (`15` vars) | `80.40 %` | `68.97 %` | `0.9060` | `0.7811` | `44.12 %` |
| No lineal estadístico (`Splines`, `15` vars) | **`80.90 %`** | **`69.40 %`** | **`0.9087`** | **`0.8096`** | `44.12 %` |
| Árbol de reglas simples (prof. `3`) | `77.89 %` | `66.81 %` | `0.8697` | `0.6763` | `38.24 %` |
| Score estadístico ponderado (`Spearman + U`) | `78.39 %` | `67.24 %` | `0.9007` | `0.7620` | **`50.00 %`** |

* **Búsqueda de interacciones**: se evaluaron `561` pares binarios, `5,984` tríos ternarios y extensiones de orden `4`. Superaron la corrección estadística (`FDR < 0.05`) `296` pares, `2,867` tríos y `174` combinaciones cuaternarias; sin embargo, inyectar `12` combinaciones de golpe en un modelo lineal redujo la generalización en validación ciega (`66.81 %` frente a `68.53 %` del score limpio).

---

## 2. Balance eficiencia frente a precisión (Frontera Pareto, semanas `42–43`)

| Esquema | Variables | Inferencia (`994` cuotas) | Tamaño (KB) | Efectividad máx. Top 20 % | AUC-ROC | PR-AUC | Brier |
| :--- | ---: | ---: | ---: | :--- | :--- | :--- | :--- |
| Solo pagos | `5` | `11.6 ms` | `132.1` | `78.39 %` | `0.9006` | `0.7979` | `0.0890` |
| Compacto | `15` | **`9.9 ms`** | `156.9` | `79.40 %` | **`0.9100`** | **`0.8079`** | **`0.0872`** |
| Maestro | `35` | `10.4 ms` | `193.8` | **`79.90 %`** | `0.9094` | `0.8019` | `0.0879` |
| Bruto 1B | `60` | `127.2 ms` | `230.5` | **`79.90 %`** | `0.9064` | `0.7908` | `0.0895` |

* **Regresor de severidad (`dias_atraso_esperados`)**: `MAE = 2.26` días, `RMSE = 3.39` días, correlación Spearman `0.6802`.

---

## 3. Arquitecturas robustas y redes neuronales (validación *rolling-origin*, semanas `39–43`)

| Arquitectura | Efectividad Top 20 % | Captura absoluta | AUC medio | PR-AUC medio | Efect. Top 20 % (Al día) | AUC Al día |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Baseline Solo Pagos (`CatBoost`, `5` vars) | `74.20 %` | `67.49 %` | `0.8941` | `0.7688` | `52.81 %` | `0.7115` |
| `MLP` Red Neuronal tabular (`15` vars) | `66.00 %` | `59.74 %` | `0.8022` | `0.6232` | `26.49 %` | `0.5325` |
| `LGBMRanker` (`LambdaMART` semanal) | `70.40 %` | `63.94 %` | `0.8275` | `0.6828` | `29.04 %` | `0.5681` |
| `CatBoost` depurado (`36` vars + categórica) | `75.40 %` | `68.53 %` | `0.9056` | `0.7881` | `54.87 %` | `0.7492` |
| Red Multimodal (`CNN 1D + BiGRU + ResNet`) | `73.60 %` | `66.90 %` | `0.8882` | `0.7501` | `51.09 %` | `0.7264` |
| **Ensamble Bruto (`CatBoost + XGBoost + CNN-BiGRU`, `65` vars)** | **`76.00 %`** | **`69.18 %`** | `0.9059` | **`0.7941`** | `56.94 %` | `0.7506` |

---

## 4. Pipeline enriquecido con micro-dinámica, *z-scores* propios y saldo pendiente previo

* **Micro-dinámica de viajes (`gps_microdinamica_diaria.parquet`) + *z-scores* por unidad + `km_desde_ultimo_pago` (semanas `39–43`)**:
  * **Ensamble Unificado (`CatBoost + XGBoost + CNN-BiGRU`)**: `AUC` medio **`0.9107`**, `PR-AUC` **`0.7898`**, `AUC Al día` **`0.7882`**.
  * **Cascada Especializada (Carril Al día + Recurrente)**: Efectividad Top `20 %` en contratos al día sube de `52.81 %` a **`65.31 %`** (**`+12.50` puntos absolutos**, **`+23.67 %` de mejora relativa** sobre solo pagos) y `AUC Al día` de `0.7115` a **`0.7887`**.
* **Incorporación de saldo pendiente de cuota inmediata anterior (`impaga_al_momento_prev`)**:
  * **Semanas `42–43`** (`199` alertas en Top `20 %`, `232` atrasos reales):
    * Referencia Solo Pagos: `156 / 232` (`67.24 %` captura | `78.39 %` del techo).
    * Simple Estadístico (`Splines`, `15` vars): `161 / 232` (`69.40 %` captura | `80.90 %` del techo).
    * **Robusto (`CatBoost + XGBoost` Enriquecido)**: **`163 / 232`** (**`70.26 %`** captura | **`81.91 %`** del techo).
  * **Semana `43`** (`100` alertas en Top `20 %`, `126` atrasos reales):
    * Referencia Solo Pagos: `85 / 126` (`67.46 %` captura | `85.00 %` del techo).
    * Simple Estadístico (`Splines`, `15` vars): `86 / 126` (`68.25 %` captura | `86.00 %` del techo).
    * **Robusto (`CatBoost + XGBoost` Enriquecido)**: **`89 / 126`** (**`70.63 %`** captura | **`89.00 %`** del techo).
