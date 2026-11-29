# Clasificadores y relaciones estadísticas simples

En las semanas evaluadas (`42–43`), ocurrieron `232` atrasos reales sobre `994` cuotas (`23.34 %`). Como el criterio del Top `20 %` solo permite marcar `199` contratos, el **techo máximo físicamente posible** de captura es `85.78 %` (`199 / 232`). Por ello, la **Efectividad sobre el máximo posible** mide qué porcentaje de esos `199` cupos de alerta aciertan un atraso real (frente a solo `23.34 %` al azar).

| Método estadístico simple                     | Efectividad sobre máximo posible (Top 20 %)   | Captura absoluta   |   AUC-ROC |   PR-AUC | Captura Top 20 % (Al día)   |   AUC (Al día) |
|:----------------------------------------------|:----------------------------------------------|:-------------------|----------:|---------:|:----------------------------|---------------:|
| 1. Lineal solo financiero (5 vars)            | 79.40 %                                       | 68.10 %            |    0.8982 |   0.7737 | 41.18 %                     |         0.6484 |
| 2. Lineal completo (Logística, 15 vars)       | 80.40 %                                       | 68.97 %            |    0.906  |   0.7811 | 44.12 %                     |         0.6754 |
| 3. No lineal estadístico (Splines, 15 vars)   | 80.90 %                                       | 69.40 %            |    0.9087 |   0.8096 | 44.12 %                     |         0.6888 |
| 4. Árbol de reglas simples (prof. 3)          | 77.89 %                                       | 66.81 %            |    0.8697 |   0.6763 | 38.24 %                     |         0.6545 |
| 5. Score estadístico ponderado (Spearman + U) | 78.39 %                                       | 67.24 %            |    0.9007 |   0.762  | 50.00 %                     |         0.6818 |

## Reglas extraídas del árbol simple (profundidad 3)
```text
|--- leasing_demora_media_primer_pago_dias <= 4.78
|   |--- leasing_demora_media_primer_pago_dias <= 0.45
|   |   |--- ruta_diferencia_km_ultima_semana_vs_mes <= -40.56
|   |   |   |--- class: 0
|   |   |--- ruta_diferencia_km_ultima_semana_vs_mes >  -40.56
|   |   |   |--- class: 0
|   |--- leasing_demora_media_primer_pago_dias >  0.45
|   |   |--- leasing_demora_media_primer_pago_dias <= 0.55
|   |   |   |--- class: 0
|   |   |--- leasing_demora_media_primer_pago_dias >  0.55
|   |   |   |--- class: 0
|--- leasing_demora_media_primer_pago_dias >  4.78
|   |--- leasing_demora_media_primer_pago_dias <= 6.29
|   |   |--- ruta_tiempo_zona_lima_norte_28d <= 0.08
|   |   |   |--- class: 0
|   |   |--- ruta_tiempo_zona_lima_norte_28d >  0.08
|   |   |   |--- class: 1
|   |--- leasing_demora_media_primer_pago_dias >  6.29
|   |   |--- taxeo_impulso_kilometraje_vispera_cuota <= 0.62
|   |   |   |--- class: 1
|   |   |--- taxeo_impulso_kilometraje_vispera_cuota >  0.62
|   |   |   |--- class: 1

```