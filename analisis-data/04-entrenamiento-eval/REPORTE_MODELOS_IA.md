# Comparación de modelos de IA frente al baseline financiero

- Entrenamiento: semanas `37–41` (`2487` cuotas).
- Validación cronológica ciega: semanas `42–43` (`994` cuotas, `595` al día).

## Resultados en validación cronológica
| Modelo                                          | Captura Top 20 %   | Precisión Top 20 %   |   AUC-ROC |   PR-AUC | Captura Top 20 % (Al día)   |   AUC (Al día) |
|:------------------------------------------------|:-------------------|:---------------------|----------:|---------:|:----------------------------|---------------:|
| 1. Baseline solo financiero (Logística)         | 69.83 %            | 81.41 %              |    0.9004 |   0.7743 | 38.24 %                     |         0.6524 |
| 2. Regresión Logística (Leasing + GPS + U)      | 67.67 %            | 78.89 %              |    0.9053 |   0.7835 | 47.06 %                     |         0.6748 |
| 3. Random Forest (Leasing + GPS + U)            | 69.83 %            | 81.41 %              |    0.9075 |   0.7963 | 44.12 %                     |         0.6869 |
| 4. HistGradientBoosting (Leasing + GPS + U)     | 67.67 %            | 78.89 %              |    0.9075 |   0.8016 | 55.88 %                     |         0.6993 |
| 5. Ensamble HGB + Logística (Leasing + GPS + U) | 67.67 %            | 78.89 %              |    0.9108 |   0.8057 | 55.88 %                     |         0.7055 |

## Top 15 variables por importancia en validación (permutación AUC)
| Variable                                  |   Importancia_AUC_media |      DE |
|:------------------------------------------|------------------------:|--------:|
| leasing_demora_media_primer_pago_dias     |                 0.19841 | 0.01769 |
| leasing_irregularidad_dias_pago           |                 0.02166 | 0.00519 |
| leasing_numero_cuota_contrato             |                 0.00165 | 0.00089 |
| ruta_variacion_movimiento_7d_vs_28d       |                 0.00132 | 0.00208 |
| taxeo_actividad_madrugada_28d             |                 0.00132 | 0.00071 |
| taxeo_porcentaje_manejo_madrugada_28d     |                 0.00101 | 0.00064 |
| riesgo_mora_por_bajo_recorrido            |                 0.00075 | 0.00206 |
| mecanica_voltaje_min_bateria_respaldo_28d |                 0.00067 | 0.00242 |
| taxeo_porcentaje_trafico_lento_28d        |                 0.00065 | 0.00042 |
| ruta_kilometraje_acumulado_28d            |                 0.00051 | 0.0008  |
| leasing_tasa_incumplimiento_previo        |                 0.00045 | 0.00039 |
| taxeo_predominio_madrugada_sobre_dia_28d  |                 0.00045 | 0.00036 |
| ruta_tiempo_zona_lima_centro_28d          |                 0.0003  | 0.00048 |
| ruta_ritmo_km_semanal_frente_a_mes        |                 0.0002  | 0.00036 |
| ruta_diferencia_km_ultima_semana_vs_mes   |                 0.0002  | 0.00035 |