"""Genera una salida sintética con las mismas columnas que exporta el Bloque 1.

Sirve para desarrollar y probar el Bloque 2 sin tocar los datos reales. No representa a ningún cliente.
"""

from __future__ import annotations

import zlib

import numpy as np
import pandas as pd

SEMILLA = 42


def generar(n_contratos: int = 120, semanas: tuple[int, ...] = (45, 46), semilla: int = SEMILLA) -> pd.DataFrame:
    rng = np.random.default_rng(semilla)
    filas = []
    for semana in semanas:
        lunes = pd.Timestamp.fromisocalendar(2026, semana, 1)
        for i in range(n_contratos):
            con_mora = rng.random() < 0.35
            turno = rng.dirichlet([3, 2, 1])
            km_mes = rng.uniform(900, 4200)
            prob = float(np.clip(rng.beta(2, 6) + (0.3 if con_mora else 0), 0, 1))
            filas.append({
                "codigo_cliente": f"CLI{i:04d}",
                "codigo_unidad": f"UNI{i:04d}",
                # Cada contrato va en una etapa distinta de su plazo (sin tocar la secuencia aleatoria).
                "num_cuota": 2 + zlib.crc32(f"UNI{i:04d}".encode()) % 90 + semana - semanas[0],
                "fecha_esperada": (lunes + pd.Timedelta(days=int(rng.integers(0, 7)))).date().isoformat(),
                "semana_iso": semana,
                "mod_prob_final_bloque1": prob,
                "atraso_7d_o_mas": int(rng.random() < prob),
                "target_observable": True,
                "carril_cliente": "Con mora previa" if con_mora else "Al dia",
                "impaga_al_momento_prev": int(con_mora and rng.random() < 0.5),
                "leasing_tasa_incumplimiento_previo": float(rng.uniform(0.1, 0.6)) if con_mora else 0.0,
                "leasing_atrasos_ultimas_2_cuotas": int(rng.integers(0, 3)) if con_mora else 0,
                "leasing_demora_media_primer_pago_dias": float(rng.uniform(-1, 8 if con_mora else 2)),
                "leasing_cuotas_fraccionadas_recientes": int(rng.random() < 0.08),
                "mecanica_dias_bateria_baja_28d": int(rng.choice([0, 0, 0, 0, 1, 3])),
                "mecanica_voltaje_min_bateria_principal_28d": float(rng.uniform(9.8, 12.8)),
                "h14_firma_evasion_7d": float(rng.choice([0, 0, 0, 0, 0, 0, 0, 0, 0, 1])),
                "h14_sin_gnss_frac_7d": float(rng.uniform(0, 0.6)),
                "z_unidad_km_7d": float(rng.normal(0, 1)),
                "z_unidad_viajes_7d": float(rng.normal(0, 1)),
                "ruta_ritmo_km_semanal_frente_a_mes": float(rng.normal(1, 0.2)),
                "taxeo_impulso_kilometraje_vispera_cuota": float(rng.normal(1, 0.3)),
                "ruta_kilometraje_acumulado_28d": km_mes,
                "ruta_variabilidad_diaria_km_28d": float(km_mes / 28 * rng.uniform(0.2, 0.9)),
                "taxeo_predominio_madrugada_sobre_dia_28d": float(rng.exponential(0.5)),
                "ruta_cambio_zonas_ultima_semana": float(rng.uniform(0, 0.5)),
                "taxeo_porcentaje_turno_manana_28d": float(turno[0]),
                "taxeo_porcentaje_turno_tarde_28d": float(turno[1]),
                "taxeo_porcentaje_manejo_madrugada_28d": float(turno[2]),
                "leasing_numero_cuota_contrato": int(rng.integers(1, 30)),
                "leasing_irregularidad_dias_pago": float(rng.exponential(1.5 if con_mora else 0.8)),
                "taxeo_aprovechamiento_feriados_28d": float(rng.normal(1.0, 0.3)),
                **{f"h4_km_{d}_28d": float(km_mes / 28 * rng.uniform(0.5, 1.5)) for d in ("lun", "mar", "mie", "jue", "vie", "sab", "dom")},
            })
    return pd.DataFrame(filas)


def serie_gps_demo(unidad: str, hasta: pd.Timestamp, ritmo: float | None, dias: int = 28) -> list[dict]:
    """Serie diaria sintética y coherente con el ritmo del vehículo, para el modo demostración."""
    rng = np.random.default_rng(zlib.crc32(unidad.encode()))
    base = rng.uniform(70, 160)
    caida = 1.0 if ritmo is None else float(np.clip(ritmo, 0.3, 1.5))
    filas = []
    for i in range(dias, 0, -1):
        dia = hasta - pd.Timedelta(days=i)
        factor = caida if i <= 7 else 1.0
        sin_senal = rng.random() < 0.04
        km = None if sin_senal else float(max(0, rng.normal(base * factor, base * 0.25)))
        filas.append({
            "dia": dia.date().isoformat(),
            "sin_senal": sin_senal,
            "km": km,
            "viajes": None if sin_senal else float(max(0, round((km or 0) / rng.uniform(7, 11)))),
            "horas": None if sin_senal else float(max(0, (km or 0) / rng.uniform(14, 20))),
            "primer_viaje": None if sin_senal else float(rng.normal(6.5, 1.2)),
            "bateria": float(rng.normal(12.1, 0.5)),
        })
    return filas
