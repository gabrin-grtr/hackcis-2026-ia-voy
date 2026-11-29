# 6. Hipótesis descartadas y señales sin relación estadística

Tan importante como hallar predictores válidos es descartar variables que no superan la corrección por múltiples comparaciones (`FDR < 0.05`) o cuyo efecto real es indistinguible del azar.

## Estadística descriptiva de hipótesis descartadas clave
| Variable                      |    n |   Media |     DE |   Mediana (Al día) |   Mediana (Atraso) |   Spearman frente a atraso >= 7d |   p (MW frente a atraso >= 7d) |
|:------------------------------|-----:|--------:|-------:|-------------------:|-------------------:|---------------------------------:|-------------------------------:|
| `h6b_bruscos_por_100km_28d`   | 3476 |  19.357 | 13.054 |             16.464 |             16.288 |                          -0.02   |                         0.238  |
| `h6b_overspeed_por_100km_28d` | 3476 |   0.424 |  2.173 |              0.051 |              0.043 |                          -0.0201 |                         0.237  |
| `h2_tiempo_ciego_7d`          | 3476 |   0.004 |  0.038 |              0     |              0     |                           0.0017 |                         0.922  |
| `h3_racha_detenido_28d`       | 3476 |   0.738 |  2.03  |              0     |              0     |                           0.0112 |                         0.51   |
| `h4_ratio_fds_vs_lab_28d`     | 3462 |   1.25  |  1.688 |              1.124 |              1.133 |                           0.024  |                         0.158  |
| `h7_salidas_lima_28d`         | 3476 |   0.09  |  0.538 |              0     |              0     |                           0.0221 |                         0.193  |
| `h8_celdas_unicas_med_28d`    | 3476 |  26.152 | 12.105 |             25.286 |             26.536 |                           0.0338 |                         0.0465 |

## Explicación operativa de los descartes

### Conducción brusca general y excesos de velocidad (`p_adj > 0.22`)
Acelerar, frenar o girar bruscamente durante el día no distingue entre conductores al día y morosos.

**Por qué no tiene relación con la mora**: en el tráfico diurno de Lima todos los taxistas deben esquivar obstáculos, cambiar de ruta y acelerar o frenar bruscamente para no quedarse atascados; por eso esas maniobras de día reflejan el entorno vial y solo encienden alarmas durante la noche, cuando las vías están libres y delatan agotamiento o descuido.

![Conducción brusca general sin relación](graficos/descartada_conduccion_brusca_general.png)

### Días sin transmisión GPS en la última semana (`tiempo ciego`)
Los cortes aislados de transmisión en `7` días no muestran relación significativa con el atraso por sí solos.

**Por qué no tiene relación con la mora**: la pérdida temporal de señal responde mayormente a zonas de baja cobertura celular del operador móvil y no a evasión del conductor, salvo cuando se acompaña de caída de voltaje en la batería principal.

![Tiempo ciego aislado sin relación](graficos/descartada_tiempo_ciego.png)

### Racha de días detenido con señal activa
Pasar `1` o `2` días consecutivos sin movimiento con el GPS transmitiendo normalmente tampoco separó el riesgo global de atraso.

**Por qué no tiene relación con la mora**: corresponde habitualmente a días de descanso programado o mantenimiento menor planificado, sin comprometer necesariamente el pago semanal si el conductor compensa en los días restantes.

![Racha detenido con señal activa sin relación](graficos/descartada_racha_detenido.png)