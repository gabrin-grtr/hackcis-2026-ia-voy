"""Perfil de un vehículo para la web: series diarias de GPS, historial semanal y comparación con la flota.

Nunca incluye ubicaciones, zonas ni rutas (Ley 29733): solo indicadores de actividad agregados por día.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any

import pandas as pd

DIAS_SERIE = 28

# Señales que explican el riesgo, con el sentido en que empeoran.
COMPARACIONES = [
    ("ruta_ritmo_km_semanal_frente_a_mes", "Ritmo de esta semana frente a su mes", "bajo", "{:.0%}"),
    ("taxeo_impulso_kilometraje_vispera_cuota", "Actividad en los 2 días antes de pagar", "bajo", "{:.0%}"),
    ("leasing_demora_media_primer_pago_dias", "Días que suele demorar en pagar", "alto", "{:.1f} días"),
    ("leasing_irregularidad_dias_pago", "Irregularidad en su día de pago", "alto", "{:.1f} días"),
    ("mecanica_dias_bateria_baja_28d", "Días con batería baja en el mes", "alto", "{:.0f} días"),
    ("leasing_tasa_incumplimiento_previo", "Cuotas anteriores con atraso", "alto", "{:.0%}"),
]

DIAS_SEMANA = [("lun", "Lun"), ("mar", "Mar"), ("mie", "Mié"), ("jue", "Jue"), ("vie", "Vie"), ("sab", "Sáb"), ("dom", "Dom")]


def _num(valor: Any) -> float | None:
    try:
        numero = float(valor)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(numero) else numero


def _leer_parquet(ruta: Path) -> pd.DataFrame | None:
    if not ruta.exists():
        return None
    try:
        return pd.read_parquet(ruta)
    except (ImportError, ValueError, OSError):
        return None


class FuenteGps:
    """Carga las tablas diarias de GPS que viven junto a la salida del Bloque 1, si existen."""

    def __init__(self, carpeta: Path | None):
        self.diario = self.micro = None
        if carpeta is None:
            return
        diario = _leer_parquet(carpeta / "gps_diario.parquet")
        micro = _leer_parquet(carpeta / "gps_microdinamica_diaria.parquet")
        if diario is not None:
            diario["dia"] = pd.to_datetime(diario["dia"])
            self.diario = diario.set_index("codigo_unidad")
        if micro is not None:
            micro["dia"] = pd.to_datetime(micro["dia"])
            self.micro = micro.set_index("codigo_unidad")

    @property
    def disponible(self) -> bool:
        return self.diario is not None

    def serie(self, unidad: str, hasta: pd.Timestamp) -> list[dict[str, Any]]:
        if self.diario is None or unidad not in self.diario.index:
            return []
        desde = hasta - pd.Timedelta(days=DIAS_SERIE)
        d = self.diario.loc[[unidad]]
        d = d[(d["dia"] >= desde) & (d["dia"] < hasta)]
        if self.micro is not None and unidad in self.micro.index:
            m = self.micro.loc[[unidad], ["dia", "n_viajes_dia", "horas_drive_dia", "hora_primer_viaje"]]
            d = d.merge(m, on="dia", how="left")
        filas = []
        for f in d.sort_values("dia").to_dict("records"):
            sin_senal = bool(f.get("sin_reportes")) or (_num(f.get("puntos_gps")) or 0) == 0
            filas.append({
                "dia": f["dia"].date().isoformat(),
                "sin_senal": sin_senal,
                "km": None if sin_senal else _num(f.get("km_recorridos")),
                "viajes": None if sin_senal else _num(f.get("n_viajes_dia")),
                "horas": None if sin_senal else _num(f.get("horas_drive_dia")),
                "primer_viaje": None if sin_senal else _num(f.get("hora_primer_viaje")),
                "bateria": _num(f.get("bateria_ext_min_v")),
            })
        return filas


class FuenteGpsDemo:
    """Serie sintética para el modo demostración, coherente con el ritmo del vehículo."""

    disponible = True

    def __init__(self, entrada: pd.DataFrame):
        self.ritmos = entrada.groupby("codigo_unidad")["ruta_ritmo_km_semanal_frente_a_mes"].last().to_dict()

    def serie(self, unidad: str, hasta: pd.Timestamp) -> list[dict[str, Any]]:
        from src.motor_cobranza.datos_prueba import serie_gps_demo

        return serie_gps_demo(unidad, hasta, self.ritmos.get(unidad))


def _percentil(serie: pd.Series, valor: float) -> float:
    datos = serie.dropna()
    if datos.empty:
        return float("nan")
    return float((datos < valor).mean() + 0.5 * (datos == valor).mean())


def construir_perfil(
    unidad: str,
    entrada: pd.DataFrame,
    gestion: pd.DataFrame,
    gps: FuenteGps,
) -> dict[str, Any] | None:
    filas_unidad = entrada[entrada["codigo_unidad"] == unidad]
    ficha = gestion[gestion["codigo_unidad"] == unidad]
    if filas_unidad.empty or ficha.empty:
        return None
    ficha_actual = ficha.iloc[0]
    semana = ficha_actual.get("semana_iso")
    actual = filas_unidad[filas_unidad["semana_iso"] == semana].iloc[-1] if "semana_iso" in filas_unidad else filas_unidad.iloc[-1]
    flota = entrada[entrada["semana_iso"] == semana] if "semana_iso" in entrada else entrada

    comparacion = []
    for columna, nombre, peor, formato in COMPARACIONES:
        if columna not in entrada.columns:
            continue
        valor = _num(actual.get(columna))
        if valor is None:
            continue
        pct = _percentil(flota[columna], valor)
        mediana = _num(flota[columna].median())
        riesgo = pct if peor == "alto" else 1 - pct
        comparacion.append({
            "senal": nombre,
            "valor": formato.format(valor),
            "mediana_flota": formato.format(mediana) if mediana is not None else "",
            "peor_que": round(riesgo, 3),
        })
    comparacion.sort(key=lambda c: -c["peor_que"])

    historial = []
    columnas_prob = [c for c in ("mod_prob_final_bloque1",) if c in filas_unidad.columns]
    for f in filas_unidad.sort_values("semana_iso").to_dict("records") if "semana_iso" in filas_unidad else []:
        atraso = _num(f.get("atraso_7d_o_mas"))
        observable = f.get("target_observable", True)
        # La semana que se está gestionando todavía no tiene resultado para el analista.
        if f["semana_iso"] == semana:
            atraso = None
        historial.append({
            "semana": int(f["semana_iso"]),
            "fecha": str(f.get("fecha_esperada", ""))[:10],
            "probabilidad": _num(f.get(columnas_prob[0])) if columnas_prob else None,
            "atraso": None if atraso is None or observable is False else bool(atraso),
            "ritmo": _num(f.get("ruta_ritmo_km_semanal_frente_a_mes")),
        })

    turnos = {
        "Mañana": _num(actual.get("taxeo_porcentaje_turno_manana_28d")),
        "Tarde": _num(actual.get("taxeo_porcentaje_turno_tarde_28d")),
        "Madrugada": _num(actual.get("taxeo_porcentaje_manejo_madrugada_28d")),
    }
    por_dia = [{"dia": nombre, "km": _num(actual.get(f"h4_km_{corto}_28d"))} for corto, nombre in DIAS_SEMANA]

    hasta = pd.to_datetime(actual.get("fecha_esperada"), errors="coerce")
    serie = gps.serie(unidad, hasta) if not pd.isna(hasta) else []

    return {
        "codigo_unidad": unidad,
        "semana": int(semana) if semana is not None else None,
        "fecha_esperada": str(actual.get("fecha_esperada", ""))[:10],
        "resumen": {
            "km_mes": _num(actual.get("ruta_kilometraje_acumulado_28d")),
            "cuota_contrato": _num(actual.get("leasing_numero_cuota_contrato")),
            "carril": actual.get("carril_cliente"),
        },
        "serie_diaria": serie,
        "gps_disponible": gps.disponible,
        "historial": historial,
        "comparacion": comparacion,
        "turnos": {k: v for k, v in turnos.items() if v is not None},
        "km_por_dia": [d for d in por_dia if d["km"] is not None],
    }
