"""Generador de gráficas individuales desacopladas por dominio y señal."""

from __future__ import annotations

from pathlib import Path
import textwrap
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

GRAF_DIR = Path("analisis-data/resultados/graficos")


def _init_style() -> None:
    sns.set_theme(style="whitegrid", context="notebook")
    GRAF_DIR.mkdir(parents=True, exist_ok=True)


def grafico_barras_tramos(
    df: pd.DataFrame,
    col: str,
    bins: list[float],
    labels: list[str],
    titulo: str,
    xlabel: str,
    ylabel: str,
    filename: str,
    palette: str = "RdYlBu_r",
) -> str:
    """Genera una gráfica de barras individual por tramos con tasa base."""
    sub = df[[col, "atraso_7d_o_mas"]].dropna().copy()
    sub["tramo"] = pd.cut(sub[col], bins=bins, labels=labels)
    agg = sub.groupby("tramo", observed=True)["atraso_7d_o_mas"].agg(["count", "mean"]).reset_index()
    agg["pct"] = agg["mean"] * 100.0
    tasa_base = df["atraso_7d_o_mas"].mean() * 100.0

    colores = sns.color_palette(palette, n_colors=len(agg))
    x_pos = np.arange(len(agg))

    fig, ax = plt.subplots(figsize=(8.4, 4.8))
    ax.bar(x_pos, agg["pct"], width=0.56, color=colores, edgecolor="#333333", linewidth=0.5, zorder=2)
    ax.axhline(tasa_base, color="#333333", linestyle="--", linewidth=1.2, zorder=3, label=f"Promedio ({tasa_base:.1f} %)")

    y_top = max(float(agg["pct"].max()), tasa_base)
    offset = max(y_top * 0.03, 0.8)
    for i, r in enumerate(agg.itertuples()):
        ax.text(
            i,
            r.pct + offset,
            f"{r.pct:.1f} %\n(n={r.count})",
            ha="center",
            va="bottom",
            fontsize=9,
            zorder=4,
            bbox=dict(facecolor="white", alpha=0.85, edgecolor="none", pad=1.2),
        )

    etiquetas = [textwrap.fill(str(t), width=16) for t in agg["tramo"]]
    ax.set_xticks(x_pos)
    ax.set_xticklabels(etiquetas, fontsize=9.5)
    ax.set_ylim(0, y_top * 1.28 + 3.0)
    ax.set_title(titulo, pad=18)
    ax.set_xlabel(xlabel, labelpad=8)
    ax.set_ylabel(ylabel)
    ax.legend(loc="upper right", bbox_to_anchor=(1.0, 1.09), frameon=False, fontsize=9)
    out = GRAF_DIR / filename
    fig.tight_layout()
    fig.savefig(out, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return filename


def grafico_distribucion_estado(
    df: pd.DataFrame,
    col: str,
    titulo: str,
    ylabel: str,
    filename: str,
) -> str:
    """Genera una gráfica individual comparando distribución entre ambos estados."""
    sub = df[[col, "atraso_7d_o_mas"]].dropna().copy()
    sub[col] = sub[col].clip(upper=sub[col].quantile(0.99))
    sub["Estado"] = sub["atraso_7d_o_mas"].map({0: "Al día", 1: "Atraso >= 7 días"})
    sub["grupo"] = "Flota"

    fig, ax = plt.subplots(figsize=(6.8, 4.5))
    sns.violinplot(
        data=sub,
        x="grupo",
        y=col,
        hue="Estado",
        split=True,
        inner="quartile",
        palette={"Al día": "#4c72b0", "Atraso >= 7 días": "#dd8452"},
        ax=ax,
    )
    ax.set_title(titulo)
    ax.set_xlabel("")
    ax.set_xticks([])
    ax.set_ylabel(ylabel)
    ax.legend(title="Estado de cuota", loc="upper right", fontsize=8.5)
    out = GRAF_DIR / filename
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return filename


def grafico_macrozonas(df: pd.DataFrame, filename: str = "rutas_macrozonas.png") -> str:
    """Gráfica de barras de morosidad por macro-zona dominante."""
    sub = df[df["ruta_macrozona_dominante_28d"].notna() & (df["ruta_macrozona_dominante_28d"] != "Desconocida")]
    agg = (
        sub.groupby("ruta_macrozona_dominante_28d")["atraso_7d_o_mas"]
        .agg(["count", "mean"])
        .reset_index()
        .sort_values("mean", ascending=False)
    )
    agg["pct"] = agg["mean"] * 100.0
    tasa_base = df["atraso_7d_o_mas"].mean() * 100.0

    colores = sns.color_palette("YlOrRd_r", n_colors=len(agg))
    x_pos = np.arange(len(agg))

    fig, ax = plt.subplots(figsize=(8.6, 4.8))
    ax.bar(x_pos, agg["pct"], width=0.58, color=colores, edgecolor="#333333", linewidth=0.5, zorder=2)
    ax.axhline(tasa_base, color="#333333", linestyle="--", linewidth=1.2, zorder=3, label=f"Promedio flota ({tasa_base:.1f} %)")
    for i, r in enumerate(agg.itertuples()):
        ax.text(
            i,
            r.pct + 0.8,
            f"{r.pct:.1f} %\n(n={r.count})",
            ha="center",
            va="bottom",
            fontsize=9,
            zorder=4,
            bbox=dict(facecolor="white", alpha=0.85, edgecolor="none", pad=1.2),
        )
    ax.set_xticks(x_pos)
    ax.set_xticklabels(agg["ruta_macrozona_dominante_28d"], fontsize=9.5)
    ax.set_ylim(0, agg["pct"].max() * 1.25 + 2.0)
    ax.set_title("Morosidad según macro-zona principal de operación", pad=18)
    ax.set_xlabel("Macro-zona dominante (28 días)", labelpad=8)
    ax.set_ylabel("Tasa de atraso >= 7 días (%)")
    ax.legend(loc="upper right", bbox_to_anchor=(1.0, 1.09), frameon=False, fontsize=9)
    out = GRAF_DIR / filename
    fig.tight_layout()
    fig.savefig(out, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return filename


def grafico_heatmap_bivariado(
    df: pd.DataFrame,
    col_y: str,
    bins_y: list[float],
    labels_y: list[str],
    col_x: str,
    bins_x: list[float],
    labels_x: list[str],
    titulo: str,
    ylabel: str,
    xlabel: str,
    filename: str,
    vmin: float = 0.0,
    vmax: float = 80.0,
) -> str:
    """Genera un mapa de calor individual de tasa de atraso sobre dos variables."""
    sub = df[[col_y, col_x, "atraso_7d_o_mas"]].dropna().copy()
    sub["gy"] = pd.cut(sub[col_y], bins=bins_y, labels=labels_y)
    sub["gx"] = pd.cut(sub[col_x], bins=bins_x, labels=labels_x)
    piv = sub.pivot_table(index="gy", columns="gx", values="atraso_7d_o_mas", aggfunc="mean", observed=True) * 100.0
    cnt = sub.pivot_table(index="gy", columns="gx", values="atraso_7d_o_mas", aggfunc="count", observed=True)
    annot = piv.round(1).astype(str) + " %\n(n=" + cnt.fillna(0).astype(int).astype(str) + ")"

    fig, ax = plt.subplots(figsize=(7.8, 4.8))
    sns.heatmap(piv, annot=annot, fmt="", cmap="YlOrRd", vmin=vmin, vmax=vmax, cbar_kws={"label": "Atraso >= 7d (%)"}, ax=ax)
    ax.set_title(titulo)
    ax.set_ylabel(ylabel)
    ax.set_xlabel(xlabel)
    out = GRAF_DIR / filename
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return filename


def generar_todos_graficos(df: pd.DataFrame) -> dict[str, str]:
    """Genera el conjunto completo de gráficas individuales desacopladas."""
    _init_style()
    rutas = {}

    # 1. Leasing
    rutas["leasing_demora"] = grafico_barras_tramos(
        df,
        "leasing_demora_media_primer_pago_dias",
        [-1e9, 0.0, 2.0, 5.0, 1e9],
        ["Al día (<= 0 d)", "Demora leve (1–2 d)", "Demora media (3–5 d)", "Demora alta (> 5 d)"],
        "Morosidad según demora promedio al primer pago",
        "Demora promedio histórica (días)",
        "Tasa de atraso >= 7 días (%)",
        "leasing_demora_primer_pago.png",
    )
    rutas["leasing_fraccionadas"] = grafico_barras_tramos(
        df,
        "leasing_cuotas_fraccionadas_recientes",
        [-1e9, 0.5, 1.5, 1e9],
        ["Sin acuerdo reciente", "1 cuota fraccionada", "2 cuotas fraccionadas"],
        "Morosidad según acuerdos fraccionados recientes",
        "Cuotas fraccionadas en las últimas 2 semanas",
        "Tasa de atraso >= 7 días (%)",
        "leasing_fraccionadas.png",
    )

    rutas["leasing_irregularidad"] = grafico_barras_tramos(
        df,
        "leasing_irregularidad_dias_pago",
        [-1e9, 0.5, 2.0, 1e9],
        ["Muy constante (<= 0.5 d)", "Moderada (0.5–2.0 d)", "Errática (> 2.0 d)"],
        "Morosidad según irregularidad en los días de abono",
        "Desviación estándar histórica en días de pago",
        "Tasa de atraso >= 7 días (%)",
        "leasing_irregularidad_pago.png",
    )

    # 2. Taxeo y horarios
    rutas["taxeo_madrugada"] = grafico_distribucion_estado(
        df,
        "taxeo_porcentaje_manejo_madrugada_28d",
        "Porcentaje de manejo en madrugada según estado de pago",
        "Porcentaje de puntos entre 22:00 y 05:59",
        "taxeo_madrugada_distribucion.png",
    )
    rutas["taxeo_manana"] = grafico_distribucion_estado(
        df,
        "taxeo_porcentaje_turno_manana_28d",
        "Porcentaje de manejo en turno mañana según estado de pago",
        "Porcentaje de puntos entre 06:00 y 11:59",
        "taxeo_manana_distribucion.png",
    )
    rutas["taxeo_tarde"] = grafico_distribucion_estado(
        df,
        "taxeo_porcentaje_turno_tarde_28d",
        "Porcentaje de manejo en turno tarde según estado de pago",
        "Porcentaje de puntos entre 12:00 y 17:59",
        "taxeo_tarde_distribucion.png",
    )
    rutas["taxeo_domingos"] = grafico_barras_tramos(
        df,
        "taxeo_recorrido_medio_domingos_28d",
        [-1e9, 80.0, 180.0, 1e9],
        ["Poco recorrido (< 80 km)", "Normal (80–180 km)", "Alto recorrido (> 180 km)"],
        "Morosidad según kilometraje promedio en días domingo",
        "Kilómetros promedio recorridos los domingos",
        "Tasa de atraso >= 7 días (%)",
        "taxeo_domingos_km.png",
    )
    rutas["taxeo_feriados"] = grafico_barras_tramos(
        df,
        "taxeo_aprovechamiento_feriados_28d",
        [-1e9, 0.8, 1.2, 1e9],
        ["Trabajó menos (< 80 %)", "Ritmo normal (80 %–120 %)", "Aprovechó pico (> 120 %)"],
        "Morosidad según actividad en feriados frente al ritmo propio",
        "Índice de kilometraje en feriados",
        "Tasa de atraso >= 7 días (%)",
        "taxeo_feriados_tramos.png",
        palette="RdYlGn",
    )
    rutas["taxeo_vispera"] = grafico_barras_tramos(
        df,
        "taxeo_impulso_kilometraje_vispera_cuota",
        [-1e9, 0.75, 1.15, 1e9],
        ["Trabajó poco (< 75 %)", "Ritmo habitual (75 %–115 %)", "Aceleró al cierre (> 115 %)"],
        "Morosidad según actividad en la víspera de la cuota (t-2 y t-1)",
        "Razón de kilometraje en víspera sobre promedio mensual",
        "Tasa de atraso >= 7 días (%)",
        "taxeo_vispera_tramos.png",
    )

    # 3. Rutas y automovilidad
    rutas["rutas_variacion_km"] = grafico_barras_tramos(
        df,
        "ruta_diferencia_km_ultima_semana_vs_mes",
        [-1e9, -20.0, 0.0, 20.0, 1e9],
        ["Bajó fuerte (< -20)", "Bajó leve (-20 a 0)", "Estable / subió (0 a +20)", "Subió fuerte (> +20)"],
        "Morosidad según diferencia semanal de kilómetros frente al mes",
        "Diferencia diaria de kilómetros (km/día)",
        "Tasa de atraso >= 7 días (%)",
        "rutas_diferencia_km.png",
    )
    rutas["rutas_cambio_zonas"] = grafico_barras_tramos(
        df,
        "ruta_cambio_zonas_ultima_semana",
        [-1e9, 0.05, 0.12, 1e9],
        ["Mismas rutas habituales", "Cambio moderado", "Cambio fuerte de zonas"],
        "Morosidad según estabilidad geográfica de rutas",
        "Divergencia semanal de zonas (0 = idéntica al mes)",
        "Tasa de atraso >= 7 días (%)",
        "rutas_cambio_zonas.png",
    )
    rutas["rutas_tendencia"] = grafico_barras_tramos(
        df,
        "ruta_tendencia_diaria_km_28d",
        [-1e9, -2.0, 2.0, 1e9],
        ["Tendencia a la baja (< -2 km/d)", "Estable (-2 a +2)", "Tendencia al alza (> +2 km/d)"],
        "Morosidad según tendencia diaria de kilómetros en 28 días",
        "Pendiente diaria de kilometraje (km/día)",
        "Tasa de atraso >= 7 días (%)",
        "rutas_tendencia_km.png",
    )
    rutas["rutas_macrozonas"] = grafico_macrozonas(df)

    # 4. Mecánica y salud del vehículo
    rutas["mecanica_bateria"] = grafico_barras_tramos(
        df,
        "mecanica_voltaje_min_bateria_principal_28d",
        [-1e9, 10.5, 12.0, 1e9],
        ["Alerta eléctrica (< 10.5 V)", "Voltaje medio (10.5–12.0 V)", "Batería sana (> 12.0 V)"],
        "Morosidad según voltaje mínimo de batería principal",
        "Voltaje mínimo registrado en 28 días (V)",
        "Tasa de atraso >= 7 días (%)",
        "mecanica_voltaje_bateria.png",
        palette="RdYlGn",
    )
    rutas["mecanica_desgaste_nocturno"] = grafico_barras_tramos(
        df,
        "mecanica_desgaste_nocturno_por_100km_28d",
        [-1e9, 3.0, 10.0, 1e9],
        ["Conducción suave (< 3/100km)", "Moderada (3–10/100km)", "Agresiva nocturna (> 10/100km)"],
        "Morosidad según conducción brusca en horario nocturno",
        "Eventos bruscos nocturnos por cada 100 km",
        "Tasa de atraso >= 7 días (%)",
        "mecanica_desgaste_nocturno.png",
    )

    # 5. Riesgo compuesto y mora nueva
    rutas["compuesto_pago_ritmo"] = grafico_heatmap_bivariado(
        df,
        "leasing_demora_media_primer_pago_dias",
        [-1e9, 0.0, 3.0, 1e9],
        ["Puntual (<= 0 d)", "Demora leve (1–3 d)", "Demora alta (> 3 d)"],
        "ruta_ritmo_km_semanal_frente_a_mes",
        [-1e9, 0.85, 1.15, 1e9],
        ["Bajó ritmo (< 85 %)", "Ritmo normal", "Subió ritmo (> 115 %)"],
        "Riesgo combinado de demora de pago y ritmo semanal de kilómetros",
        "Demora media al primer pago (días)",
        "Razón de kilómetros semanal sobre mensual",
        "riesgo_compuesto_pago_ritmo.png",
        vmin=0.0,
        vmax=80.0,
    )
    al_dia = df[df["leasing_tasa_incumplimiento_previo"].fillna(0) == 0].copy()
    rutas["mora_nueva_vispera"] = grafico_barras_tramos(
        al_dia,
        "taxeo_impulso_kilometraje_vispera_cuota",
        [-1e9, 0.75, 1.15, 1e9],
        ["Trabajó poco (< 75 %)", "Ritmo habitual (75 %–115 %)", "Aceleró al cierre (> 115 %)"],
        "Mora nueva en contratos al día según actividad en víspera",
        "Razón de kilometraje en víspera sobre promedio mensual",
        "Tasa de primer atraso >= 7 días (%)",
        "mora_nueva_vispera.png",
    )
    rutas["mora_nueva_bateria"] = grafico_barras_tramos(
        al_dia,
        "mecanica_dias_bateria_baja_28d",
        [-1e9, 0.5, 2.5, 1e9],
        ["0 días", "1–2 días", "3 o más días"],
        "Mora nueva en contratos al día según días con batería baja",
        "Días con batería principal menor a 10.5 V (últimos 28 días)",
        "Tasa de primer atraso >= 7 días (%)",
        "mora_nueva_bateria.png",
    )

    return rutas


def grafico_pruebas_descartadas(df_raw_1b: pd.DataFrame) -> dict[str, str]:
    """Genera gráficas individuales para las principales hipótesis descartadas."""
    _init_style()
    rutas = {}
    rutas["desc_bruscos_diurnos"] = grafico_barras_tramos(
        df_raw_1b,
        "h6b_bruscos_por_100km_28d",
        [-1e9, 10.0, 25.0, 1e9],
        ["Baja (< 10 / 100 km)", "Media (10–25 / 100 km)", "Alta (> 25 / 100 km)"],
        "Morosidad según conducción brusca general (sin relación significativa)",
        "Eventos bruscos totales por cada 100 km",
        "Tasa de atraso >= 7 días (%)",
        "descartada_conduccion_brusca_general.png",
    )
    rutas["desc_tiempo_ciego"] = grafico_barras_tramos(
        df_raw_1b,
        "h2_tiempo_ciego_7d",
        [-1e9, 0.01, 0.25, 1e9],
        ["Sin cortes (0 %)", "Cortes leves (1–25 %)", "Cortes altos (> 25 %)"],
        "Morosidad según días sin señal GPS en la última semana (descartada)",
        "Proporción de días sin transmisión (7 días)",
        "Tasa de atraso >= 7 días (%)",
        "descartada_tiempo_ciego.png",
    )
    rutas["desc_racha_paradas"] = grafico_barras_tramos(
        df_raw_1b,
        "h3_racha_detenido_28d",
        [-1e9, 0.5, 2.5, 1e9],
        ["0 días detenido", "1–2 días seguidos", "3 o más días seguidos"],
        "Morosidad según racha de días detenido con señal activa (descartada)",
        "Máximo de días consecutivos detenido en 28 días",
        "Tasa de atraso >= 7 días (%)",
        "descartada_racha_detenido.png",
    )
    return rutas
