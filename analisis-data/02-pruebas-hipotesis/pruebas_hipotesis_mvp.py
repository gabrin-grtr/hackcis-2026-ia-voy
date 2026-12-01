"""Pruebas estadísticas de nuevas hipótesis de negocio para el MVP de Compa."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats


ROOT = Path(__file__).resolve().parents[2]
DATA_PROCESSED = ROOT / "data" / "processed"
OUT_JSON = ROOT / "analisis-data" / "02-pruebas-hipotesis" / "resultados_hipotesis_mvp.json"


def load_payments() -> pd.DataFrame:
    hist = pd.read_parquet(DATA_PROCESSED / "pagos_historia.parquet")
    ev = pd.read_parquet(DATA_PROCESSED / "pagos_evaluacion.parquet")
    df = pd.concat([hist, ev], ignore_index=True)
    df["fecha_esperada"] = pd.to_datetime(df["fecha_esperada"])
    df["fecha_completado"] = pd.to_datetime(df["fecha_completado"])
    df = df.sort_values(["codigo_cliente", "num_cuota"]).reset_index(drop=True)
    return df


def test_h1_fraccionamiento(pagos: pd.DataFrame) -> dict:
    """H1: Fraccionamiento temprano (<7d atraso) vs tardío (>=7d o refinanciada) y mora futura."""
    df = pagos.copy()
    df["next_atraso_7d"] = df.groupby("codigo_cliente")["atraso_7d_o_mas"].shift(-1)
    df["next_obs"] = df.groupby("codigo_cliente")["target_observable"].shift(-1)
    df["next2_atraso_7d"] = df.groupby("codigo_cliente")["atraso_7d_o_mas"].shift(-2)

    valid = df[df["target_observable"] & (df["next_obs"] == True)].copy()
    frac = valid[valid["es_fraccionada"] == True].copy()
    frac_temprana = frac[frac["dias_atraso"] < 7]
    frac_tardia = frac[frac["dias_atraso"] >= 7]
    refin = valid[valid["es_refinanciada"] == True]
    normal_atraso = valid[(~valid["es_fraccionada"]) & (~valid["es_refinanciada"]) & (valid["atraso_7d_o_mas"] == 1)]

    def rate(sub: pd.DataFrame, col: str = "next_atraso_7d") -> tuple[int, int, float]:
        s = sub[col].dropna()
        n = int(len(s))
        k = int(s.sum())
        return k, n, round(100.0 * k / n, 2) if n else 0.0

    k_t, n_t, r_t = rate(frac_temprana)
    k_d, n_d, r_d = rate(frac_tardia)
    k_r, n_r, r_r = rate(refin)
    k_n, n_n, r_n = rate(normal_atraso)

    _, p_val = stats.fisher_exact([[k_t, max(n_t - k_t, 0)], [k_d, max(n_d - k_d, 0)]]) if n_t and n_d else (1.0, 1.0)
    _, p_vs_norm = stats.fisher_exact([[k_t, max(n_t - k_t, 0)], [k_n, max(n_n - k_n, 0)]]) if n_t and n_n else (1.0, 1.0)

    return {
        "total_cuotas_fraccionadas": int((pagos["es_fraccionada"] == True).sum()),
        "total_cuotas_refinanciadas": int((pagos["es_refinanciada"] == True).sum()),
        "frac_temprana_mora_siguiente": {"mora": k_t, "n": n_t, "tasa_pct": r_t},
        "frac_tardia_mora_siguiente": {"mora": k_d, "n": n_d, "tasa_pct": r_d},
        "refinanciada_mora_siguiente": {"mora": k_r, "n": n_r, "tasa_pct": r_r},
        "mora_sin_fraccionar_siguiente": {"mora": k_n, "n": n_n, "tasa_pct": r_n},
        "fisher_p_temprana_vs_tardia": float(p_val),
        "fisher_p_temprana_vs_mora_sin_frac": float(p_vs_norm),
    }


def test_h2_esfuerzo_vispera(pagos: pd.DataFrame, gps: pd.DataFrame) -> dict:
    """H2: Clientes sanos con caída >25% km en días t-7..t-4: ¿recuperan en víspera (t-3..t-1) o caen en mora?"""
    obs = pagos[pagos["target_observable"] & (pagos["fecha_esperada"] >= "2026-09-22")].copy()
    obs["prev_mora"] = obs.groupby("codigo_cliente")["atraso_7d_o_mas"].shift(1).fillna(0)
    sanos = obs[obs["prev_mora"] == 0].copy()

    gps_idx = gps.set_index(["codigo_unidad", "dia"]).sort_index()
    # Precompute 28d rolling baseline per unit
    gps_sorted = gps.sort_values(["codigo_unidad", "dia"]).copy()
    gps_sorted["km_base_28d"] = (
        gps_sorted.groupby("codigo_unidad")["km_recorridos"]
        .transform(lambda s: s.shift(7).rolling(28, min_periods=10).mean())
    )
    base_map = gps_sorted.set_index(["codigo_unidad", "dia"])["km_base_28d"].to_dict()
    km_map = gps_sorted.set_index(["codigo_unidad", "dia"])["km_recorridos"].to_dict()

    records = []
    for row in sanos.itertuples(index=False):
        u = row.codigo_unidad
        f = row.fecha_esperada
        base = base_map.get((u, f), np.nan)
        if not np.isfinite(base) or base < 20:
            continue
        early_kms = [km_map.get((u, f - pd.Timedelta(days=d)), np.nan) for d in (7, 6, 5, 4)]
        late_kms = [km_map.get((u, f - pd.Timedelta(days=d)), np.nan) for d in (3, 2, 1)]
        early_mean = np.nanmean(early_kms)
        late_mean = np.nanmean(late_kms)
        if not np.isfinite(early_mean) or not np.isfinite(late_mean):
            continue
        early_ratio = early_mean / base
        late_ratio = late_mean / base
        records.append({
            "atraso_7d": int(row.atraso_7d_o_mas),
            "early_drop_25": early_ratio < 0.75,
            "late_recovered_90": late_ratio >= 0.90,
            "early_ratio": early_ratio,
            "late_ratio": late_ratio,
        })

    res = pd.DataFrame(records)
    dropped = res[res["early_drop_25"]]
    stable = res[~res["early_drop_25"]]
    rec = dropped[dropped["late_recovered_90"]]
    not_rec = dropped[~dropped["late_recovered_90"]]

    _, p_drop = stats.fisher_exact([
        [int(dropped["atraso_7d"].sum()), int((1 - dropped["atraso_7d"]).sum())],
        [int(stable["atraso_7d"].sum()), int((1 - stable["atraso_7d"]).sum())],
    ])
    _, p_rec = stats.fisher_exact([
        [int(rec["atraso_7d"].sum()), int((1 - rec["atraso_7d"]).sum())],
        [int(not_rec["atraso_7d"].sum()), int((1 - not_rec["atraso_7d"]).sum())],
    ]) if len(rec) and len(not_rec) else (1.0, 1.0)

    return {
        "n_cuotas_evaluadas": int(len(res)),
        "con_caida_temprana_25pct": int(len(dropped)),
        "pct_que_recupera_en_vispera": round(100.0 * len(rec) / len(dropped), 2) if len(dropped) else 0.0,
        "mora_si_estable": round(100.0 * stable["atraso_7d"].mean(), 2),
        "mora_si_caida_temprana": round(100.0 * dropped["atraso_7d"].mean(), 2),
        "mora_si_recupera_vispera": round(100.0 * rec["atraso_7d"].mean(), 2) if len(rec) else 0.0,
        "mora_si_no_recupera_vispera": round(100.0 * not_rec["atraso_7d"].mean(), 2) if len(not_rec) else 0.0,
        "fisher_p_caida_vs_estable": float(p_drop),
        "fisher_p_recupera_vs_no": float(p_rec),
    }


def test_h3_causa_raiz(pagos: pd.DataFrame, gps: pd.DataFrame, micro: pd.DataFrame) -> dict:
    """H3: De las moras en clientes sanos, qué % tiene señal técnica/mecánica vs solo baja comercial."""
    obs = pagos[pagos["target_observable"] & (pagos["fecha_esperada"] >= "2026-09-22")].copy()
    obs["prev_mora"] = obs.groupby("codigo_cliente")["atraso_7d_o_mas"].shift(1).fillna(0)
    sanos = obs[obs["prev_mora"] == 0].copy()

    g = gps.merge(micro, on=["dia", "codigo_unidad"], how="left").sort_values(["codigo_unidad", "dia"])
    # 7d window strictly before fecha_esperada
    rows = []
    g_by_unit = {u: df_u for u, df_u in g.groupby("codigo_unidad")}
    for r in sanos.itertuples(index=False):
        df_u = g_by_unit.get(r.codigo_unidad)
        if df_u is None:
            continue
        w7 = df_u[(df_u["dia"] >= r.fecha_esperada - pd.Timedelta(days=7)) & (df_u["dia"] < r.fecha_esperada)]
        w28 = df_u[(df_u["dia"] >= r.fecha_esperada - pd.Timedelta(days=35)) & (df_u["dia"] < r.fecha_esperada - pd.Timedelta(days=7))]
        if len(w7) < 5 or len(w28) < 10:
            continue
        bat_baja = bool((w7["bat_ext_min"] < 10.5).any())
        offline_alto = bool((w7["ev_offline_hrs"].sum() >= 12.0) or (w7["sin_reportes"].mean() >= 0.30))
        parada_total = bool((w7["km_recorridos"] < 5.0).sum() >= 2)
        tecnica = bat_baja or offline_alto or parada_total
        caida_comercial = bool(w7["km_recorridos"].mean() < 0.75 * max(w28["km_recorridos"].mean(), 1.0))
        rows.append({
            "atraso_7d": int(r.atraso_7d_o_mas),
            "tecnica": tecnica,
            "bat_baja": bat_baja,
            "offline_alto": offline_alto,
            "parada_total": parada_total,
            "caida_comercial": caida_comercial,
        })

    df_res = pd.DataFrame(rows)
    moras = df_res[df_res["atraso_7d"] == 1]
    cumplen = df_res[df_res["atraso_7d"] == 0]
    _, p_tec = stats.fisher_exact([
        [int(moras["tecnica"].sum()), int((~moras["tecnica"]).sum())],
        [int(cumplen["tecnica"].sum()), int((~cumplen["tecnica"]).sum())],
    ])
    return {
        "n_sanos_evaluados": int(len(df_res)),
        "n_moras_sanos": int(len(moras)),
        "moras_con_anomalia_tecnica_pct": round(100.0 * moras["tecnica"].mean(), 2),
        "cumplidos_con_anomalia_tecnica_pct": round(100.0 * cumplen["tecnica"].mean(), 2),
        "moras_solo_desaceleracion_comercial_pct": round(100.0 * ((~moras["tecnica"]) & moras["caida_comercial"]).mean(), 2),
        "moras_sin_senal_previa_gps_pct": round(100.0 * ((~moras["tecnica"]) & (~moras["caida_comercial"])).mean(), 2),
        "fisher_p_tecnica": float(p_tec),
    }


def test_h4_cascada_nov2_15(gps: pd.DataFrame) -> dict:
    """H4: Cohorte en vivo 2-15 nov (702 cuotas): salto de riesgo C1 -> C2 según caída 2-8 nov."""
    pred = pd.read_csv(DATA_PROCESSED / "predicciones_cuota.csv")
    pred["fecha_esperada"] = pd.to_datetime(pred["fecha_esperada"])
    # Map cliente -> unidad from pagos_evaluacion
    ev = pd.read_parquet(DATA_PROCESSED / "pagos_evaluacion.parquet")[["codigo_cliente", "codigo_unidad"]].drop_duplicates()
    pred = pred.merge(ev, on="codigo_cliente", how="left")

    # Compare GPS 2-8 nov vs 28d baseline (Oct 4-31)
    g_base = gps[(gps["dia"] >= "2026-10-04") & (gps["dia"] <= "2026-10-31")].groupby("codigo_unidad")["km_recorridos"].mean()
    g_nov1 = gps[(gps["dia"] >= "2026-11-02") & (gps["dia"] <= "2026-11-08")].groupby("codigo_unidad")["km_recorridos"].mean()

    c1 = pred[pred["fecha_esperada"] <= "2026-11-08"][["codigo_cliente", "codigo_unidad", "probabilidad"]].rename(columns={"probabilidad": "p_c1"})
    c2 = pred[pred["fecha_esperada"] > "2026-11-08"][["codigo_cliente", "probabilidad"]].rename(columns={"probabilidad": "p_c2"})
    pair = c1.merge(c2, on="codigo_cliente", how="inner")
    pair["km_base"] = pair["codigo_unidad"].map(g_base)
    pair["km_nov1"] = pair["codigo_unidad"].map(g_nov1)
    pair["ratio_km"] = pair["km_nov1"] / pair["km_base"].replace(0, np.nan)
    pair["delta_p"] = pair["p_c2"] - pair["p_c1"]

    drop25 = pair[pair["ratio_km"] < 0.75]
    stable = pair[pair["ratio_km"] >= 0.75]

    _, p_mw = stats.mannwhitneyu(drop25["delta_p"].dropna(), stable["delta_p"].dropna(), alternative="greater")

    top20_thresh = float(pred["probabilidad"].quantile(0.80))
    return {
        "n_clientes_sanos": int(len(pair)),
        "n_cuotas_totales": int(len(pred)),
        "cuotas_prepagadas_prob_0": int((pred["probabilidad"] == 0.0).sum()),
        "umbral_top_20_prob": round(top20_thresh, 4),
        "n_alertas_top_20": int((pred["probabilidad"] >= top20_thresh).sum()),
        "clientes_caida_25pct_nov2_8": int(len(drop25)),
        "delta_prob_medio_con_caida": round(float(drop25["delta_p"].mean()), 4),
        "delta_prob_medio_estables": round(float(stable["delta_p"].mean()), 4),
        "p_c2_media_con_caida": round(float(drop25["p_c2"].mean()), 4),
        "p_c2_media_estables": round(float(stable["p_c2"].mean()), 4),
        "mannwhitney_p_salto_c2": float(p_mw),
    }


def test_h5_autoregularizacion(pagos: pd.DataFrame) -> dict:
    """H5: Segmento de fricción leve (1-3 días atraso) vs 4-6 días vs >=7 días."""
    obs = pagos[pagos["target_observable"]].copy()
    obs["tramo"] = pd.cut(
        obs["dias_atraso"],
        bins=[-999, 0, 3, 6, 9999],
        labels=["puntual_0d", "friccion_1_3d", "alerta_4_6d", "mora_7d_mas"],
    )
    obs["next_mora"] = obs.groupby("codigo_cliente")["atraso_7d_o_mas"].shift(-1)
    obs["next_obs"] = obs.groupby("codigo_cliente")["target_observable"].shift(-1)

    resumen = {}
    for tramo, grp in obs.groupby("tramo", observed=False):
        nxt = grp[grp["next_obs"] == True]["next_mora"].dropna()
        resumen[str(tramo)] = {
            "n_cuotas": int(len(grp)),
            "pct_total": round(100.0 * len(grp) / len(obs), 2),
            "mora_cuota_siguiente_pct": round(100.0 * nxt.mean(), 2) if len(nxt) else 0.0,
        }
    return resumen


def main() -> None:
    pagos = load_payments()
    gps = pd.read_parquet(DATA_PROCESSED / "gps_diario_avanzado_8nov.parquet")
    gps["dia"] = pd.to_datetime(gps["dia"])
    micro = pd.read_parquet(DATA_PROCESSED / "gps_microdinamica_diaria_8nov.parquet")
    micro["dia"] = pd.to_datetime(micro["dia"])

    results = {
        "H1_fraccionamiento_preventivo_vs_reactivo": test_h1_fraccionamiento(pagos),
        "H2_esfuerzo_vispera": test_h2_esfuerzo_vispera(pagos, gps),
        "H3_causa_raiz_tecnica_vs_comercial": test_h3_causa_raiz(pagos, gps, micro),
        "H4_cascada_cohorte_nov2_15": test_h4_cascada_nov2_15(gps),
        "H5_autoregularizacion_tramos_atraso": test_h5_autoregularizacion(pagos),
    }

    OUT_JSON.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(results, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
