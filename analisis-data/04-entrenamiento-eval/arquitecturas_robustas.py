"""Arquitecturas robustas multimodales y de ranking para el Bloque 1.

Evalúa en validación cronológica rolling-origin (semanas 39 a 43):
1. CatBoostClassifier (con variables categóricas de macro-zona + 35 numéricas).
2. LGBMRanker (Learning-to-Rank semanal con LambdaMART).
3. Red Neuronal Multimodal (CNN 1D Multi-escala + BiGRU + Atención sobre 28 días + ResNet Tabular).
4. Super-Ensamble Multimodal (CatBoost + XGBoost + LGBMRanker + Red Multimodal).
"""

from __future__ import annotations

import pickle
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from catboost import CatBoostClassifier
from lightgbm import LGBMRanker
from sklearn.impute import SimpleImputer
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.preprocessing import RobustScaler
from torch.utils.data import DataLoader, TensorDataset
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))

from src.pipeline_ia.config_modelo import COLS_5_PAGOS, MAESTRO_PATH, MODELS_DIR, RANDOM_SEED

GPS_AVZ_PATH = ROOT / "data/processed/gps_diario_avanzado.parquet"
REPORTE_ROB_PATH = ROOT / "analisis-data/04-entrenamiento-eval/REPORTE_ARQUITECTURAS_ROBUSTAS.md"

CANALES_SECUENCIA = [
    "km_recorridos",
    "vel_media",
    "frac_mov",
    "frac_mov_madrugada",
    "frac_mov_manana",
    "bat_ext_min",
    "sin_reportes",
    "ev_offline_cnt",
    "ev_stop_hrs",
    "mal_uso_noche_cnt",
]


def _set_seeds(seed: int = RANDOM_SEED) -> None:
    np.random.seed(seed)
    torch.manual_seed(seed)


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float]:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    techo = min(n_top, tot_pos) / tot_pos
    cap_abs = float(y_true[idx_top].sum() / tot_pos)
    return cap_abs / techo, cap_abs


def construir_tensores_28d(df_maestro: pd.DataFrame, gps: pd.DataFrame) -> np.ndarray:
    """Construye tensor [N, 28, C] con los 28 días previos a cada cuota (sin fuga temporal)."""
    g = gps.copy()
    g["dia_dt"] = pd.to_datetime(g["dia"])
    # Llenar NaNs de secuencia con 0 (sin_reportes=1 ya actúa como máscara explícita en canal 6)
    mat_por_unidad = {}
    for u, gu in g.groupby("codigo_unidad"):
        gu = gu.sort_values("dia_dt")
        mat_por_unidad[u] = (
            gu["dia_dt"].to_numpy(),
            gu[CANALES_SECUENCIA].fillna(0.0).to_numpy(dtype=np.float32),
        )

    N = len(df_maestro)
    C = len(CANALES_SECUENCIA)
    X_seq = np.zeros((N, 28, C), dtype=np.float32)

    for i, row in enumerate(df_maestro.itertuples()):
        u = row.codigo_unidad
        if u not in mat_por_unidad:
            continue
        dias_u, vals_u = mat_por_unidad[u]
        t_fin = np.datetime64(row.fecha_esperada)
        t_ini = t_fin - np.timedelta64(28, "D")
        mask = (dias_u >= t_ini) & (dias_u < t_fin)
        sub = vals_u[mask]
        if len(sub) > 0:
            k = min(len(sub), 28)
            X_seq[i, 28 - k :, :] = sub[-k:]

    return X_seq


class RedMultimodalRiesgo(nn.Module):
    """CNN 1D multi-escala + BiGRU + Atención sobre 28d fusionada con ResNet Tabular."""

    def __init__(self, n_canales: int, n_tab: int) -> None:
        super().__init__()
        self.conv3 = nn.Conv1d(n_canales, 24, kernel_size=3, padding=1)
        self.conv7 = nn.Conv1d(n_canales, 24, kernel_size=7, padding=3)
        self.norm_seq = nn.LayerNorm(48)
        self.gru = nn.GRU(48, 32, batch_first=True, bidirectional=True)
        self.attn = nn.Linear(64, 1)

        # Rama tabular tipo ResNet
        self.tab_in = nn.Sequential(nn.Linear(n_tab, 64), nn.LayerNorm(64), nn.GELU(), nn.Dropout(0.25))
        self.tab_res = nn.Sequential(nn.Linear(64, 64), nn.LayerNorm(64), nn.GELU(), nn.Dropout(0.25), nn.Linear(64, 64))

        # Cabezal de fusión
        self.head = nn.Sequential(
            nn.Linear(64 + 64, 48),
            nn.LayerNorm(48),
            nn.GELU(),
            nn.Dropout(0.25),
            nn.Linear(48, 1),
        )

    def forward(self, x_seq: torch.Tensor, x_tab: torch.Tensor) -> torch.Tensor:
        # x_seq: [B, 28, C] -> [B, C, 28]
        xs = x_seq.transpose(1, 2)
        c3 = torch.relu(self.conv3(xs))
        c7 = torch.relu(self.conv7(xs))
        feat_seq = torch.cat([c3, c7], dim=1).transpose(1, 2)  # [B, 28, 48]
        feat_seq = self.norm_seq(feat_seq)
        gru_out, _ = self.gru(feat_seq)  # [B, 28, 64]
        w = torch.softmax(self.attn(gru_out), dim=1)
        ctx_seq = (gru_out * w).sum(dim=1)  # [B, 64]

        ht = self.tab_in(x_tab)
        ht = ht + self.tab_res(ht)
        fusion = torch.cat([ctx_seq, ht], dim=1)
        return self.head(fusion).squeeze(1)


def _entrenar_multimodal(
    X_seq_tr: np.ndarray,
    X_tab_tr: np.ndarray,
    y_tr: np.ndarray,
    X_seq_va: np.ndarray,
    X_tab_va: np.ndarray,
    epochs: int = 24,
) -> np.ndarray:
    """Normaliza ramas, entrena la red multimodal y predice probabilidades."""
    # Normalización por canal sobre train
    mean_s = X_seq_tr.mean(axis=(0, 1), keepdims=True)
    std_s = X_seq_tr.std(axis=(0, 1), keepdims=True) + 1e-5
    xs_tr = (X_seq_tr - mean_s) / std_s
    xs_va = (X_seq_va - mean_s) / std_s

    imp = SimpleImputer(strategy="median")
    sc = RobustScaler()
    xt_tr = np.clip(sc.fit_transform(imp.fit_transform(X_tab_tr)), -5.0, 5.0).astype(np.float32)
    xt_va = np.clip(sc.transform(imp.transform(X_tab_va)), -5.0, 5.0).astype(np.float32)

    ds = TensorDataset(torch.tensor(xs_tr), torch.tensor(xt_tr), torch.tensor(y_tr, dtype=torch.float32))
    dl = DataLoader(ds, batch_size=128, shuffle=True)

    model = RedMultimodalRiesgo(X_seq_tr.shape[2], xt_tr.shape[1])
    opt = torch.optim.AdamW(model.parameters(), lr=1.5e-3, weight_decay=2e-2)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=epochs)
    loss_fn = nn.BCEWithLogitsLoss()

    model.train()
    for _ in range(epochs):
        for b_seq, b_tab, b_y in dl:
            opt.zero_grad()
            logits = model(b_seq, b_tab)
            loss = loss_fn(logits, b_y)
            loss.backward()
            opt.step()
        sched.step()

    model.eval()
    with torch.no_grad():
        logits_va = model(torch.tensor(xs_va), torch.tensor(xt_va))
        probs = torch.sigmoid(logits_va).numpy()
    return probs


def _rank_norm(arr: np.ndarray) -> np.ndarray:
    order = np.argsort(np.argsort(arr))
    return (order + 0.5) / len(arr)


def main() -> None:
    _set_seeds()
    df = pd.read_parquet(MAESTRO_PATH)
    df["ruta_desviacion_ritmo_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df["taxeo_aprovechamiento_feriados_28d"] = df["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)
    df["ruta_macrozona_dominante_28d"] = df["ruta_macrozona_dominante_28d"].fillna("Desconocida").astype(str)

    gps = pd.read_parquet(GPS_AVZ_PATH)
    X_seq_all = construir_tensores_28d(df, gps)

    cols_num = [
        c for c in df.columns
        if pd.api.types.is_numeric_dtype(df[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]
    cols_cat_catboost = cols_num + ["ruta_macrozona_dominante_28d"]

    filas = []
    t0_all = time.perf_counter()

    for sem_val in [39, 40, 41, 42, 43]:
        idx_tr = (df["semana_iso"] < sem_val).to_numpy()
        idx_va = (df["semana_iso"] == sem_val).to_numpy()

        tr = df[idx_tr]
        va = df[idx_va]
        y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
        y_va = va["atraso_7d_o_mas"].to_numpy(int)
        mask_mn = (va["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

        # 0. Baseline solo pagos
        m_fin = CatBoostClassifier(iterations=250, depth=4, learning_rate=0.04, verbose=0, random_seed=RANDOM_SEED)
        m_fin.fit(tr[COLS_5_PAGOS], y_tr)
        p_fin = m_fin.predict_proba(va[COLS_5_PAGOS])[:, 1]

        # 1. CatBoost completo con macro-zona categórica
        m_cat = CatBoostClassifier(
            iterations=450, depth=6, learning_rate=0.035, l2_leaf_reg=6.0,
            cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED
        )
        m_cat.fit(tr[cols_cat_catboost], y_tr)
        p_cat = m_cat.predict_proba(va[cols_cat_catboost])[:, 1]

        # 2. XGBoost completo (35 vars)
        m_xgb = XGBClassifier(
            n_estimators=300, max_depth=4, learning_rate=0.03, subsample=0.85,
            colsample_bytree=0.8, reg_alpha=1.5, reg_lambda=6.0, eval_metric="logloss",
            random_state=RANDOM_SEED, n_jobs=-1
        ).fit(tr[cols_num], y_tr)
        p_xgb = m_xgb.predict_proba(va[cols_num])[:, 1]

        # 3. LGBMRanker semanal (LambdaMART)
        grp_tr = tr.groupby("semana_iso", sort=True).size().to_numpy()
        tr_sorted = tr.sort_values("semana_iso")
        m_rank = LGBMRanker(
            objective="lambdarank", n_estimators=220, learning_rate=0.03,
            num_leaves=15, min_child_samples=25, reg_lambda=5.0, random_state=RANDOM_SEED, verbose=-1
        ).fit(tr_sorted[cols_num], tr_sorted["atraso_7d_o_mas"].to_numpy(int), group=grp_tr)
        s_rank = m_rank.predict(va[cols_num])

        # 4. Red Neuronal Multimodal (CNN 1D + BiGRU + Attention + ResNet Tabular)
        p_nn = _entrenar_multimodal(
            X_seq_all[idx_tr], tr[cols_num].to_numpy(np.float32), y_tr,
            X_seq_all[idx_va], va[cols_num].to_numpy(np.float32),
        )

        # 5. Super-Ensamble Multimodal (por ranking normalizado para fusionar probabilidades y LambdaMART)
        p_super = (
            0.35 * _rank_norm(p_cat)
            + 0.30 * _rank_norm(p_xgb)
            + 0.20 * _rank_norm(s_rank)
            + 0.15 * _rank_norm(p_nn)
        )

        for nom, sc in [
            ("0. Baseline Solo Pagos", p_fin),
            ("1. CatBoost (36 vars + categórica)", p_cat),
            ("2. XGBoost (35 vars)", p_xgb),
            ("3. LGBMRanker LambdaMART (semanal)", s_rank),
            ("4. Red Multimodal (CNN+BiGRU+ResNet)", p_nn),
            ("5. Super-Ensamble Multimodal", p_super),
        ]:
            ef, cap = _recall_top_k(y_va, sc)
            ef_mn, _ = _recall_top_k(y_va[mask_mn], sc[mask_mn]) if y_va[mask_mn].sum() > 0 else (0.0, 0.0)
            filas.append({
                "semana_iso": sem_val,
                "modelo": nom,
                "efectividad_top20": ef,
                "captura_abs": cap,
                "auc": float(roc_auc_score(y_va, sc)),
                "pr_auc": float(average_precision_score(y_va, sc)),
                "efect_al_dia": ef_mn,
                "auc_al_dia": float(roc_auc_score(y_va[mask_mn], sc[mask_mn])) if y_va[mask_mn].sum() > 0 else np.nan,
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

    dur = time.perf_counter() - t0_all
    lineas = [
        "# Evaluación de arquitecturas robustas, ranking y red multimodal",
        "",
        f"Validación rolling-origin sobre `5` semanas (`39` a `43`), tiempo total de evaluación `{dur:.1f} s`.",
        "",
        resumen.to_markdown(index=False),
    ]
    REPORTE_ROB_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(resumen.to_string(index=False))
    print(f"\nTiempo total: {dur:.1f} s")


if __name__ == "__main__":
    main()
