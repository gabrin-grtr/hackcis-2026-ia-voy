"""Suite de visualizaciones especializadas sobre el dataset maestro unificado."""

from __future__ import annotations

from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
OUT_DIR = Path("analisis-data/01-eda-correlaciones/graficos_maestro")


def _estilo_base() -> None:
    sns.set_theme(style="whitegrid", context="notebook")
    plt.rcParams["axes.titlesize"] = 11
    plt.rcParams["axes.labelsize"] = 10


def grafica_macrozona_barras(df: pd.DataFrame) -> str:
    """Barras ordenadas de tasa de atraso y volumen por macro-zona dominante."""
    sub = df[df["ruta_macrozona_dominante_28d"].notna() & (df["ruta_macrozona_dominante_28d"] != "Desconocida")]
    agg = (
        sub.groupby("ruta_macrozona_dominante_28d")
        .agg(n=("atraso_7d_o_mas", "count"), tasa=("atraso_7d_o_mas", "mean"))
        .reset_index()
        .sort_values("tasa", ascending=False)
    )
    agg["tasa_pct"] = agg["tasa"] * 100.0
    tasa_global = df["atraso_7d_o_mas"].mean() * 100.0

    fig, ax = plt.subplots(figsize=(9, 4.8))
    bars = sns.barplot(data=agg, x="ruta_macrozona_dominante_28d", y="tasa_pct", palette="YlOrRd_r", ax=ax, hue="ruta_macrozona_dominante_28d", legend=False)
    ax.axhline(tasa_global, color="#333333", linestyle="--", linewidth=1.2, label=f"Promedio flota ({tasa_global:.1f} %)")
    for i, row in enumerate(agg.itertuples()):
        ax.text(i, row.tasa_pct + 0.6, f"{row.tasa_pct:.1f} %\n(n={row.n})", ha="center", va="bottom", fontsize=9)
    ax.set_ylim(0, agg["tasa_pct"].max() + 6)
    ax.set_xlabel("Macro-zona dominante de operación (28 días)")
    ax.set_ylabel("Tasa de atraso >= 7 días (%)")
    ax.set_title("Morosidad según zona principal de operación")
    ax.legend()
    out = OUT_DIR / "01_barras_macrozona_morosidad.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def grafica_violines_turnos(df: pd.DataFrame) -> str:
    """Violines divididos (split=True) comparando ambas clases en una sola figura."""
    vars_taxeo = [
        ("taxeo_porcentaje_manejo_madrugada_28d", "Porcentaje madrugada (22–05 h)"),
        ("taxeo_porcentaje_turno_manana_28d", "Porcentaje mañana (06–11 h)"),
        ("taxeo_porcentaje_turno_tarde_28d", "Porcentaje tarde (12–17 h)"),
        ("taxeo_impulso_kilometraje_vispera_cuota", "Actividad en víspera (t-2..t-1)"),
    ]
    fig, axes = plt.subplots(2, 2, figsize=(12, 8))
    for i, (ax, (col, titulo)) in enumerate(zip(axes.flat, vars_taxeo)):
        if col not in df:
            continue
        sub = df[[col, "atraso_7d_o_mas"]].dropna().copy()
        p99 = sub[col].quantile(0.99)
        sub[col] = sub[col].clip(upper=p99)
        sub["Estado"] = sub["atraso_7d_o_mas"].map({0: "Al día (0)", 1: "Atraso >= 7d (1)"})
        sub["grupo"] = "Flota"
        sns.violinplot(
            data=sub,
            x="grupo",
            y=col,
            hue="Estado",
            split=True,
            inner="quartile",
            palette={"Al día (0)": "#4c72b0", "Atraso >= 7d (1)": "#dd8452"},
            legend=(i == 0),
            ax=ax,
        )
        ax.set_title(titulo)
        ax.set_xlabel("")
        ax.set_xticks([])
        ax.set_ylabel("Valor")
        if i == 0:
            ax.legend(title="Estado", loc="upper right", fontsize=8.5)
    fig.suptitle("Horarios y ritmo de taxeo según estado de pago", fontsize=13)
    out = OUT_DIR / "02_violines_turnos_taxeo.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def grafica_tramos_negocio(df: pd.DataFrame) -> str:
    """Gráfica de barras por tramos de negocio comprensibles para gerencia."""
    tasa_base = df["atraso_7d_o_mas"].mean() * 100.0
    fig, axes = plt.subplots(2, 2, figsize=(13, 8.5))

    paneles = [
        (
            "ruta_diferencia_km_ultima_semana_vs_mes",
            "Cambio semanal de kilómetros frente al mes",
            lambda s: pd.cut(
                s,
                bins=[-1e9, -20, 0, 20, 1e9],
                labels=["Bajó fuerte\n(< -20 km/d)", "Bajó leve\n(-20 a 0)", "Estable / subió\n(0 a +20)", "Subió fuerte\n(> +20 km/d)"],
            ),
        ),
        (
            "ruta_cambio_zonas_ultima_semana",
            "Cambio de zonas habituales (última semana)",
            lambda s: pd.cut(
                s,
                bins=[-1e9, 0.05, 0.12, 1e9],
                labels=["Mismas rutas\nhabituales", "Cambio\nmoderado", "Cambio fuerte\nde zonas"],
            ),
        ),
        (
            "taxeo_aprovechamiento_feriados_28d",
            "Actividad en feriados frente al ritmo normal",
            lambda s: pd.cut(
                s,
                bins=[-1e9, 0.8, 1.2, 1e9],
                labels=["Trabajó menos\n(< 80 %)", "Ritmo normal\n(80 % a 120 %)", "Aprovechó pico\n(> 120 %)"],
            ),
        ),
        (
            "mecanica_voltaje_min_bateria_principal_28d",
            "Estado eléctrico (voltaje mínimo de batería)",
            lambda s: pd.cut(
                s,
                bins=[-1e9, 10.5, 12.0, 1e9],
                labels=["Alerta eléctrica\n(< 10.5 V)", "Voltaje medio\n(10.5 a 12.0 V)", "Batería sana\n(> 12.0 V)"],
            ),
        ),
    ]

    for ax, (col, titulo, fn_tramos) in zip(axes.flat, paneles):
        sub = df[[col, "atraso_7d_o_mas"]].dropna().copy()
        sub["tramo"] = fn_tramos(sub[col])
        agg = sub.groupby("tramo", observed=True)["atraso_7d_o_mas"].agg(["count", "mean"]).reset_index()
        agg["pct"] = agg["mean"] * 100.0
        sns.barplot(data=agg, x="tramo", y="pct", hue="tramo", palette="RdYlBu_r", legend=False, ax=ax)
        ax.axhline(tasa_base, color="#333333", linestyle="--", linewidth=1.1, label=f"Promedio flota ({tasa_base:.1f} %)")
        for i, r in enumerate(agg.itertuples()):
            ax.text(i, r.pct + 0.5, f"{r.pct:.1f} %\n(n={r.count})", ha="center", va="bottom", fontsize=8.5)
        ax.set_ylim(0, agg["pct"].max() + 5.5)
        ax.set_xlabel("")
        ax.set_ylabel("Tasa de atraso >= 7d (%)")
        ax.set_title(titulo)
        ax.legend(loc="upper right", fontsize=8)

    fig.suptitle("Tasa de atraso según tramos operativos de negocio", fontsize=13)
    out = OUT_DIR / "03_tramos_negocio_riesgo_gps.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def grafica_mapa_calor_bivariado(df: pd.DataFrame) -> str:
    """Mapas de calor anotados por tramos de negocio fáciles de interpretar."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.2))

    # Panel A: Puntualidad de pago x Ritmo de kilómetros
    sub1 = df[["leasing_demora_media_primer_pago_dias", "ruta_ritmo_km_semanal_frente_a_mes", "atraso_7d_o_mas"]].dropna().copy()
    sub1["puntualidad"] = pd.cut(
        sub1["leasing_demora_media_primer_pago_dias"],
        bins=[-1e9, 0.0, 3.0, 1e9],
        labels=["Puntual (<= 0 d)", "Demora leve (1–3 d)", "Demora alta (> 3 d)"],
    )
    sub1["ritmo"] = pd.cut(
        sub1["ruta_ritmo_km_semanal_frente_a_mes"],
        bins=[-1e9, 0.85, 1.15, 1e9],
        labels=["Bajó ritmo (< 85 %)", "Ritmo normal", "Subió ritmo (> 115 %)"],
    )
    piv1 = sub1.pivot_table(index="puntualidad", columns="ritmo", values="atraso_7d_o_mas", aggfunc="mean", observed=True) * 100.0
    cnt1 = sub1.pivot_table(index="puntualidad", columns="ritmo", values="atraso_7d_o_mas", aggfunc="count", observed=True)
    annot1 = piv1.round(1).astype(str) + " %\n(n=" + cnt1.fillna(0).astype(int).astype(str) + ")"
    sns.heatmap(piv1, annot=annot1, fmt="", cmap="YlOrRd", vmin=0, vmax=80, cbar_kws={"label": "Atraso >= 7d (%)"}, ax=axes[0])
    axes[0].set_title("Riesgo según puntualidad y ritmo semanal de km")
    axes[0].set_xlabel("Razón de kilómetros semanal sobre mensual")
    axes[0].set_ylabel("Demora media al primer pago (días)")

    # Panel B: Predominio de madrugada vs día x Diferencia semanal de km
    sub2 = df[["taxeo_predominio_madrugada_sobre_dia_28d", "ruta_diferencia_km_ultima_semana_vs_mes", "atraso_7d_o_mas"]].dropna().copy()
    sub2["turno"] = pd.cut(
        sub2["taxeo_predominio_madrugada_sobre_dia_28d"],
        bins=[-1e9, 0.30, 0.55, 1e9],
        labels=["Predomina día", "Turno mixto", "Predomina madrugada"],
    )
    sub2["cambio_km"] = pd.cut(
        sub2["ruta_diferencia_km_ultima_semana_vs_mes"],
        bins=[-1e9, -15.0, 15.0, 1e9],
        labels=["Cayó (> 15 km/d)", "Estable", "Subió (> 15 km/d)"],
    )
    piv2 = sub2.pivot_table(index="turno", columns="cambio_km", values="atraso_7d_o_mas", aggfunc="mean", observed=True) * 100.0
    cnt2 = sub2.pivot_table(index="turno", columns="cambio_km", values="atraso_7d_o_mas", aggfunc="count", observed=True)
    annot2 = piv2.round(1).astype(str) + " %\n(n=" + cnt2.fillna(0).astype(int).astype(str) + ")"
    sns.heatmap(piv2, annot=annot2, fmt="", cmap="YlOrRd", vmin=10, vmax=35, cbar_kws={"label": "Atraso >= 7d (%)"}, ax=axes[1])
    axes[1].set_title("Riesgo según horario de manejo y variación de km")
    axes[1].set_xlabel("Diferencia semanal de kilómetros (km/día)")
    axes[1].set_ylabel("Razón de manejo madrugada sobre día")

    out = OUT_DIR / "04_mapa_calor_riesgo_negocio.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def grafica_mora_nueva(df: pd.DataFrame) -> str:
    """Barras de riesgo con tramos claros de negocio en clientes al día (mora nueva)."""
    al_dia = df[df["leasing_tasa_incumplimiento_previo"].fillna(0) == 0].copy()
    fig, axes = plt.subplots(1, 3, figsize=(14.5, 4.8))

    specs = [
        (
            "taxeo_impulso_kilometraje_vispera_cuota",
            "Actividad en víspera de cuota (t-2 y t-1)",
            lambda s: pd.cut(
                s,
                bins=[-1e9, 0.75, 1.15, 1e9],
                labels=["Trabajó poco\n(< 75 % ritmo)", "Ritmo habitual\n(75 %–115 %)", "Aceleró al cierre\n(> 115 % ritmo)"],
            ),
        ),
        (
            "riesgo_mora_con_desaceleracion_vehiculo",
            "Ritmo operativo (últimos 7d vs 28d)",
            lambda s: pd.cut(
                s,
                bins=[-1e9, 0.025, 0.035, 1e9],
                labels=["Estable o\nen alza", "Desaceleración\nmoderada", "Frenazo fuerte\nde actividad"],
            ),
        ),
        (
            "mecanica_dias_bateria_baja_28d",
            "Días con batería < 10.5 V (último mes)",
            lambda s: pd.cut(
                s,
                bins=[-1e9, 0.5, 2.5, 1e9],
                labels=["0 días", "1–2 días", "3 o más días"],
            ),
        ),
    ]
    for ax, (col, titulo, fn_tramo) in zip(axes, specs):
        sub = al_dia[[col, "atraso_7d_o_mas"]].dropna().copy()
        sub["grupo"] = fn_tramo(sub[col])
        agg = sub.groupby("grupo", observed=True)["atraso_7d_o_mas"].agg(["count", "mean"]).reset_index()
        agg["pct"] = agg["mean"] * 100.0
        sns.barplot(data=agg, x="grupo", y="pct", hue="grupo", palette="Blues_d", legend=False, ax=ax)
        for i, r in enumerate(agg.itertuples()):
            ax.text(i, r.pct + 0.3, f"{r.pct:.1f} %\n(n={r.count})", ha="center", va="bottom", fontsize=8.5)
        ax.set_ylim(0, agg["pct"].max() + 3.5)
        ax.set_title(titulo)
        ax.set_xlabel("")
        ax.set_ylabel("Mora nueva (%)")

    fig.suptitle("Señales de alerta en contratos al día", fontsize=13)
    out = OUT_DIR / "05_barras_alerta_temprana_mora_nueva.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def grafica_clustermap_maestro(df: pd.DataFrame) -> str:
    """Matriz de correlación jerárquica Spearman con variables individuales en ambos ejes."""
    num_cols = [
        c for c in df.columns
        if pd.api.types.is_numeric_dtype(df[c])
        and c not in ("num_cuota", "semana_iso", "target_observable")
    ]
    corr = df[num_cols].corr(method="spearman").fillna(0)
    g = sns.clustermap(
        corr,
        cmap="RdBu_r",
        center=0,
        vmin=-1,
        vmax=1,
        figsize=(16, 15),
        xticklabels=True,
        yticklabels=True,
        cbar_kws={"label": "Correlación de Spearman"},
    )
    g.ax_heatmap.set_xticklabels(g.ax_heatmap.get_xticklabels(), rotation=45, ha="right", fontsize=8)
    g.ax_heatmap.set_yticklabels(g.ax_heatmap.get_yticklabels(), rotation=0, fontsize=8)
    g.ax_heatmap.set_xlabel("Variables individuales")
    g.ax_heatmap.set_ylabel("Variables individuales")
    g.fig.suptitle("Correlaciones entre indicadores operativos y financieros", y=1.01, fontsize=13)
    out = OUT_DIR / "06_clustermap_correlaciones_maestro.png"
    g.savefig(out, dpi=160, bbox_inches="tight")
    plt.close("all")
    return str(out)


def grafica_cuadro_2d_gradiente(df: pd.DataFrame) -> str:
    """Cuadro 2D con gradiente continuo para interpretar Leasing x Taxeo x Rutas."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.2))

    # Panel A: Demora habitual de pago x Predominio de madrugada
    sub1 = df[["leasing_demora_media_primer_pago_dias", "taxeo_predominio_madrugada_sobre_dia_28d", "atraso_7d_o_mas"]].dropna().copy()
    sub1["pago"] = pd.cut(
        sub1["leasing_demora_media_primer_pago_dias"],
        bins=[-1e9, 0.0, 2.5, 5.0, 1e9],
        labels=["Al día (<= 0 d)", "Demora leve (1–2.5 d)", "Demora media (2.5–5 d)", "Demora alta (> 5 d)"],
    )
    sub1["turno"] = pd.cut(
        sub1["taxeo_predominio_madrugada_sobre_dia_28d"],
        bins=[-1e9, 0.30, 0.55, 1e9],
        labels=["Predomina día", "Turno mixto", "Predomina madrugada"],
    )
    p1 = sub1.pivot_table(index="pago", columns="turno", values="atraso_7d_o_mas", aggfunc="mean", observed=True) * 100.0
    c1 = sub1.pivot_table(index="pago", columns="turno", values="atraso_7d_o_mas", aggfunc="count", observed=True)
    a1 = p1.round(1).astype(str) + " %\n(n=" + c1.fillna(0).astype(int).astype(str) + ")"
    sns.heatmap(p1, annot=a1, fmt="", cmap="RdYlGn_r", vmin=0, vmax=85, cbar_kws={"label": "Riesgo de atraso (%)"}, ax=axes[0])
    axes[0].set_title("Riesgo según demora de pago y turno de manejo")
    axes[0].set_xlabel("Horario predominante de trabajo")
    axes[0].set_ylabel("Demora habitual al primer pago")

    # Panel B: Predominio madrugada x Diferencia semanal de kilómetros
    sub2 = df[["taxeo_predominio_madrugada_sobre_dia_28d", "ruta_diferencia_km_ultima_semana_vs_mes", "atraso_7d_o_mas"]].dropna().copy()
    sub2["turno"] = pd.cut(
        sub2["taxeo_predominio_madrugada_sobre_dia_28d"],
        bins=[-1e9, 0.30, 0.55, 1e9],
        labels=["Predomina día", "Turno mixto", "Predomina madrugada"],
    )
    sub2["cambio"] = pd.cut(
        sub2["ruta_diferencia_km_ultima_semana_vs_mes"],
        bins=[-1e9, -25.0, 0.0, 25.0, 1e9],
        labels=["Cayó fuerte\n(< -25 km/d)", "Cayó leve\n(-25 a 0)", "Estable o alza\n(0 a +25)", "Subió fuerte\n(> +25 km/d)"],
    )
    p2 = sub2.pivot_table(index="turno", columns="cambio", values="atraso_7d_o_mas", aggfunc="mean", observed=True) * 100.0
    c2 = sub2.pivot_table(index="turno", columns="cambio", values="atraso_7d_o_mas", aggfunc="count", observed=True)
    a2 = p2.round(1).astype(str) + " %\n(n=" + c2.fillna(0).astype(int).astype(str) + ")"
    sns.heatmap(p2, annot=a2, fmt="", cmap="RdYlGn_r", vmin=10, vmax=35, cbar_kws={"label": "Riesgo de atraso (%)"}, ax=axes[1])
    axes[1].set_title("Riesgo según turno de manejo y cambio de kilometraje")
    axes[1].set_xlabel("Diferencia semanal de kilómetros (km/día)")
    axes[1].set_ylabel("Razón de manejo madrugada sobre día")

    out = OUT_DIR / "07_cuadro_2d_gradiente_ejes.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def grafica_3d_ejes_independientes(df: pd.DataFrame) -> str:
    """Proyección 3D para separación de clases y futuro análisis interactivo."""
    cols = [
        "leasing_demora_media_primer_pago_dias",
        "taxeo_predominio_madrugada_sobre_dia_28d",
        "ruta_diferencia_km_ultima_semana_vs_mes",
        "atraso_7d_o_mas",
    ]
    sub = df[cols].dropna()
    sub = sub[
        sub["leasing_demora_media_primer_pago_dias"].between(-5, 15)
        & (sub["taxeo_predominio_madrugada_sobre_dia_28d"] <= 1.0)
        & sub["ruta_diferencia_km_ultima_semana_vs_mes"].between(-100, 100)
    ]

    fig = plt.figure(figsize=(9.5, 7.2))
    ax = fig.add_subplot(111, projection="3d")
    c0 = sub[sub["atraso_7d_o_mas"] == 0]
    c1 = sub[sub["atraso_7d_o_mas"] == 1]
    ax.scatter(
        c0["leasing_demora_media_primer_pago_dias"],
        c0["taxeo_predominio_madrugada_sobre_dia_28d"],
        c0["ruta_diferencia_km_ultima_semana_vs_mes"],
        alpha=0.22, s=12, color="#1f77b4", label="Al día (0)",
    )
    ax.scatter(
        c1["leasing_demora_media_primer_pago_dias"],
        c1["taxeo_predominio_madrugada_sobre_dia_28d"],
        c1["ruta_diferencia_km_ultima_semana_vs_mes"],
        alpha=0.55, s=18, color="#d62728", label="Atraso >= 7d (1)",
    )
    ax.set_xlabel("Demora habitual de pago (días)")
    ax.set_ylabel("Razón de manejo madrugada sobre día")
    ax.set_zlabel("Diferencia semanal de km (km/día)")
    ax.set_title("Distribución conjunta de pago, horario y kilometraje")
    ax.legend()
    out = OUT_DIR / "07b_espacio_3d_separacion_clases.png"
    fig.tight_layout()
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return str(out)


def main() -> None:
    _estilo_base()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_parquet(MAESTRO_PATH)

    rutas = [
        grafica_macrozona_barras(df),
        grafica_violines_turnos(df),
        grafica_tramos_negocio(df),
        grafica_mapa_calor_bivariado(df),
        grafica_mora_nueva(df),
        grafica_clustermap_maestro(df),
        grafica_cuadro_2d_gradiente(df),
        grafica_3d_ejes_independientes(df),
    ]
    print("Gráficas generadas:")
    for r in rutas:
        print(" -", r)


if __name__ == "__main__":
    main()
