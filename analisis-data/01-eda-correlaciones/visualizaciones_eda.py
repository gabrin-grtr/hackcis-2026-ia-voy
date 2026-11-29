"""Suite de visualizaciones 2D y 3D para el reporte exploratorio (Fase 1)."""

from __future__ import annotations

from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from scipy.stats import gaussian_kde

from config_eda import GRAFICOS_DIR


def generar_todas_visualizaciones(
    gps_limpio: pd.DataFrame,
    df_eda: pd.DataFrame,
    corr_target: pd.DataFrame,
    pca_res: dict,
    lab_res: dict,
    out_dir: Path = GRAFICOS_DIR,
) -> list[str]:
    """Genera gráficos 2D, contornos de densidad y proyecciones 3D."""
    out_dir.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid")
    generados = []

    # 1. Distribución de km/día y comparación con outliers
    cov = gps_limpio[(gps_limpio["cobertura_descarga"] == 1) & (gps_limpio["sin_reportes"] == 0)]
    if not cov.empty and "km_recorridos" in cov:
        fig, axes = plt.subplots(1, 2, figsize=(12, 4.5))
        sns.histplot(cov["km_recorridos"].dropna(), bins=40, kde=True, ax=axes[0], color="#1f77b4")
        axes[0].set_title("Distribución diaria de km recorridos")
        axes[0].set_xlabel("km por día")
        sns.boxplot(x=cov["km_recorridos"].dropna(), ax=axes[1], color="#ff7f0e")
        axes[1].set_title("Dispersión y valores extremos de km por día")
        p1 = out_dir / "01_distribucion_outliers_km.png"
        fig.tight_layout()
        fig.savefig(p1, dpi=150)
        plt.close(fig)
        generados.append(str(p1))

    # 2. Clustermap de correlaciones entre top 12 variables
    top_vars = corr_target["variable"].head(12).tolist()
    if len(top_vars) >= 4:
        corr_mat = df_eda[top_vars].corr(method="spearman").fillna(0)
        g = sns.clustermap(corr_mat, cmap="RdBu_r", center=0, vmin=-1, vmax=1, figsize=(9, 8))
        p2 = out_dir / "02_clustermap_correlaciones.png"
        g.savefig(p2, dpi=150)
        plt.close("all")
        generados.append(str(p2))

    # 3. Curva de tasa de atraso por deciles de la variable GPS mejor rankeada
    tablas_iv = lab_res.get("tablas_iv", {})
    gps_aceptadas = [v for v in corr_target["variable"] if v.startswith(("gps_", "ratio_", "delta_", "riesgo_")) and v in tablas_iv]
    if gps_aceptadas:
        v_top = gps_aceptadas[0]
        t_iv = tablas_iv[v_top]
        fig, ax = plt.subplots(figsize=(10, 4.5))
        ax.plot(range(len(t_iv)), t_iv["tasa_atraso_pct"], marker="o", linewidth=2, color="#d62728")
        ax.set_xticks(range(len(t_iv)))
        ax.set_xticklabels([str(b) for b in t_iv["bin"]], rotation=35, ha="right", fontsize=8)
        ax.set_ylabel("Tasa de atraso >= 7 días (%)")
        ax.set_title(f"Tasa de atraso por deciles de {v_top}")
        p3 = out_dir / "03_tasa_atraso_deciles_top_gps.png"
        fig.tight_layout()
        fig.savefig(p3, dpi=150)
        plt.close(fig)
        generados.append(str(p3))

    # 4. Superficie 2D con curvas de nivel de densidad y riesgo
    if len(top_vars) >= 2:
        x_col, y_col = top_vars[0], top_vars[1]
        sub = df_eda[[x_col, y_col, "atraso_7d_o_mas"]].dropna()
        if len(sub) >= 60:
            fig, ax = plt.subplots(figsize=(8, 6))
            sns.kdeplot(
                data=sub,
                x=x_col,
                y=y_col,
                hue="atraso_7d_o_mas",
                levels=6,
                fill=False,
                palette={0: "#1f77b4", 1: "#d62728"},
                ax=ax,
            )
            ax.set_title(f"Curvas de nivel de riesgo: {x_col} vs {y_col}")
            p4 = out_dir / "04_contornos_riesgo_2d.png"
            fig.tight_layout()
            fig.savefig(p4, dpi=150)
            plt.close(fig)
            generados.append(str(p4))

    # 5. Proyección 3D de PCA (PC1 x PC2 x PC3)
    proy = pca_res.get("proyeccion")
    if proy is not None and {"PC1", "PC2", "PC3"}.issubset(proy.columns):
        fig = plt.figure(figsize=(9, 7))
        ax = fig.add_subplot(111, projection="3d")
        c0 = proy[proy["atraso_7d_o_mas"] == 0]
        c1 = proy[proy["atraso_7d_o_mas"] == 1]
        ax.scatter(c0["PC1"], c0["PC2"], c0["PC3"], alpha=0.25, s=12, label="Al día (0)", color="#1f77b4")
        ax.scatter(c1["PC1"], c1["PC2"], c1["PC3"], alpha=0.55, s=18, label="Atraso >= 7d (1)", color="#d62728")
        ax.set_xlabel("PC1")
        ax.set_ylabel("PC2")
        ax.set_zlabel("PC3")
        ax.set_title("Proyección 3D PCA por estado de atraso")
        ax.legend()
        p5 = out_dir / "05_pca_3d.png"
        fig.tight_layout()
        fig.savefig(p5, dpi=150)
        plt.close(fig)
        generados.append(str(p5))

    return generados
