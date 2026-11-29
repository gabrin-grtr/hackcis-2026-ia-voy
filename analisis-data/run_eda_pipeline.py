"""Orquestador de la Fase 1: ejecuta etapas 1 a 5 y genera REPORTE_EDA.md."""

from __future__ import annotations

import sys
from pathlib import Path
import pandas as pd

BASE_EDA = Path(__file__).resolve().parent
sys.path.append(str(BASE_EDA / "01-eda-correlaciones"))
sys.path.append(str(BASE_EDA / "02-pruebas-hipotesis"))

from config_eda import (
    EDA_FEATURES_PATH,
    FEATURES_DIR,
    GPS_DIARIO_PATH,
    PAGOS_HISTORIA_PATH,
    REPORTE_EDA_PATH,
)
from etapa1_depuracion import (
    auditar_esquemas,
    detectar_y_tratar_outliers_gps,
    diagnosticar_missing_gps,
)
from etapa2_target_baseline import (
    analizar_anatomia_target,
    construir_features_financieras_previas,
)
from etapa3_features_operativas import construir_dataset_eda
from etapa4_estructura_lineal import (
    calcular_correlaciones_cruzadas,
    calcular_correlaciones_target,
    calcular_vif,
    ejecutar_pca_diagnostico,
    seleccionar_columnas_numericas,
)
from etapa5_laboratorio_hipotesis import ejecutar_laboratorio_pruebas
from visualizaciones_eda import generar_todas_visualizaciones


def generar_reporte_markdown(
    auditoria: dict,
    missing_df: pd.DataFrame,
    outliers_df: pd.DataFrame,
    anatomia: dict,
    corr_target: pd.DataFrame,
    corr_cruzadas: pd.DataFrame,
    vif_df: pd.DataFrame,
    pca_res: dict,
    lab_res: dict,
    graficos: list[str],
) -> None:
    """Consolida los resultados de las 5 etapas en analisis-data/REPORTE_EDA.md."""
    res_target = anatomia["resumen"]
    pruebas_df = lab_res["tabla_pruebas"]
    aceptadas = pruebas_df[pruebas_df["estado"] == "ACEPTADA"]
    descartadas = pruebas_df[pruebas_df["estado"] == "DESCARTADA"]

    lineas = [
        "# Reporte técnico de análisis exploratorio (Fase 1)",
        "",
        "## 1. Auditoría e integridad de fuentes",
        f"- Cuotas históricas totales: `{auditoria['pagos_filas']}` (`{auditoria['pagos_observables']}` observables para objetivo).",
        f"- Contratos únicos en pagos: `{auditoria['clientes_unicos']}` | Unidades en GPS: `{auditoria['unidades_en_gps']}` | Unidades cruzadas: `{auditoria['unidades_cruzadas']}`.",
        f"- Rango GPS procesado: `{auditoria['gps_fecha_min']}` a `{auditoria['gps_fecha_max']}` (`{auditoria['gps_dias_con_cobertura']}` días con cobertura).",
        "",
        "## 2. Diagnóstico de ausencia y tratamiento de valores extremos",
        missing_df.head(12).to_markdown(index=False),
        "",
        outliers_df.to_markdown(index=False),
        "",
        "## 3. Anatomía del objetivo (atraso >= 7 días)",
        f"- Tasa base observable (semanas 36–43): `{res_target['tasa_base_pct']} %` (`{res_target['total_observables']}` cuotas).",
        f"- Mora nueva: `{res_target['total_mora_nueva']}` | Mora recurrente: `{res_target['total_mora_recurrente']}`.",
        f"- Tasa de atraso en cuotas fraccionadas: `{res_target['tasa_en_fraccionadas_pct']} %`.",
        "",
        anatomia["por_semana"].to_markdown(index=False),
        "",
        "## 4. Estructura lineal, correlaciones y PCA",
        "### Top 15 correlaciones frente al objetivo",
        corr_target.head(15).to_markdown(index=False),
        "",
        "### Top 15 cruces combinatorios (Crudo x Crudo, Derivado x Derivado, Crudo x Derivado)",
        corr_cruzadas.head(15).to_markdown(index=False) if not corr_cruzadas.empty else "Sin cruces disponibles.",
        "",
        "### Análisis de multicolinealidad (VIF)",
        vif_df.head(15).to_markdown(index=False) if not vif_df.empty else "Sin datos suficientes para VIF.",
        "",
        f"### PCA (varianza explicada acumulada): `{pca_res['varianza_acumulada']}`",
        "",
        "## 5. Laboratorio de pruebas no lineales (aceptadas vs descartadas)",
        f"- Variables aceptadas: `{len(aceptadas)}` | Descartadas: `{len(descartadas)}`.",
        "",
        "### Pruebas aceptadas",
        aceptadas.to_markdown(index=False) if not aceptadas.empty else "Ninguna superó los umbrales.",
        "",
        "### Pruebas descartadas (top 15 por IV)",
        descartadas.head(15).to_markdown(index=False) if not descartadas.empty else "Sin descartadas.",
        "",
        "### Reglas explícitas de interacción (árbol superficial)",
        "```text",
        lab_res["reglas_arbol"],
        "```",
        "",
        "### Segmentación no supervisada (GMM)",
        lab_res["clusters_gmm"].to_markdown(index=False) if not lab_res["clusters_gmm"].empty else "Sin suficientes variables para GMM.",
        "",
        "## 6. Visualizaciones generadas",
        *[f"- `{g}`" for g in graficos],
    ]
    REPORTE_EDA_PATH.write_text("\n".join(lineas), encoding="utf-8")


def main() -> None:
    pagos = pd.read_parquet(PAGOS_HISTORIA_PATH)
    gps = pd.read_parquet(GPS_DIARIO_PATH)

    auditoria = auditar_esquemas(pagos, gps)
    missing_df = diagnosticar_missing_gps(gps)
    gps_limpio, outliers_df = detectar_y_tratar_outliers_gps(gps)

    anatomia = analizar_anatomia_target(pagos)
    df_fin = construir_features_financieras_previas(pagos)
    df_eda = construir_dataset_eda(df_fin, gps_limpio, solo_observables_gps=True)

    FEATURES_DIR.mkdir(parents=True, exist_ok=True)
    df_eda.to_parquet(EDA_FEATURES_PATH, index=False)

    cols_num = seleccionar_columnas_numericas(df_eda)
    corr_target = calcular_correlaciones_target(df_eda, cols_num)
    corr_cruzadas = calcular_correlaciones_cruzadas(df_eda, cols_num)
    vif_df = calcular_vif(df_eda, cols_num)
    pca_res = ejecutar_pca_diagnostico(df_eda, cols_num)
    lab_res = ejecutar_laboratorio_pruebas(df_eda, cols_num)

    graficos = generar_todas_visualizaciones(gps_limpio, df_eda, corr_target, pca_res, lab_res)
    generar_reporte_markdown(
        auditoria,
        missing_df,
        outliers_df,
        anatomia,
        corr_target,
        corr_cruzadas,
        vif_df,
        pca_res,
        lab_res,
        graficos,
    )
    print(f"EDA completado. Dataset: {EDA_FEATURES_PATH} | Reporte: {REPORTE_EDA_PATH}")


if __name__ == "__main__":
    main()
