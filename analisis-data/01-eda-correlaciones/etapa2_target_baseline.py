"""Etapa 2: Anatomía del target y construcción del baseline estrictamente financiero."""

from __future__ import annotations

import numpy as np
import pandas as pd


def analizar_anatomia_target(pagos: pd.DataFrame) -> dict[str, pd.DataFrame | dict]:
    """Descompone el atraso >= 7 días por semana y distingue mora nueva vs recurrente."""
    obs = pagos[pagos["target_observable"]].sort_values(["codigo_cliente", "fecha_esperada"]).copy()
    obs["atraso_previo_1w"] = obs.groupby("codigo_cliente")["atraso_7d_o_mas"].shift(1)

    obs["tipo_mora"] = np.where(
        obs["atraso_7d_o_mas"] == 0,
        "Sin atraso >= 7d",
        np.where(obs["atraso_previo_1w"].fillna(0) == 1, "Mora recurrente", "Mora nueva"),
    )

    por_semana = obs.groupby("semana_iso").agg(
        cuotas=("num_cuota", "count"),
        atrasos=("atraso_7d_o_mas", "sum"),
        tasa_atraso_pct=("atraso_7d_o_mas", lambda s: round(100.0 * s.mean(), 2)),
        mora_nueva=("tipo_mora", lambda s: int((s == "Mora nueva").sum())),
        mora_recurrente=("tipo_mora", lambda s: int((s == "Mora recurrente").sum())),
    )

    resumen = {
        "total_observables": int(len(obs)),
        "tasa_base_pct": round(100.0 * obs["atraso_7d_o_mas"].mean(), 2),
        "total_mora_nueva": int((obs["tipo_mora"] == "Mora nueva").sum()),
        "total_mora_recurrente": int((obs["tipo_mora"] == "Mora recurrente").sum()),
        "tasa_en_fraccionadas_pct": round(
            100.0 * obs.loc[obs["es_fraccionada"], "atraso_7d_o_mas"].mean(), 2
        )
        if obs["es_fraccionada"].any()
        else 0.0,
    }
    return {"resumen": resumen, "por_semana": por_semana.reset_index()}


def construir_features_financieras_previas(pagos: pd.DataFrame) -> pd.DataFrame:
    """Construye variables estrictamente anteriores a fecha_esperada (sin fuga temporal).

    Solo se consideran pagos efectivamente realizados antes de la fecha esperada
    de la cuota actual.
    """
    df = pagos.sort_values(["codigo_cliente", "fecha_esperada"]).copy()
    registros = []

    for cliente, g in df.groupby("codigo_cliente", sort=False):
        g = g.reset_index(drop=True)
        for idx, row in g.iterrows():
            t_cuota = row["fecha_esperada"]
            # Cuotas previas cuyo vencimiento es estrictamente anterior a t_cuota
            prev = g.iloc[:idx]
            prev_valid = prev[prev["fecha_esperada"] < t_cuota]

            # Pagos conocidos antes de t_cuota
            atraso_conocido = prev_valid.copy()
            fue_completada_antes = (
                atraso_conocido["fecha_completado"].notna()
                & (atraso_conocido["fecha_completado"] < t_cuota)
            )
            dias_transcurridos_prev = (t_cuota - atraso_conocido["fecha_esperada"]).dt.days
            atraso_conocido_7d = (
                (~atraso_conocido["es_refinanciada"])
                & (
                    (fue_completada_antes & (atraso_conocido["dias_atraso"] >= 7))
                    | ((~fue_completada_antes) & (dias_transcurridos_prev > 7))
                )
            )

            # Intermitencia de pagos: dispersión de días hasta el primer pago conocido antes de t_cuota
            primer_pago_antes = (
                atraso_conocido["fecha_primer_pago"].notna()
                & (atraso_conocido["fecha_primer_pago"] < t_cuota)
            )
            dias_pp = atraso_conocido.loc[primer_pago_antes, "dias_hasta_primer_pago"].dropna()

            # Racha reciente de atrasos o pagos parciales conocidos antes de t_cuota
            ult2 = atraso_conocido_7d.tail(2)
            racha_fraccionada = prev_valid["es_fraccionada"].tail(2).sum()

            registros.append(
                {
                    "codigo_cliente": cliente,
                    "codigo_unidad": row["codigo_unidad"],
                    "num_cuota": row["num_cuota"],
                    "fecha_esperada": t_cuota,
                    "semana_iso": row["semana_iso"],
                    "target_observable": row["target_observable"],
                    "atraso_7d_o_mas": row["atraso_7d_o_mas"],
                    "fin_cuotas_previas": int(len(prev_valid)),
                    "fin_tasa_atraso_prev": float(atraso_conocido_7d.mean()) if len(prev_valid) > 0 else np.nan,
                    "fin_atrasos_ult2": int(ult2.sum()) if len(ult2) > 0 else 0,
                    "fin_dias_primer_pago_media": float(dias_pp.mean()) if len(dias_pp) > 0 else np.nan,
                    "fin_dias_primer_pago_std": float(dias_pp.std(ddof=0)) if len(dias_pp) > 1 else np.nan,
                    "fin_intermitencia_cv": (
                        float(dias_pp.std(ddof=0) / (abs(dias_pp.mean()) + 1.0))
                        if len(dias_pp) > 1
                        else np.nan
                    ),
                    "fin_racha_fraccionada_2w": int(racha_fraccionada),
                    "fin_antiguedad_cuota": int(row["num_cuota"]),
                }
            )

    return pd.DataFrame(registros)
