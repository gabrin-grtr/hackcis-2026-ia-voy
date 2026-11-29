# Reporte técnico de análisis exploratorio (Fase 1)

## 1. Auditoría e integridad de fuentes
- Cuotas históricas totales: `4473` (`3979` observables para objetivo).
- Contratos únicos en pagos: `498` | Unidades en GPS: `498` | Unidades cruzadas: `498`.
- Rango GPS procesado: `2026-09-01` a `2026-11-01` (`30378` días con cobertura).

## 2. Diagnóstico de ausencia y tratamiento de valores extremos
| variable                   |   na_total_pct |   na_con_senal_pct | mecanismo_probable             |
|:---------------------------|---------------:|-------------------:|:-------------------------------|
| senal_media_pct            |           1.02 |               0.38 | Ausencia estructural de sensor |
| horas_motor                |           1.02 |               0.39 | Ausencia estructural de sensor |
| km_recorridos              |           1.02 |               0.39 | Ausencia estructural de sensor |
| bateria_ext_min_v          |           1.02 |               0.38 | Ausencia estructural de sensor |
| fraccion_movimiento_sensor |           0.64 |               0    | Tiempo ciego (sin transmisión) |
| puntos_nocturnos_mov       |           0.64 |               0    | Tiempo ciego (sin transmisión) |
| fraccion_movimiento_vel    |           0.64 |               0    | Tiempo ciego (sin transmisión) |
| velocidad_p95              |           0.64 |               0    | Tiempo ciego (sin transmisión) |
| velocidad_max              |           0.64 |               0    | Tiempo ciego (sin transmisión) |
| velocidad_media            |           0.64 |               0    | Tiempo ciego (sin transmisión) |
| eventos_total              |           0    |               0    | Completa                       |
| puntos_gps                 |           0    |               0    | Completa                       |

| variable      |   anomalias_fisicas |   outliers_iqr |   outliers_mad_3_5 |   p995_winsor |
|:--------------|--------------------:|---------------:|-------------------:|--------------:|
| velocidad_max |                   2 |           2304 |               1694 |        135    |
| km_recorridos |                   1 |            236 |                 73 |        390.67 |
| horas_motor   |                   0 |              0 |                  0 |          0    |

## 3. Anatomía del objetivo (atraso >= 7 días)
- Tasa base observable (semanas 36–43): `20.53 %` (`3979` cuotas).
- Mora nueva: `343` | Mora recurrente: `474`.
- Tasa de atraso en cuotas fraccionadas: `85.34 %`.

|   semana_iso |   cuotas |   atrasos |   tasa_atraso_pct |   mora_nueva |   mora_recurrente |
|-------------:|---------:|----------:|------------------:|-------------:|------------------:|
|           36 |      498 |        91 |             18.27 |           91 |                 0 |
|           37 |      498 |        82 |             16.47 |           35 |                47 |
|           38 |      497 |        94 |             18.91 |           38 |                56 |
|           39 |      497 |       105 |             21.13 |           36 |                69 |
|           40 |      497 |       101 |             20.32 |           32 |                69 |
|           41 |      498 |       112 |             22.49 |           40 |                72 |
|           42 |      498 |       106 |             21.29 |           30 |                76 |
|           43 |      496 |       126 |             25.4  |           41 |                85 |

## 4. Estructura lineal, correlaciones y PCA
### Top 15 correlaciones frente al objetivo
| variable                       | tipo     |    n |   pearson_r |   spearman_rho |   kendall_tau |   p_spearman |    p_pearson |    p_kendall |
|:-------------------------------|:---------|-----:|------------:|---------------:|--------------:|-------------:|-------------:|-------------:|
| fin_dias_primer_pago_media     | Crudo    | 3400 |      0.6077 |         0.5199 |        0.4346 | 7.94933e-235 | 0            | 8.21276e-202 |
| fin_tasa_atraso_prev           | Crudo    | 3481 |      0.5657 |         0.5185 |        0.4874 | 6.63175e-239 | 1.00305e-293 | 1.69327e-205 |
| riesgo_cruzado_atraso_sobre_km | Derivado | 3458 |      0.287  |         0.3907 |        0.3191 | 1.61916e-126 | 1.44551e-66  | 8.49402e-117 |
| fin_dias_primer_pago_std       | Crudo    | 2893 |      0.3071 |         0.3489 |        0.2918 | 1.36124e-83  | 3.03419e-64  | 1.49684e-78  |
| gps_28d_ratio_nocturno         | Crudo    | 3477 |      0.1082 |         0.1373 |        0.1121 | 4.28197e-16  | 1.59204e-10  | 5.79562e-16  |
| fin_antiguedad_cuota           | Crudo    | 3481 |      0.1173 |         0.1347 |        0.1105 | 1.44765e-15  | 3.84019e-12  | 1.91638e-15  |
| gps_14d_ratio_nocturno         | Crudo    | 3475 |      0.1012 |         0.1261 |        0.1029 | 8.77971e-14  | 2.27637e-09  | 1.08672e-13  |
| fin_racha_fraccionada_2w       | Crudo    | 3481 |      0.1328 |         0.12   |        0.1194 | 1.24564e-12  | 3.6449e-15   | 1.48279e-12  |
| gps_7d_ratio_nocturno          | Crudo    | 3472 |      0.087  |         0.1084 |        0.0885 | 1.53053e-10  | 2.85683e-07  | 1.71603e-10  |
| gps_3d_ratio_nocturno          | Crudo    | 3466 |      0.0795 |         0.0905 |        0.074  | 9.42016e-08  | 2.77851e-06  | 9.94295e-08  |
| gps_28d_bat_ext_min            | Crudo    | 3463 |     -0.0867 |        -0.0695 |       -0.057  | 4.21654e-05  | 3.23951e-07  | 4.29125e-05  |
| gps_28d_pendiente_km           | Derivado | 3463 |     -0.053  |        -0.0692 |       -0.0565 | 4.54065e-05  | 0.00182344   | 4.61963e-05  |
| gps_28d_km_std                 | Crudo    | 3463 |      0.0755 |         0.0674 |        0.055  | 7.27306e-05  | 8.62262e-06  | 7.38515e-05  |
| delta_mov_7d_menos_28d         | Derivado | 3471 |     -0.069  |        -0.0642 |       -0.0524 | 0.000154638  | 4.75804e-05  | 0.000156566  |
| delta_km_7d_menos_28d          | Derivado | 3457 |     -0.0684 |        -0.0613 |       -0.0501 | 0.000310392  | 5.645e-05    | 0.000313528  |

### Top 15 cruces combinatorios (Crudo x Crudo, Derivado x Derivado, Crudo x Derivado)
| var_1                  | var_2                  | tipo_cruce          |   spearman_rho |
|:-----------------------|:-----------------------|:--------------------|---------------:|
| gps_3d_km_media        | gps_3d_km_total        | Crudo x Crudo       |         0.9986 |
| gps_7d_km_media        | gps_7d_km_total        | Crudo x Crudo       |         0.9974 |
| gps_14d_ratio_nocturno | gps_28d_ratio_nocturno | Crudo x Crudo       |         0.9702 |
| gps_14d_senal_media    | gps_28d_senal_media    | Crudo x Crudo       |         0.9663 |
| gps_14d_km_media       | gps_28d_km_media       | Crudo x Crudo       |         0.9655 |
| gps_14d_vel_media      | gps_28d_vel_media      | Crudo x Crudo       |         0.9606 |
| ratio_km_7d_vs_28d     | delta_km_7d_menos_28d  | Derivado x Derivado |         0.9596 |
| gps_14d_vel_max_p95    | gps_28d_vel_max_p95    | Crudo x Crudo       |         0.9589 |
| gps_14d_frac_mov       | gps_28d_frac_mov       | Crudo x Crudo       |         0.9549 |
| gps_7d_ratio_nocturno  | gps_14d_ratio_nocturno | Crudo x Crudo       |         0.9523 |
| gps_7d_km_media        | gps_14d_km_media       | Crudo x Crudo       |         0.9515 |
| gps_7d_km_total        | gps_14d_km_media       | Crudo x Crudo       |         0.9481 |
| gps_7d_senal_media     | gps_14d_senal_media    | Crudo x Crudo       |         0.9474 |
| gps_28d_vel_media      | gps_28d_vel_max_p95    | Crudo x Crudo       |         0.944  |
| gps_14d_eventos_dia    | gps_28d_eventos_dia    | Crudo x Crudo       |         0.9436 |

### Análisis de multicolinealidad (VIF)
| variable                       |   vif |   r2_multivariable |
|:-------------------------------|------:|-------------------:|
| gps_3d_km_media                | 97.72 |             0.9898 |
| gps_3d_km_total                | 84.8  |             0.9882 |
| gps_3d_vel_media               | 25.28 |             0.9604 |
| gps_3d_vel_max_p95             | 16.18 |             0.9382 |
| gps_3d_frac_mov                |  9.35 |             0.8931 |
| gps_3d_dias_detenido_senal_pct |  3.55 |             0.7186 |
| fin_tasa_atraso_prev           |  2.82 |             0.6449 |
| fin_dias_primer_pago_media     |  2.52 |             0.6027 |
| fin_dias_primer_pago_std       |  2.44 |             0.5905 |
| fin_intermitencia_cv           |  2.13 |             0.5294 |
| gps_3d_ratio_nocturno          |  1.33 |             0.2508 |
| gps_3d_km_std                  |  1.2  |             0.1652 |
| gps_3d_senal_media             |  1.18 |             0.1542 |
| gps_3d_eventos_dia             |  1.18 |             0.1528 |
| fin_cuotas_previas             |  1.12 |             0.1079 |

### PCA (varianza explicada acumulada): `[0.2597, 0.3888, 0.4737, 0.5293, 0.5774]`

## 5. Laboratorio de pruebas no lineales (aceptadas vs descartadas)
- Variables aceptadas: `22` | Descartadas: `48`.

### Pruebas aceptadas
| variable                       |   n_valido |     iv |     ks |   mutual_info |   dcor |         p_mw | estado   | motivo                               |    p_adj_fdr |
|:-------------------------------|-----------:|-------:|-------:|--------------:|-------:|-------------:|:---------|:-------------------------------------|-------------:|
| fin_dias_primer_pago_media     |       3400 | 2.5424 | 0.6381 |        0.1941 | 0.6341 | 8.21825e-202 | ACEPTADA | Supera umbral FDR y tamaño de efecto | 2.87639e-200 |
| fin_tasa_atraso_prev           |       3481 | 1.6162 | 0.5203 |        0.1369 | 0.5471 | 1.69465e-205 | ACEPTADA | Supera umbral FDR y tamaño de efecto | 1.18625e-203 |
| riesgo_cruzado_atraso_sobre_km |       3458 | 1.3598 | 0.5103 |        0.1089 | 0.4281 | 8.49811e-117 | ACEPTADA | Supera umbral FDR y tamaño de efecto | 1.98289e-115 |
| fin_dias_primer_pago_std       |       2893 | 0.9448 | 0.4205 |        0.0819 | 0.3793 | 1.49763e-78  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 2.62085e-77  |
| gps_28d_ratio_nocturno         |       3477 | 0.1741 | 0.1783 |        0.0242 | 0.1194 | 5.79661e-16  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 8.11525e-15  |
| fin_antiguedad_cuota           |       3481 | 0.1481 | 0.1636 |        0.0152 | 0.1631 | 1.9167e-15   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 2.23615e-14  |
| gps_14d_ratio_nocturno         |       3475 | 0.1313 | 0.1615 |        0.0136 | 0.1155 | 1.08689e-13  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 1.08689e-12  |
| delta_km_7d_menos_28d          |       3457 | 0.1016 | 0.1144 |        0.0187 | 0.1394 | 0.000313553  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.00146325   |
| gps_7d_ratio_nocturno          |       3472 | 0.0986 | 0.1419 |        0.0085 | 0.0841 | 1.71626e-10  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 1.33487e-09  |
| ratio_km_7d_vs_28d             |       3457 | 0.0684 | 0.0939 |        0.0045 | 0.1176 | 0.00112123   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.00436034   |
| gps_28d_km_std                 |       3463 | 0.0675 | 0.0715 |        0.0068 | 0.0465 | 7.38579e-05  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.000397697  |
| gps_28d_pendiente_km           |       3463 | 0.0674 | 0.1074 |        0.0071 | 0.0652 | 4.62005e-05  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.000269503  |
| gps_3d_ratio_nocturno          |       3466 | 0.0666 | 0.1084 |        0      | 0.0765 | 9.94409e-08  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 6.96086e-07  |
| delta_mov_7d_menos_28d         |       3471 | 0.0587 | 0.0859 |        0.0172 | 0.0537 | 0.000156579  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.000782895  |
| gps_28d_bat_ext_min            |       3463 | 0.0541 | 0.1045 |        0.0429 | 0.097  | 4.29163e-05  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.000269503  |
| gps_14d_bat_ext_min            |       3461 | 0.0363 | 0.0701 |        0.0057 | 0.0909 | 0.00193043   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.00675651   |
| gps_28d_km_total               |       3477 | 0.0361 | 0.0843 |        0      | 0.0404 | 0.00062714   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.00258234   |
| gps_7d_eventos_dia             |       3472 | 0.0311 | 0.059  |        0.0036 | 0.0653 | 0.00480686   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.0160229    |
| fin_cuotas_previas             |       3481 | 0.0254 | 0.0582 |        0      | 0.0526 | 0.000525721  | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.00230003   |
| gps_14d_km_std                 |       3461 | 0.0221 | 0.0557 |        0.0082 | 0.032  | 0.0128536    | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.03599      |
| gps_3d_eventos_dia             |       3466 | 0.0192 | 0.0539 |        0      | 0.0634 | 0.00594915   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 0.0189291    |
| fin_racha_fraccionada_2w       |       3481 | 0      | 0.0895 |        0.0044 | 0.0997 | 1.4832e-12   | ACEPTADA | Supera umbral FDR y tamaño de efecto | 1.2978e-11   |

### Pruebas descartadas (top 15 por IV)
| variable             |   n_valido |     iv |     ks |   mutual_info |   dcor |      p_mw | estado     | motivo                |   p_adj_fdr |
|:---------------------|-----------:|-------:|-------:|--------------:|-------:|----------:|:-----------|:----------------------|------------:|
| fin_intermitencia_cv |       2893 | 0.4024 | 0.1857 |        0.115  | 0.119  | 0.0315311 | DESCARTADA | Sin significancia FDR |   0.0842314 |
| gps_14d_pendiente_km |       3461 | 0.0625 | 0.077  |        0      | 0.0464 | 0.035819  | DESCARTADA | Sin significancia FDR |   0.0895474 |
| ratio_km_7d_vs_14d   |       3456 | 0.0623 | 0.067  |        0.0132 | 0.0603 | 0.0661267 | DESCARTADA | Sin significancia FDR |   0.154296  |
| gps_7d_km_total      |       3472 | 0.0502 | 0.0394 |        0.0067 | 0.0289 | 0.782305  | DESCARTADA | Sin significancia FDR |   0.960725  |
| gps_7d_km_media      |       3458 | 0.045  | 0.0439 |        0.0077 | 0.0361 | 0.889832  | DESCARTADA | Sin significancia FDR |   0.979025  |
| gps_7d_vel_media     |       3472 | 0.0383 | 0.0509 |        0      | 0.0373 | 0.917404  | DESCARTADA | Sin significancia FDR |   0.979025  |
| gps_3d_vel_max_p95   |       3466 | 0.0379 | 0.0494 |        0      | 0.0417 | 0.971093  | DESCARTADA | Sin significancia FDR |   0.979025  |
| gps_3d_senal_media   |       3452 | 0.0373 | 0.0412 |        0.0028 | 0.019  | 0.379512  | DESCARTADA | Sin significancia FDR |   0.590352  |
| gps_28d_km_media     |       3463 | 0.0332 | 0.0518 |        0      | 0.0339 | 0.1304    | DESCARTADA | Sin significancia FDR |   0.276607  |
| gps_14d_vel_max_p95  |       3475 | 0.0301 | 0.044  |        0      | 0.0562 | 0.59749   | DESCARTADA | Sin significancia FDR |   0.789138  |
| gps_3d_vel_media     |       3466 | 0.0291 | 0.0429 |        0.0003 | 0.0323 | 0.896091  | DESCARTADA | Sin significancia FDR |   0.979025  |
| gps_7d_senal_media   |       3458 | 0.0287 | 0.0402 |        0.0005 | 0.0483 | 0.255533  | DESCARTADA | Sin significancia FDR |   0.428953  |
| gps_7d_vel_max_p95   |       3472 | 0.0266 | 0.0435 |        0.0151 | 0.0424 | 0.946042  | DESCARTADA | Sin significancia FDR |   0.979025  |
| gps_14d_vel_media    |       3475 | 0.0264 | 0.0468 |        0.0045 | 0.0448 | 0.525873  | DESCARTADA | Sin significancia FDR |   0.736222  |
| gps_3d_km_std        |       3452 | 0.0262 | 0.0396 |        0      | 0.0434 | 0.979025  | DESCARTADA | Sin significancia FDR |   0.979025  |

### Reglas explícitas de interacción (árbol superficial)
```text
|--- fin_dias_primer_pago_media <= 4.15
|   |--- fin_dias_primer_pago_std <= 0.81
|   |   |--- delta_km_7d_menos_28d <= -21.70
|   |   |   |--- class: 0
|   |   |--- delta_km_7d_menos_28d >  -21.70
|   |   |   |--- class: 0
|   |--- fin_dias_primer_pago_std >  0.81
|   |   |--- fin_dias_primer_pago_media <= 0.18
|   |   |   |--- class: 0
|   |   |--- fin_dias_primer_pago_media >  0.18
|   |   |   |--- class: 0
|--- fin_dias_primer_pago_media >  4.15
|   |--- fin_tasa_atraso_prev <= 0.27
|   |   |--- fin_dias_primer_pago_std <= 0.81
|   |   |   |--- class: 0
|   |   |--- fin_dias_primer_pago_std >  0.81
|   |   |   |--- class: 1
|   |--- fin_tasa_atraso_prev >  0.27
|   |   |--- fin_dias_primer_pago_std <= 3.09
|   |   |   |--- class: 1
|   |   |--- fin_dias_primer_pago_std >  3.09
|   |   |   |--- class: 1

```

### Segmentación no supervisada (GMM)
|   cluster_gmm |   contratos_cuotas |   tasa_atraso_pct |   fin_dias_primer_pago_media_mediana |   fin_tasa_atraso_prev_mediana |   riesgo_cruzado_atraso_sobre_km_mediana |
|--------------:|-------------------:|------------------:|-------------------------------------:|-------------------------------:|-----------------------------------------:|
|             0 |               2398 |              9.34 |                             0.142857 |                       0        |                              0.000345679 |
|             1 |                872 |             42.55 |                             4        |                       0.285714 |                              0.00261194  |
|             2 |                 76 |             43.42 |                             3        |                       0.333333 |                              0.0221294   |
|             3 |                135 |             72.59 |                             7.5      |                       0.666667 |                              0.00795724  |

## 6. Visualizaciones generadas
- `analisis-data/01-eda-correlaciones/graficos/01_distribucion_outliers_km.png`
- `analisis-data/01-eda-correlaciones/graficos/02_clustermap_correlaciones.png`
- `analisis-data/01-eda-correlaciones/graficos/03_tasa_atraso_deciles_top_gps.png`
- `analisis-data/01-eda-correlaciones/graficos/04_contornos_riesgo_2d.png`
- `analisis-data/01-eda-correlaciones/graficos/05_pca_3d.png`