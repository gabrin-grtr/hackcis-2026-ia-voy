# Reporte de hipótesis ampliadas (Fase 1B: H1–H16)

- Muestra global observable: `3481` cuotas (`20.86 %` tasa de atraso).
- Subconjunto mora nueva (`fin_tasa_atraso_prev == 0`): `2543` cuotas (`9.28 %` tasa de atraso).
- Resumen global H1–H16: **`19` variables aceptadas** y **`33` descartadas**.

## 1. Variables aceptadas en muestra global (FDR < 0.05 y efecto válido)
| variable                        |    n |   spearman_rho |     iv |     ks |     mi |         p_mw | estado   | motivo                                       |    p_adj_fdr |
|:--------------------------------|-----:|---------------:|-------:|-------:|-------:|-------------:|:---------|:---------------------------------------------|-------------:|
| h16_atraso_x_caida_km           | 3462 |         0.3799 | 1.4179 | 0.4823 | 0.1251 | 1.27861e-110 | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 6.64877e-109 |
| h1_ratio_madrugada_vs_dia_28d   | 3476 |         0.1286 | 0.1727 | 0.1685 | 0.0208 | 3.41223e-14  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 5.91453e-13  |
| h1_share_madrugada_28d          | 3476 |         0.1313 | 0.1524 | 0.1521 | 0.0157 | 1.0066e-14   | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 2.61716e-13  |
| h10_lenta_pico_x_nocturno       | 3475 |         0.1068 | 0.1382 | 0.1369 | 0.0197 | 3.09808e-10  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 4.0275e-09   |
| h1_mov_madrugada_28d            | 3476 |         0.1021 | 0.1289 | 0.1719 | 0.0054 | 1.77878e-09  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 1.84994e-08  |
| h1_share_manana_28d             | 3476 |        -0.0821 | 0.126  | 0.1227 | 0.0016 | 1.30666e-06  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 9.70663e-06  |
| h5_aprov_feriados_eventos       | 1168 |        -0.0812 | 0.0952 | 0.1212 | 0.0154 | 0.00553179   | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.0169208    |
| h8_share_mz_Norte_28d           | 3476 |         0.0736 | 0.0815 | 0.1148 | 0.0162 | 1.44955e-05  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 7.53768e-05  |
| h1_share_tarde_28d              | 3476 |        -0.0742 | 0.0772 | 0.1263 | 0.0001 | 1.22081e-05  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 7.0536e-05   |
| h8_share_mz_Centro_28d          | 3476 |        -0.0565 | 0.0589 | 0.0902 | 0.0057 | 0.000872819  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.0032419    |
| h4_km_dom_28d                   | 3459 |         0.0581 | 0.0583 | 0.0932 | 0.0024 | 0.000633183  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.00274379   |
| h11_js_cambio_zona_7d_vs_28d    | 3476 |         0.076  | 0.0566 | 0.098  | 0      | 7.3857e-06   | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 4.8007e-05   |
| h2_bat_ext_min_28d              | 3462 |        -0.0687 | 0.0517 | 0.1034 | 0.0425 | 5.31334e-05  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.000251176  |
| h2_bat_int_min_28d              | 3462 |        -0.0573 | 0.0439 | 0.0984 | 0.0252 | 0.000742419  | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.00296967   |
| h6a_frac_vel_lenta_28d          | 3476 |        -0.05   | 0.0435 | 0.0811 | 0.0033 | 0.00321803   | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.0104586    |
| h12_mal_uso_noche_por_100km_28d | 3476 |         0.0543 | 0.0364 | 0.0821 | 0.0006 | 0.00136876   | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.00474502   |
| h15_ratio_km_vispera            | 3454 |        -0.0433 | 0.0297 | 0.0721 | 0.0011 | 0.0109398    | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.0316039    |
| h8_share_mz_Oeste_Callao_28d    | 3476 |         0.0421 | 0.0262 | 0.069  | 0.0197 | 0.0131276    | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 0.0359282    |
| h2_dias_bat_baja_10_5v_28d      | 3476 |         0.0833 | 0.0256 | 0.0808 | 0      | 9.0361e-07   | ACEPTADA | Significancia FDR y tamaño de efecto válidos | 7.83129e-06  |

## 2. Variables descartadas en muestra global (top 20 por IV)
| variable                    |    n |   spearman_rho |     iv |     ks |     mi |      p_mw | estado     | motivo        |   p_adj_fdr |
|:----------------------------|-----:|---------------:|-------:|-------:|-------:|----------:|:-----------|:--------------|------------:|
| h6b_bruscos_por_100km_28d   | 3476 |        -0.02   | 0.0632 | 0.072  | 0.0093 | 0.23792   | DESCARTADA | No supera FDR |    0.374904 |
| h6b_bruscos_por_100km_7d    | 3476 |        -0.0267 | 0.0614 | 0.083  | 0.0107 | 0.116076  | DESCARTADA | No supera FDR |    0.224185 |
| h4_km_jue_28d               | 3461 |         0.0123 | 0.0585 | 0.0445 | 0.0076 | 0.470912  | DESCARTADA | No supera FDR |    0.569474 |
| h1_mov_manana_28d           | 3476 |        -0.0322 | 0.0402 | 0.0577 | 0.0017 | 0.0578828 | DESCARTADA | No supera FDR |    0.143329 |
| h4_km_mar_28d               | 3461 |         0.0279 | 0.0394 | 0.0563 | 0.0057 | 0.100344  | DESCARTADA | No supera FDR |    0.217413 |
| h1_mov_noche_28d            | 3474 |         0.0149 | 0.0378 | 0.043  | 0.0039 | 0.380865  | DESCARTADA | No supera FDR |    0.521184 |
| h4_km_mie_28d               | 3461 |         0.0284 | 0.036  | 0.0567 | 0.0076 | 0.0951192 | DESCARTADA | No supera FDR |    0.215052 |
| h1_share_noche_28d          | 3476 |         0.011  | 0.0347 | 0.0515 | 0.0067 | 0.515886  | DESCARTADA | No supera FDR |    0.583175 |
| h8_share_mz_Sur_28d         | 3476 |        -0.0125 | 0.0335 | 0.0432 | 0.0198 | 0.462912  | DESCARTADA | No supera FDR |    0.569474 |
| h1_mov_tarde_28d            | 3476 |        -0.0135 | 0.0299 | 0.0491 | 0      | 0.426382  | DESCARTADA | No supera FDR |    0.554297 |
| h8_share_mz_Este_28d        | 3476 |        -0.0166 | 0.0293 | 0.049  | 0.0079 | 0.327508  | DESCARTADA | No supera FDR |    0.475683 |
| h4_km_vie_28d               | 3461 |         0.0275 | 0.0293 | 0.0392 | 0      | 0.105236  | DESCARTADA | No supera FDR |    0.218891 |
| h4_km_lun_28d               | 3434 |         0.0113 | 0.0287 | 0.0348 | 0.01   | 0.509334  | DESCARTADA | No supera FDR |    0.583175 |
| h4_km_sab_28d               | 3461 |         0.0061 | 0.0276 | 0.0517 | 0.009  | 0.71982   | DESCARTADA | No supera FDR |    0.779805 |
| h8_celdas_unicas_med_28d    | 3476 |         0.0338 | 0.0269 | 0.0631 | 0      | 0.0465367 | DESCARTADA | No supera FDR |    0.120995 |
| h3_racha_detenido_28d       | 3476 |         0.0112 | 0.0252 | 0.0451 | 0.0055 | 0.51038   | DESCARTADA | No supera FDR |    0.583175 |
| h6b_overspeed_por_100km_28d | 3476 |        -0.0201 | 0.0248 | 0.0458 | 0      | 0.237138  | DESCARTADA | No supera FDR |    0.374904 |
| h10_parada_x_bat_baja       | 3476 |         0.0139 | 0.0226 | 0.0543 | 0.0069 | 0.411907  | DESCARTADA | No supera FDR |    0.54921  |
| h6b_frac_vel_alta90_28d     | 3476 |         0.0162 | 0.0217 | 0.0413 | 0      | 0.338467  | DESCARTADA | No supera FDR |    0.475683 |
| h4_ratio_fds_vs_lab_28d     | 3462 |         0.024  | 0.0206 | 0.0392 | 0      | 0.158399  | DESCARTADA | No supera FDR |    0.284026 |

## 3. H8 — Prueba directa de macro-zona dominante frente a morosidad
- Prueba Chi-cuadrado: `chi2 = 14.05`, `dof = 5`, `p = 0.0153`.

| macrozona_dom_28d   |   cuotas |   atrasos |   tasa_atraso_pct |   vel_media |
|:--------------------|---------:|----------:|------------------:|------------:|
| Fuera_Lima          |       21 |         6 |             28.57 |    0.255484 |
| Oeste_Callao        |      557 |       140 |             25.13 |    0.363708 |
| Norte               |      492 |       116 |             23.58 |    0.431905 |
| Centro              |     1616 |       320 |             19.8  |    0.365004 |
| Sur                 |      579 |       107 |             18.48 |    0.386758 |
| Este                |      211 |        36 |             17.06 |    0.371759 |

## 4. H6B y cruces operativos (mal uso frente a detenciones, batería y zonas)
| var_origen                      | var_destino            |    n |   spearman_rho |       p_val | asociacion             |
|:--------------------------------|:-----------------------|-----:|---------------:|------------:|:-----------------------|
| h6b_bruscos_por_100km_28d       | h3_dias_detenido_28d   | 3476 |        -0.0309 | 0.0685609   | No significativa       |
| h6b_bruscos_por_100km_28d       | h2_bat_ext_min_28d     | 3462 |         0.0203 | 0.232957    | No significativa       |
| h6b_overspeed_por_100km_28d     | h3_dias_detenido_28d   | 3476 |        -0.0838 | 7.4255e-07  | Significativa (p<0.05) |
| h12_mal_uso_noche_por_100km_28d | h3_racha_detenido_28d  | 3476 |        -0.0901 | 1.0198e-07  | Significativa (p<0.05) |
| h6a_frac_lenta_pico_28d         | h3_stop_hrs_dia_7d     | 3475 |         0.2466 | 2.70948e-49 | Significativa (p<0.05) |
| h8_celdas_unicas_med_28d        | h1_share_madrugada_28d | 3476 |        -0.0248 | 0.143768    | No significativa       |

## 5. H9 — Señales válidas exclusivamente en mora nueva (clientes al día)
- Variables aceptadas en mora nueva: `3`.
| variable                   |    n |   spearman_rho |     iv |     ks |     mi |        p_mw | estado   | motivo                                       |   p_adj_fdr |
|:---------------------------|-----:|---------------:|-------:|-------:|-------:|------------:|:---------|:---------------------------------------------|------------:|
| h16_atraso_x_caida_km      | 2529 |         0.0732 | 0.1905 | 0.1548 | 0.0077 | 0.000235033 | ACEPTADA | Significancia FDR y tamaño de efecto válidos |  0.00634623 |
| h15_ratio_km_vispera       | 2525 |        -0.073  | 0.0991 | 0.1321 | 0.0082 | 0.000244086 | ACEPTADA | Significancia FDR y tamaño de efecto válidos |  0.00634623 |
| h2_dias_bat_baja_10_5v_28d | 2539 |         0.0636 | 0.0132 | 0.0877 | 0.0048 | 0.00135298  | ACEPTADA | Significancia FDR y tamaño de efecto válidos |  0.0234517  |