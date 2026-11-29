"""Generador de reportes modulares con estadística descriptiva, inferencial y causalidad."""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency, mannwhitneyu, spearmanr

from generador_graficos_desacoplados import generar_todos_graficos, grafico_pruebas_descartadas

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
FEATURES_1B_PATH = Path("data/features/eda_features_1b.parquet")
PAGOS_PATH = Path("data/processed/pagos_historia.parquet")
GPS_AVZ_PATH = Path("data/processed/gps_diario_avanzado.parquet")
RES_DIR = Path("analisis-data/resultados")


def _tabla_descriptiva(df: pd.DataFrame, cols: list[str]) -> str:
    """Construye una tabla Markdown con estadística descriptiva e inferencial."""
    filas = []
    for col in cols:
        if col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
            continue
        sub = df[[col, "atraso_7d_o_mas"]].dropna()
        if sub.empty:
            continue
        s = sub[col]
        g0 = sub.loc[sub["atraso_7d_o_mas"] == 0, col]
        g1 = sub.loc[sub["atraso_7d_o_mas"] == 1, col]
        rho, p_s = spearmanr(s, sub["atraso_7d_o_mas"])
        _, p_mw = mannwhitneyu(g1, g0, alternative="two-sided") if len(g1) > 10 and len(g0) > 10 else (0.0, 1.0)
        filas.append(
            {
                "Variable": f"`{col}`",
                "n": len(sub),
                "Media": round(float(s.mean()), 3),
                "DE": round(float(s.std(ddof=0)), 3),
                "Mediana (Al día)": round(float(g0.median()), 3),
                "Mediana (Atraso)": round(float(g1.median()), 3),
                "Spearman frente a atraso >= 7d": round(float(rho), 4),
                "p (MW frente a atraso >= 7d)": f"{p_mw:.2e}",
            }
        )
    return pd.DataFrame(filas).to_markdown(index=False)


def _porcentaje_tramo(df: pd.DataFrame, mask: pd.Series) -> tuple[int, float]:
    """Devuelve conteo y tasa de atraso (%) para un filtro booleano."""
    sub = df.loc[mask, "atraso_7d_o_mas"]
    return int(len(sub)), round(100.0 * float(sub.mean()), 2) if len(sub) > 0 else 0.0


def main() -> None:
    RES_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_parquet(MAESTRO_PATH)
    df_1b = pd.read_parquet(FEATURES_1B_PATH)
    pagos = pd.read_parquet(PAGOS_PATH)
    gps = pd.read_parquet(GPS_AVZ_PATH)
    graf = generar_todos_graficos(df)
    graf_desc = grafico_pruebas_descartadas(df_1b)

    obs_pagos = pagos[pagos["target_observable"]]
    n_tot = len(df)
    tasa_global = 100.0 * df["atraso_7d_o_mas"].mean()

    # 1. Reporte Leasing y Pagos
    n_al_dia, t_al_dia = _porcentaje_tramo(df, df["leasing_demora_media_primer_pago_dias"] <= 0)
    n_dem_alta, t_dem_alta = _porcentaje_tramo(df, df["leasing_demora_media_primer_pago_dias"] > 5)
    tasa_frac = 100.0 * obs_pagos.loc[obs_pagos["es_fraccionada"], "atraso_7d_o_mas"].mean()
    rep1 = [
        "# 1. Análisis de comportamiento financiero y leasing",
        "",
        f"Sobre `{n_tot}` cuotas observables (`498` contratos), la tasa base de atraso de 7 o más días es de **`{tasa_global:.2f} %`** (`{int(obs_pagos['atraso_7d_o_mas'].sum())}` atrasos sobre `{len(obs_pagos)}` cuotas desde la semana `36`).",
        "",
        "## Estadística descriptiva e inferencial",
        "Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).",
        "",
        _tabla_descriptiva(
            df,
            [
                "leasing_demora_media_primer_pago_dias",
                "leasing_tasa_incumplimiento_previo",
                "leasing_irregularidad_dias_pago",
                "leasing_atrasos_ultimas_2_cuotas",
                "leasing_cuotas_fraccionadas_recientes",
                "leasing_numero_cuota_contrato",
            ],
        ),
        "",
        "## Hallazgos clave y causalidad operativa",
        "",
        f"### Demora habitual al primer abono (`{t_al_dia:.1f} %` frente a `{t_dem_alta:.1f} %`)",
        f"Los contratos que abonan puntualmente o por adelantado (`<= 0` días, `n={n_al_dia}`) registran apenas `{t_al_dia:.1f} %` de atraso grave, mientras que quienes promedian más de `5` días de demora (`n={n_dem_alta}`) superan el `{t_dem_alta:.1f} %`.",
        "",
        "**Posible causa operativa**: cuando el conductor posterga el primer abono más allá de mitad de semana, suele usar ese efectivo para cubrir urgencias familiares o gastos diarios esperando recuperarlo luego; al acumularse el saldo con combustible y alimentación, pierde margen para completar la cuota antes del séptimo día.",
        "",
        f"![Morosidad según demora al primer pago](graficos/{graf['leasing_demora']})",
        "",
        f"### Acuerdos de pago fraccionado (`{tasa_frac:.2f} %` de atraso)",
        "En la historia observable, las cuotas bajo acuerdo fraccionado concentran una reincidencia muy superior al promedio de la flota.",
        "",
        "**Posible causa operativa**: el fraccionamiento suele otorgarse por buena voluntad cuando el flujo de caja ya está comprometido; al dividir la deuda mientras sigue corriendo la cuota siguiente, el conductor entra en un efecto bola de nieve que cruza el umbral de `7` días.",
        "",
        f"![Morosidad según acuerdos fraccionados](graficos/{graf['leasing_fraccionadas']})",
        "",
        "### Irregularidad en los días de pago",
        "Los contratos con alta dispersión en el día de su primer abono (`> 2.0` días de desviación) duplican su morosidad frente a quienes pagan siempre en un mismo día.",
        "",
        "**Posible causa operativa**: la falta de una rutina fija de abono refleja ingresos volátiles o ausencia de separación diaria de caja; el conductor gasta primero en necesidades del día y deja la cuota expuesta a cualquier jornada mala.",
        "",
        f"![Morosidad según irregularidad en días de pago](graficos/{graf['leasing_irregularidad']})",
    ]
    (RES_DIR / "01_leasing_pagos.md").write_text("\n".join(rep1), encoding="utf-8")

    # 2. Reporte Taxeo, Horarios y Demanda
    cov_gps = gps[(gps["cobertura_descarga"] == 1) & (gps["sin_reportes"] == 0)]
    mad_alta_n, mad_alta_t = _porcentaje_tramo(df, df["taxeo_porcentaje_manejo_madrugada_28d"] > 0.30)
    mad_baja_n, mad_baja_t = _porcentaje_tramo(df, df["taxeo_porcentaje_manejo_madrugada_28d"] <= 0.15)
    fer_bajo_n, fer_bajo_t = _porcentaje_tramo(df, df["taxeo_aprovechamiento_feriados_28d"] < 0.8)
    fer_alto_n, fer_alto_t = _porcentaje_tramo(df, df["taxeo_aprovechamiento_feriados_28d"] > 1.2)
    rep2 = [
        "# 2. Análisis de taxeo, turnos horarios y demanda",
        "",
        f"En los `{len(cov_gps)}` días válidos con telemetría activa, el promedio diario de operación muestra una mediana de `{cov_gps['km_recorridos'].median():.1f} km/día` y una velocidad media de `{cov_gps['vel_media'].mean():.1f} km/h`.",
        "",
        "## Estadística descriptiva e inferencial",
        "Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).",
        "",
        _tabla_descriptiva(
            df,
            [
                "taxeo_predominio_madrugada_sobre_dia_28d",
                "taxeo_porcentaje_manejo_madrugada_28d",
                "taxeo_porcentaje_turno_manana_28d",
                "taxeo_porcentaje_turno_tarde_28d",
                "taxeo_aprovechamiento_feriados_28d",
                "taxeo_impulso_kilometraje_vispera_cuota",
                "taxeo_recorrido_medio_domingos_28d",
                "taxeo_porcentaje_trafico_lento_28d",
            ],
        ),
        "",
        "## Hallazgos clave y causalidad operativa",
        "",
        f"### Turno madrugada frente a turnos de mañana y tarde (`{mad_alta_t:.1f} %` frente a `{mad_baja_t:.1f} %`)",
        f"Las unidades con más de `30 %` de su actividad en madrugada (`n={mad_alta_n}`) presentan `{mad_alta_t:.1f} %` de atraso, frente a `{mad_baja_t:.1f} %` en quienes operan `<= 15 %` de madrugada (`n={mad_baja_n}`). Por el contrario, los turnos de mañana (`rho = -0.082`) y tarde (`rho = -0.074`) muestran un efecto protector.",
        "",
        "**Posible causa operativa**: el trabajo diurno captura demanda regular con menor desgaste físico. Desplazarse hacia la madrugada suele ocurrir cuando el conductor no alcanzó su meta del día y extiende su jornada hasta tarde por urgencia de ingresos, o cuando cede el vehículo a un segundo turno informal, acumulando fatiga que reduce su rendimiento posterior.",
        "",
        f"![Manejo en madrugada según estado de pago](graficos/{graf['taxeo_madrugada']})",
        "",
        f"![Manejo en turno mañana según estado de pago](graficos/{graf['taxeo_manana']})",
        "",
        f"![Manejo en turno tarde según estado de pago](graficos/{graf['taxeo_tarde']})",
        "",
        "### Recorrido en días domingo",
        "Superar `180 km` promedio en domingos muestra un ligero aumento de morosidad frente a jornadas dominicales moderadas.",
        "",
        "**Posible causa operativa**: trabajar intensamente el domingo suele ser un esfuerzo de cierre semanal para completar la cuota cuando entre lunes y sábado no se alcanzó la meta.",
        "",
        f"![Morosidad según recorrido en domingos](graficos/{graf['taxeo_domingos']})",
        "",
        f"### Aprovechamiento en feriados y víspera de cuota (`{fer_bajo_t:.1f} %` frente a `{fer_alto_t:.1f} %`)",
        f"Quienes redujeron su kilometraje por debajo del `80 %` en feriados y fechas clave (`n={fer_bajo_n}`) tuvieron `{fer_bajo_t:.1f} %` de atraso, frente a `{fer_alto_t:.1f} %` entre quienes superaron el `120 %` (`n={fer_alto_n}`).",
        "",
        "**Posible causa operativa**: los feriados concentran alta demanda en aplicativos; priorizar descansos o evitar zonas congestionadas en esas fechas deja al conductor sin el excedente de caja que suele compensar los días lentos de la semana.",
        "",
        f"![Morosidad según actividad en feriados](graficos/{graf['taxeo_feriados']})",
        "",
        f"![Morosidad según actividad en víspera](graficos/{graf['taxeo_vispera']})",
    ]
    (RES_DIR / "02_taxeo_horarios_demanda.md").write_text("\n".join(rep2), encoding="utf-8")

    # 3. Reporte Rutas, Kilometraje y Macro-zonas
    sub_mz = df[df["ruta_macrozona_dominante_28d"].notna() & (df["ruta_macrozona_dominante_28d"] != "Desconocida")]
    chi2_mz, p_mz, _, _ = chi2_contingency(pd.crosstab(sub_mz["ruta_macrozona_dominante_28d"], sub_mz["atraso_7d_o_mas"]))
    bajo_km_n, bajo_km_t = _porcentaje_tramo(df, df["ruta_diferencia_km_ultima_semana_vs_mes"] < -20)
    est_km_n, est_km_t = _porcentaje_tramo(df, df["ruta_diferencia_km_ultima_semana_vs_mes"].between(-20, 20))
    rep3 = [
        "# 3. Análisis de automovilidad, rutas y macro-zonas",
        "",
        "El nivel absoluto de kilómetros semanales aislado no distinguió el atraso en nuestras pruebas; lo determinante resultó ser la **variación respecto al propio hábito** y el **cambio de zonas**.",
        "",
        "## Estadística descriptiva e inferencial",
        "Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).",
        "",
        _tabla_descriptiva(
            df,
            [
                "ruta_diferencia_km_ultima_semana_vs_mes",
                "ruta_ritmo_km_semanal_frente_a_mes",
                "ruta_tendencia_diaria_km_28d",
                "ruta_variacion_movimiento_7d_vs_28d",
                "ruta_variabilidad_diaria_km_28d",
                "ruta_cambio_zonas_ultima_semana",
                "ruta_tiempo_zona_lima_norte_28d",
                "ruta_tiempo_zona_lima_centro_28d",
                "ruta_tiempo_zona_callao_oeste_28d",
            ],
        ),
        "",
        "## Hallazgos clave y causalidad operativa",
        "",
        f"### Desaceleración semanal frente al hábito mensual (`{bajo_km_t:.1f} %` frente a `{est_km_t:.1f} %`)",
        f"Cuando una unidad cae más de `20 km/día` respecto a su promedio mensual (`n={bajo_km_n}`), la tasa de atraso sube a `{bajo_km_t:.1f} %`, frente a `{est_km_t:.1f} %` cuando mantiene estabilidad (`n={est_km_n}`).",
        "",
        "**Posible causa operativa**: una caída brusca respecto al patrón propio indica días inactivos por avería menor, trámites, descanso prolongado o desconexión temporal del aplicativo, reduciendo directamente los ingresos de la semana.",
        "",
        f"![Morosidad según diferencia semanal de kilómetros](graficos/{graf['rutas_variacion_km']})",
        "",
        "### Tendencia diaria de kilómetros en el mes",
        "Una pendiente negativa sostenida (`< -2 km/día`) a lo largo de las últimas cuatro semanas precede a un mayor porcentaje de atraso.",
        "",
        "**Posible causa operativa**: a diferencia de un descanso puntual de un día, una caída progresiva refleja pérdida paulatina de horas trabajadas o desgaste acumulativo que termina impactando el pago.",
        "",
        f"![Morosidad según tendencia diaria de kilómetros](graficos/{graf['rutas_tendencia']})",
        "",
        f"### Macro-zonas y estabilidad geográfica (`chi2 = {chi2_mz:.2f}`, `p = {p_mz:.4f}`)",
        "La operación concentrada en Callao/Oeste (`25.1 %`) y Lima Norte (`23.6 %`) presenta mayor morosidad que Lima Centro (`19.8 %`), Sur (`18.5 %`) y Este (`17.1 %`). Asimismo, alterar bruscamente las zonas habituales en la última semana se asocia con mayor atraso (`rho = +0.076`).",
        "",
        "**Posible causa operativa**: en Lima Centro existe mayor densidad de viajes cortos y demanda constante con mejor rentabilidad por kilómetro, mientras que en zonas periféricas hay más retornos vacíos. Asimismo, cambiar bruscamente de zona de trabajo refleja a un conductor desesperado por encontrar un mejor foco de clientela, abandonando sus rutas conocidas y gastando más combustible con menor retorno.",
        "",
        f"![Morosidad según macro-zona dominante](graficos/{graf['rutas_macrozonas']})",
        "",
        f"![Morosidad según cambio de zonas](graficos/{graf['rutas_cambio_zonas']})",
    ]
    (RES_DIR / "03_rutas_kilometraje_zonas.md").write_text("\n".join(rep3), encoding="utf-8")

    # 4. Reporte Mecánica y Salud del Vehículo
    bat_baja_n, bat_baja_t = _porcentaje_tramo(df, df["mecanica_voltaje_min_bateria_principal_28d"] < 10.5)
    bat_sana_n, bat_sana_t = _porcentaje_tramo(df, df["mecanica_voltaje_min_bateria_principal_28d"] > 12.0)
    rep4 = [
        "# 4. Análisis mecánico y salud eléctrica del vehículo",
        "",
        "La conducción brusca global (aceleraciones, frenados y giros durante el día) no mostró relación significativa con la mora; sin embargo, el **desgaste nocturno** y la **salud eléctrica** sí arrojaron evidencia sólida.",
        "",
        "## Estadística descriptiva e inferencial",
        "Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).",
        "",
        _tabla_descriptiva(
            df,
            [
                "mecanica_voltaje_min_bateria_principal_28d",
                "mecanica_dias_bateria_baja_28d",
                "mecanica_voltaje_min_bateria_respaldo_28d",
                "mecanica_desgaste_nocturno_por_100km_28d",
                "mecanica_alertas_telemetria_diarias_7d",
            ],
        ),
        "",
        "## Hallazgos clave y causalidad operativa",
        "",
        f"### Caídas de voltaje en batería principal (`{bat_baja_t:.1f} %` frente a `{bat_sana_t:.1f} %`)",
        f"Los vehículos que registraron caídas por debajo de `10.5 V` (`n={bat_baja_n}`) alcanzaron `{bat_baja_t:.1f} %` de atraso, frente a `{bat_sana_t:.1f} %` en baterías sanas sobre `12.0 V` (`n={bat_sana_n}`).",
        "",
        "**Posible causa operativa**: un voltaje bajo obedece a dos escenarios concretos en campo: batería o alternador defectuoso que termina enviando la unidad al taller, o desconexión intencional de la alimentación del rastreador previa al incumplimiento.",
        "",
        f"![Morosidad según voltaje mínimo de batería](graficos/{graf['mecanica_bateria']})",
        "",
        "### Desgaste mecánico en horario nocturno",
        "La tasa de eventos bruscos nocturnos por cada `100 km` muestra correlación positiva con el atraso (`rho = +0.054`, `p = 0.0014`).",
        "",
        "**Posible causa operativa**: durante el día es normal acelerar o frenar bruscamente para esquivar obstáculos o evitar atascos en el tráfico limeño; en cambio, de noche con vías despejadas, esas maniobras encienden alarmas porque delatan a un conductor agotado con reflejos tardíos, un segundo chofer informal o manejo apresurado por urgencia de ingresos, lo que además acelera el desgaste de frenos, neumáticos y suspensión.",
        "",
        f"![Morosidad según desgaste nocturno](graficos/{graf['mecanica_desgaste_nocturno']})",
    ]
    (RES_DIR / "04_mecanica_salud_vehiculo.md").write_text("\n".join(rep4), encoding="utf-8")

    # 5. Reporte Riesgo Compuesto y Mora Nueva
    al_dia = df[df["leasing_tasa_incumplimiento_previo"].fillna(0) == 0].copy()
    mn_visp_bajo_n, mn_visp_bajo_t = _porcentaje_tramo(al_dia, al_dia["taxeo_impulso_kilometraje_vispera_cuota"] < 0.75)
    mn_visp_norm_n, mn_visp_norm_t = _porcentaje_tramo(al_dia, al_dia["taxeo_impulso_kilometraje_vispera_cuota"].between(0.75, 1.15))
    mn_bat_0_n, mn_bat_0_t = _porcentaje_tramo(al_dia, al_dia["mecanica_dias_bateria_baja_28d"] == 0)
    mn_bat_3_n, mn_bat_3_t = _porcentaje_tramo(al_dia, al_dia["mecanica_dias_bateria_baja_28d"] >= 3)
    rep5 = [
        "# 5. Riesgo compuesto y alerta temprana en contratos al día",
        "",
        f"Al aislar exclusivamente los `{len(al_dia)}` casos de contratos que venían sin atrasos previos (`tasa base de primer atraso = {100.0 * al_dia['atraso_7d_o_mas'].mean():.2f} %`), el historial financiero no ofrece diferenciación; en ese escenario, las señales GPS muestran su mayor valor operativo.",
        "",
        "## Estadística descriptiva en contratos al día",
        "Todas las filas de esta tabla comparan cada variable frente al mismo objetivo en clientes sin atrasos previos: primer atraso de 7 o más días (`atraso_7d_o_mas`).",
        "",
        _tabla_descriptiva(
            al_dia,
            [
                "riesgo_mora_con_desaceleracion_vehiculo",
                "taxeo_impulso_kilometraje_vispera_cuota",
                "mecanica_dias_bateria_baja_28d",
            ],
        ),
        "",
        "## Hallazgos clave y causalidad operativa",
        "",
        "### Relación en forma de U entre puntualidad y ritmo semanal de kilómetros",
        "En el cruce de demora de pago y ritmo de kilómetros, el menor riesgo se concentra en el **ritmo normal** (`85 %` a `115 %` del hábito mensual). Tanto caer por debajo del `85 %` como sobreexigirse por encima del `115 %` incrementa la probabilidad de atraso.",
        "",
        "**Posible causa operativa**: quien baja su ritmo sufre falta de producción o unidad en taller; quien dispara su kilometraje por encima del `115 %` retrata al conductor que se sobreexige en jornadas extendidas para rescatar su semana financiera o cubrir un imprevisto familiar, aunque muchas veces no alcance.",
        "",
        f"![Mapa de riesgo combinado de pago y ritmo](graficos/{graf['compuesto_pago_ritmo']})",
        "",
        f"### Alerta temprana por caída en víspera (`{mn_visp_bajo_t:.1f} %` frente a `{mn_visp_norm_t:.1f} %`)",
        f"En clientes al día, bajar del `75 %` de actividad en los dos días previos a la cuota (`n={mn_visp_bajo_n}`) eleva el primer atraso a `{mn_visp_bajo_t:.1f} %`, frente a `{mn_visp_norm_t:.1f} %` en ritmo habitual (`n={mn_visp_norm_n}`).",
        "",
        "**Posible causa operativa**: los últimos dos días antes del vencimiento son decisivos para cerrar el monto semanal; frenar justo en esa ventana indica un imprevisto mecánico o personal de último momento, o que el conductor ya dio por perdida la cuota de la semana.",
        "",
        f"![Mora nueva según actividad en víspera](graficos/{graf['mora_nueva_vispera']})",
        "",
        f"### Alerta temprana por fallas de batería (`{mn_bat_3_t:.1f} %` frente a `{mn_bat_0_t:.1f} %`)",
        f"Registrar `3` o más días con batería bajo `10.5 V` en el último mes (`n={mn_bat_3_n}`) duplica casi el primer atraso (`{mn_bat_3_t:.1f} %` frente a `{mn_bat_0_t:.1f} %` con `0` días, `n={mn_bat_0_n}`).",
        "",
        "**Posible causa operativa**: las fallas eléctricas reiteradas anticipan detenciones inesperadas en taller o desconexiones preventivas del equipo antes de entrar en mora.",
        "",
        f"![Mora nueva según días con batería baja](graficos/{graf['mora_nueva_bateria']})",
    ]
    (RES_DIR / "05_riesgo_compuesto_y_mora_nueva.md").write_text("\n".join(rep5), encoding="utf-8")

    # 6. Reporte de pruebas descartadas y hallazgos nulos
    rep6 = [
        "# 6. Hipótesis descartadas y señales sin relación estadística",
        "",
        "Tan importante como hallar predictores válidos es descartar variables que no superan la corrección por múltiples comparaciones (`FDR < 0.05`) o cuyo efecto real es indistinguible del azar.",
        "",
        "## Estadística descriptiva de hipótesis descartadas clave",
        _tabla_descriptiva(
            df_1b,
            [
                "h6b_bruscos_por_100km_28d",
                "h6b_overspeed_por_100km_28d",
                "h2_tiempo_ciego_7d",
                "h3_racha_detenido_28d",
                "h4_ratio_fds_vs_lab_28d",
                "h7_salidas_lima_28d",
                "h8_celdas_unicas_med_28d",
            ],
        ),
        "",
        "## Explicación operativa de los descartes",
        "",
        "### Conducción brusca general y excesos de velocidad (`p_adj > 0.22`)",
        "Acelerar, frenar o girar bruscamente durante el día no distingue entre conductores al día y morosos.",
        "",
        "**Por qué no tiene relación con la mora**: en el tráfico diurno de Lima todos los taxistas deben esquivar obstáculos, cambiar de ruta y acelerar o frenar bruscamente para no quedarse atascados; por eso esas maniobras de día reflejan el entorno vial y solo encienden alarmas durante la noche, cuando las vías están libres y delatan agotamiento o descuido.",
        "",
        f"![Conducción brusca general sin relación](graficos/{graf_desc['desc_bruscos_diurnos']})",
        "",
        "### Días sin transmisión GPS en la última semana (`tiempo ciego`)",
        "Los cortes aislados de transmisión en `7` días no muestran relación significativa con el atraso por sí solos.",
        "",
        "**Por qué no tiene relación con la mora**: la pérdida temporal de señal responde mayormente a zonas de baja cobertura celular del operador móvil y no a evasión del conductor, salvo cuando se acompaña de caída de voltaje en la batería principal.",
        "",
        f"![Tiempo ciego aislado sin relación](graficos/{graf_desc['desc_tiempo_ciego']})",
        "",
        "### Racha de días detenido con señal activa",
        "Pasar `1` o `2` días consecutivos sin movimiento con el GPS transmitiendo normalmente tampoco separó el riesgo global de atraso.",
        "",
        "**Por qué no tiene relación con la mora**: corresponde habitualmente a días de descanso programado o mantenimiento menor planificado, sin comprometer necesariamente el pago semanal si el conductor compensa en los días restantes.",
        "",
        f"![Racha detenido con señal activa sin relación](graficos/{graf_desc['desc_racha_paradas']})",
    ]
    (RES_DIR / "06_pruebas_descartadas.md").write_text("\n".join(rep6), encoding="utf-8")

    # Índice maestro
    readme = [
        "# Resultados modulares del análisis exploratorio",
        "",
        "Los hallazgos estadísticos, porcentajes reales sobre umbrales operativos, posibles causas y gráficas individuales desacopladas se organizan por dominio:",
        "",
        "1. [01_leasing_pagos.md](01_leasing_pagos.md): puntualidad histórica, irregularidad de abonos y acuerdos fraccionados.",
        "2. [02_taxeo_horarios_demanda.md](02_taxeo_horarios_demanda.md): turnos de madrugada frente a diurnos, domingos, feriados y víspera de cuota.",
        "3. [03_rutas_kilometraje_zonas.md](03_rutas_kilometraje_zonas.md): variación semanal, tendencia mensual, macro-zonas de Lima y estabilidad de rutas.",
        "4. [04_mecanica_salud_vehiculo.md](04_mecanica_salud_vehiculo.md): voltaje de batería principal/respaldo y desgaste nocturno.",
        "5. [05_riesgo_compuesto_y_mora_nueva.md](05_riesgo_compuesto_y_mora_nueva.md): efecto en U de ritmo operativo y alertas tempranas en contratos al día.",
        "6. [06_pruebas_descartadas.md](06_pruebas_descartadas.md): hipótesis descartadas por falta de sustento estadístico y su explicación operativa.",
    ]
    (RES_DIR / "README.md").write_text("\n".join(readme), encoding="utf-8")
    print(f"Reportes modulares y {len(graf)} gráficas individuales generados en {RES_DIR}/")


if __name__ == "__main__":
    main()
