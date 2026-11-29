"""Pipeline en cascada especializada con micro-dinámica de viajes y z-scores propios.

Evalúa en validación rolling-origin (semanas 39 a 43) si las señales de
micro-dinámica intra-jornada, km desde el último pago y normalización por unidad
superan ampliamente al baseline solo de pagos.
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
from sklearn.metrics import average_precision_score, roc_auc_score
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))

from src.pipeline_ia.config_modelo import COLS_5_PAGOS, MAESTRO_PATH, PAGOS_HIST_PATH, RANDOM_SEED

GPS_AVZ_PATH = ROOT / "data/processed/gps_diario_avanzado.parquet"
MICRO_PATH = ROOT / "data/processed/gps_microdinamica_diaria.parquet"
REPORTE_CASCADA_PATH = ROOT / "analisis-data/04-entrenamiento-eval/REPORTE_CASCADA_ALTO_IMPACTO.md"


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float]:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    techo = min(n_top, tot_pos) / tot_pos
    cap_abs = float(y_true[idx_top].sum() / tot_pos)
    return cap_abs / techo, cap_abs


def _enriquecer_microdinamica(df: pd.DataFrame, gps: pd.DataFrame, micro: pd.DataFrame, pagos: pd.DataFrame) -> pd.DataFrame:
    """Agrega señales punto en el tiempo de viajes, z-scores propios y km desde último pago."""
    m = gps.merge(micro, on=["codigo_unidad", "dia"], how="left")
    m["dia_dt"] = pd.to_datetime(m["dia"])
    por_unidad = {u: gu.sort_values("dia_dt") for u, gu in m.groupby("codigo_unidad")}

    pagos_s = pagos.sort_values(["codigo_cliente", "fecha_esperada"])
    pagos_por_cli = {c: gc for c, gc in pagos_s.groupby("codigo_cliente")}

    nuevas = []
    for row in df.itertuples():
        u = row.codigo_unidad
        c = row.codigo_cliente
        t_cuota = pd.Timestamp(row.fecha_esperada)
        gu = por_unidad.get(u)
        d_feat = {}

        if gu is not None:
            hist = gu[(gu["dia_dt"] < t_cuota) & (gu["sin_reportes"] == 0)]
            w28 = hist[hist["dia_dt"] >= t_cuota - pd.Timedelta(days=28)]
            w7 = hist[hist["dia_dt"] >= t_cuota - pd.Timedelta(days=7)]

            if len(w28) >= 5 and len(w7) >= 2:
                # Z-scores personalizados por unidad (últimos 7d frente a historia propia previa)
                for col_s, nom_z in [
                    ("km_recorridos", "z_unidad_km_7d"),
                    ("n_viajes_dia", "z_unidad_viajes_7d"),
                    ("horas_drive_dia", "z_unidad_horas_drive_7d"),
                    ("hora_primer_viaje", "z_unidad_hora_arranque_7d"),
                ]:
                    mu = float(hist[col_s].mean())
                    sd = float(hist[col_s].std(ddof=0))
                    v7 = float(w7[col_s].mean())
                    d_feat[nom_z] = (v7 - mu) / (sd + 1e-4) if not (np.isnan(v7) or np.isnan(mu)) else np.nan

                d_feat["micro_viajes_media_7d"] = float(w7["n_viajes_dia"].mean())
                d_feat["micro_duracion_viaje_7d"] = float(w7["duracion_viaje_media_min"].mean())
                d_feat["micro_amplitud_jornada_7d"] = float(w7["amplitud_jornada_hrs"].mean())
                d_feat["micro_paradas_cortas_7d"] = float(w7["n_paradas_cortas_dia"].mean())
                d_feat["micro_paradas_largas_7d"] = float(w7["n_paradas_largas_dia"].mean())
                d_feat["micro_ratio_parada_corta_vs_larga_7d"] = float(
                    (w7["n_paradas_cortas_dia"].sum() + 1.0) / (w7["n_paradas_largas_dia"].sum() + 1.0)
                )

                # Kilómetros acumulados desde el último pago completado antes de t_cuota
                gc = pagos_por_cli.get(c)
                if gc is not None:
                    comp = gc[(gc["fecha_completado"].notna()) & (gc["fecha_completado"] < t_cuota)]
                    if not comp.empty:
                        t_ult_pago = comp["fecha_completado"].max()
                        desde_pago = hist[(hist["dia_dt"] >= t_ult_pago) & (hist["dia_dt"] < t_cuota)]
                        d_feat["micro_km_desde_ultimo_pago"] = float(desde_pago["km_recorridos"].sum())
                        d_feat["micro_dias_desde_ultimo_pago"] = float((t_cuota - t_ult_pago).days)
                    else:
                        d_feat["micro_km_desde_ultimo_pago"] = float(w28["km_recorridos"].sum())
                        d_feat["micro_dias_desde_ultimo_pago"] = 28.0

        nuevas.append(d_feat)

    return pd.concat([df.reset_index(drop=True), pd.DataFrame(nuevas)], axis=1)


def main() -> None:
    t0 = time.perf_counter()
    df = pd.read_parquet(MAESTRO_PATH)
    df["ruta_desviacion_ritmo_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df["taxeo_aprovechamiento_feriados_28d"] = df["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)
    df["ruta_macrozona_dominante_28d"] = df["ruta_macrozona_dominante_28d"].fillna("Desconocida").astype(str)

    gps = pd.read_parquet(GPS_AVZ_PATH)
    micro = pd.read_parquet(MICRO_PATH)
    pagos = pd.read_parquet(PAGOS_HIST_PATH)
    df_enr = _enriquecer_microdinamica(df, gps, micro, pagos)

    cols_num = [
        c for c in df_enr.columns
        if pd.api.types.is_numeric_dtype(df_enr[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]
    cols_cat = cols_num + ["ruta_macrozona_dominante_28d"]
    cols_sin_mora_rec = [c for c in cols_cat if c not in ("leasing_tasa_incumplimiento_previo", "leasing_atrasos_ultimas_2_cuotas")]

    filas = []
    for sem_val in [39, 40, 41, 42, 43]:
        tr = df_enr[df_enr["semana_iso"] < sem_val]
        va = df_enr[df_enr["semana_iso"] == sem_val]
        y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
        y_va = va["atraso_7d_o_mas"].to_numpy(int)

        mask_tr_mn = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
        mask_va_mn = (va["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

        # 0. Baseline solo pagos
        m_fin = CatBoostClassifier(iterations=250, depth=4, learning_rate=0.04, verbose=0, random_seed=RANDOM_SEED).fit(tr[COLS_5_PAGOS], y_tr)
        p_fin = m_fin.predict_proba(va[COLS_5_PAGOS])[:, 1]

        # 1. Global enriquecido (CatBoost + XGBoost)
        m_cat = CatBoostClassifier(iterations=450, depth=6, learning_rate=0.035, l2_leaf_reg=6.0, cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED).fit(tr[cols_cat], y_tr)
        m_xgb = XGBClassifier(n_estimators=300, max_depth=4, learning_rate=0.03, subsample=0.85, colsample_bytree=0.8, reg_alpha=1.5, reg_lambda=6.0, eval_metric="logloss", random_state=RANDOM_SEED, n_jobs=-1).fit(tr[cols_num], y_tr)
        p_glob = 0.55 * m_cat.predict_proba(va[cols_cat])[:, 1] + 0.45 * m_xgb.predict_proba(va[cols_num])[:, 1]

        # 2. Cascada especializada: especialista dedicado al carril de contratos al día
        p_casc = p_glob.copy()
        if mask_tr_mn.sum() >= 60 and y_tr[mask_tr_mn].sum() >= 10:
            m_mn_cat = CatBoostClassifier(iterations=350, depth=5, learning_rate=0.03, l2_leaf_reg=8.0, cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED).fit(
                tr.loc[mask_tr_mn, cols_sin_mora_rec], y_tr[mask_tr_mn]
            )
            p_mn_esp = m_mn_cat.predict_proba(va.loc[mask_va_mn, cols_sin_mora_rec])[:, 1]
            # Ajuste de mezcla manteniendo escala de probabilidad global
            p_casc[mask_va_mn] = 0.50 * p_glob[mask_va_mn] + 0.50 * p_mn_esp

        for nom, sc in [
            ("0. Baseline Solo Pagos", p_fin),
            ("1. Global Enriquecido (Micro-dinámica + Z-score)", p_glob),
            ("2. Cascada Especializada (Carril Al día + Recurrente)", p_casc),
        ]:
            ef, cap = _recall_top_k(y_va, sc)
            ef_mn, _ = _recall_top_k(y_va[mask_va_mn], sc[mask_va_mn]) if y_va[mask_va_mn].sum() > 0 else (0.0, 0.0)
            filas.append({
                "semana_iso": sem_val,
                "modelo": nom,
                "efectividad_top20": ef,
                "captura_abs": cap,
                "auc": float(roc_auc_score(y_va, sc)),
                "pr_auc": float(average_precision_score(y_va, sc)),
                "efect_al_dia": ef_mn,
                "auc_al_dia": float(roc_auc_score(y_va[mask_va_mn], sc[mask_va_mn])) if y_va[mask_va_mn].sum() > 0 else np.nan,
            })

    res_df = pd.DataFrame(filas)
    resumen = res_df.groupby("modelo", sort=False).agg(
        Efectividad_Top20_media=("efectividad_top20", lambda s: f"{100 * s.mean():.2f} %"),
        Captura_abs_media=("captura_abs", lambda s: f"{100 * s.mean():.2f} %"),
        AUC_medio=("auc", lambda s: round(float(s.mean()), 4)),
        PR_AUC_medio=("pr_auc", lambda s: round(float(s.mean()), 4)),
        Efect_Top20_AlDia=("efect_al_dia", lambda s: f"{100 * s.mean():.2f} %"),
        AUC_AlDia_medio=("auc_al_dia", lambda s: round(float(s.mean()), 4)),
    ).reset_index()

    dur = time.perf_counter() - t0
    lineas = [
        "# Evaluación de Pipeline en Cascada con Micro-dinámica y Z-scores propios",
        "",
        f"Evaluado en rolling-origin (`semanas 39` a `43`) en `{dur:.1f} s` con `{len(cols_cat)}` características.",
        "",
        resumen.to_markdown(index=False),
        "",
        "## Detalle semana a semana",
        res_df.round(4).to_markdown(index=False),
    ]
    REPORTE_CASCADA_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(resumen.to_string(index=False))


if __name__ == "__main__":
    main()
