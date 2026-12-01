"""Servicio del entregable oficial de Millennium (codigo_cliente,fecha_corte,probabilidad).

Expone los registros para tabla, estadísticas agregadas y el CSV exacto
de la plantilla oficial, manteniendo separado el dataset completo interno.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

RUTA_DEFECTO = Path("data/processed/entregable_millennium_2026-11-01.csv")
RUTA_CUOTAS_DEFECTO = Path("data/processed/predicciones_cuota.csv")
RUTA_PREVENCION_CUOTAS_DEFECTO = Path("data/processed/predicciones_cuota_multiobjetivo.csv")
FECHA_CORTE_DEFECTO = "2026-11-01"


def _nivel(prob: float) -> str:
    if prob >= 0.70:
        return "Crítico"
    if prob >= 0.45:
        return "Alto"
    if prob >= 0.20:
        return "Moderado"
    return "Bajo"


def cargar_tabla_entregable(entrada_respaldo: pd.DataFrame | None = None) -> tuple[pd.DataFrame, str]:
    """Carga el entregable oficial o construye un respaldo sintético desde `entrada_respaldo`."""
    ruta = Path(os.getenv("ENTREGABLE_RUTA", str(RUTA_DEFECTO)))
    if ruta.exists():
        df = pd.read_csv(ruta, usecols=["codigo_cliente", "fecha_corte", "probabilidad"])
        df["codigo_cliente"] = df["codigo_cliente"].astype(str)
        df["fecha_corte"] = df["fecha_corte"].astype(str)
        df["probabilidad"] = pd.to_numeric(df["probabilidad"], errors="coerce").fillna(0.0).clip(0.0, 1.0).round(4)
        return df.sort_values("codigo_cliente").reset_index(drop=True), ruta.name

    if entrada_respaldo is not None and not entrada_respaldo.empty:
        col_prob = "mod_prob_final_bloque1" if "mod_prob_final_bloque1" in entrada_respaldo.columns else "probabilidad"
        probs = pd.to_numeric(entrada_respaldo.get(col_prob, 0.25), errors="coerce").fillna(0.25)
        df = pd.DataFrame({
            "codigo_cliente": entrada_respaldo["codigo_cliente"].astype(str),
            "fecha_corte": FECHA_CORTE_DEFECTO,
            "probabilidad": probs.clip(0.0, 1.0).round(4),
        })
        df = df.groupby(["codigo_cliente", "fecha_corte"], as_index=False)["probabilidad"].max()
        return df.sort_values("codigo_cliente").reset_index(drop=True), "datos de demostración"

    return pd.DataFrame(columns=["codigo_cliente", "fecha_corte", "probabilidad"]), "vacío"


def _accion_sugerida(nivel: str) -> str:
    return {
        "Crítico": "Gestión prioritaria",
        "Alto": "Acuerdo preventivo",
        "Moderado": "Recordatorio amable",
        "Bajo": "Monitoreo",
    }.get(nivel, "Monitoreo")


def resumen_entregable(df: pd.DataFrame, origen: str, contexto: pd.DataFrame | None = None) -> dict[str, Any]:
    """Genera el payload JSON para tabla y estadísticas del frontend."""
    if df.empty:
        return {
            "fecha_corte": FECHA_CORTE_DEFECTO,
            "origen": origen,
            "columnas_csv": ["codigo_cliente", "fecha_corte", "probabilidad"],
            "estadisticas": {
                "total_clientes": 0,
                "probabilidad_media": 0.0,
                "probabilidad_mediana": 0.0,
                "probabilidad_p90": 0.0,
                "probabilidad_min": 0.0,
                "probabilidad_max": 0.0,
                "por_nivel": [],
                "histograma": [],
            },
            "registros": [],
        }

    probs = df["probabilidad"].to_numpy(float)
    niveles = df["probabilidad"].map(_nivel)
    orden_niveles = ["Crítico", "Alto", "Moderado", "Bajo"]
    conteos = niveles.value_counts()
    total = len(df)
    por_nivel = [
        {
            "nivel": niv,
            "cantidad": int(conteos.get(niv, 0)),
            "porcentaje": round(float(conteos.get(niv, 0)) / total * 100.0, 1),
        }
        for niv in orden_niveles
    ]

    bordes = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0001]
    etiquetas = ["0-20 %", "20-40 %", "40-60 %", "60-80 %", "80-100 %"]
    hist, _ = np.histogram(probs, bins=bordes)
    histograma = [{"rango": etq, "cantidad": int(cnt)} for etq, cnt in zip(etiquetas, hist)]

    vista = df.copy()
    vista["nivel_riesgo"] = niveles
    umbral_20 = float(np.quantile(probs, 0.80)) if total > 0 else 1.0
    vista["en_cupo_20"] = np.where(probs >= umbral_20, "Top 20 %", "Seguimiento")

    mapa_carril: dict[str, str] = {}
    if contexto is not None and not contexto.empty and {"codigo_cliente", "carril_cliente"} <= set(contexto.columns):
        sub_ctx = contexto[["codigo_cliente", "carril_cliente"]].dropna().drop_duplicates("codigo_cliente", keep="last")
        mapa_carril = {str(r.codigo_cliente): str(r.carril_cliente).replace("Al dia", "Al día") for r in sub_ctx.itertuples()}
    vista["situacion_previa"] = vista["codigo_cliente"].map(lambda c: mapa_carril.get(str(c), "—"))
    vista["accion_sugerida"] = vista["nivel_riesgo"].map(_accion_sugerida)
    vista = vista.sort_values(["probabilidad", "codigo_cliente"], ascending=[False, True]).reset_index(drop=True)

    return {
        "fecha_corte": str(df["fecha_corte"].iloc[0]),
        "origen": origen,
        "columnas_csv": ["codigo_cliente", "fecha_corte", "probabilidad"],
        "estadisticas": {
            "total_clientes": int(total),
            "probabilidad_media": round(float(np.mean(probs)), 4),
            "probabilidad_mediana": round(float(np.median(probs)), 4),
            "probabilidad_p90": round(float(np.percentile(probs, 90)), 4),
            "probabilidad_min": round(float(np.min(probs)), 4),
            "probabilidad_max": round(float(np.max(probs)), 4),
            "por_nivel": por_nivel,
            "histograma": histograma,
        },
        "registros": vista.to_dict("records"),
    }


def csv_entregable(df: pd.DataFrame) -> str:
    """Serializa el CSV oficial con exactamente las 3 columnas de la plantilla."""
    cols = ["codigo_cliente", "fecha_corte", "probabilidad"]
    return df[cols].sort_values("codigo_cliente").to_csv(index=False)


def cargar_tabla_entregable_cuotas() -> tuple[pd.DataFrame, str]:
    """Carga el Entregable 2 oficial por cuota (`predicciones_cuota.csv`)."""
    ruta = Path(os.getenv("ENTREGABLE_CUOTAS_RUTA", str(RUTA_CUOTAS_DEFECTO)))
    cols = ["codigo_cliente", "n_cuota", "fecha_esperada", "probabilidad"]
    if ruta.exists():
        df = pd.read_csv(ruta, usecols=cols)
        df["codigo_cliente"] = df["codigo_cliente"].astype(str)
        df["n_cuota"] = pd.to_numeric(df["n_cuota"], errors="coerce").fillna(0).astype(int)
        df["fecha_esperada"] = df["fecha_esperada"].astype(str)
        df["probabilidad"] = pd.to_numeric(df["probabilidad"], errors="coerce").fillna(0.0).clip(0.0, 1.0).round(4)
        return df.sort_values(["codigo_cliente", "n_cuota"]).reset_index(drop=True), ruta.name
    return pd.DataFrame(columns=cols), "vacío"


def resumen_entregable_cuotas(df: pd.DataFrame, origen: str) -> dict[str, Any]:
    """Genera el payload JSON para la vista compacta del Entregable 2."""
    cols_csv = ["codigo_cliente", "n_cuota", "fecha_esperada", "probabilidad"]
    if df.empty:
        return {
            "ventana": "2026-11-02 al 2026-11-15",
            "origen": origen,
            "columnas_csv": cols_csv,
            "estadisticas": {
                "total_cuotas": 0,
                "clientes_unicos": 0,
                "probabilidad_media": 0.0,
                "probabilidad_mediana": 0.0,
                "probabilidad_p90": 0.0,
                "umbral_top20": 0.0,
                "prepagadas": 0,
            },
            "registros": [],
        }

    probs = df["probabilidad"].to_numpy(float)
    umbral_20 = float(np.quantile(probs, 0.80))
    vista = df.copy()
    vista["nivel_riesgo"] = vista["probabilidad"].map(_nivel)
    vista["en_cupo_20"] = np.where(probs >= umbral_20, "Top 20 %", "Seguimiento")
    vista = vista.sort_values(["probabilidad", "codigo_cliente", "n_cuota"], ascending=[False, True, True]).reset_index(
        drop=True
    )

    return {
        "ventana": "2026-11-02 al 2026-11-15",
        "origen": origen,
        "columnas_csv": cols_csv,
        "estadisticas": {
            "total_cuotas": int(len(df)),
            "clientes_unicos": int(df["codigo_cliente"].nunique()),
            "probabilidad_media": round(float(np.mean(probs)), 4),
            "probabilidad_mediana": round(float(np.median(probs)), 4),
            "probabilidad_p90": round(float(np.percentile(probs, 90)), 4),
            "umbral_top20": round(umbral_20, 4),
            "prepagadas": int((probs == 0.0).sum()),
        },
        "registros": vista.to_dict("records"),
    }


def csv_entregable_cuotas(df: pd.DataFrame) -> str:
    """Serializa el CSV oficial del Entregable 2 con sus 4 columnas exactas."""
    cols = ["codigo_cliente", "n_cuota", "fecha_esperada", "probabilidad"]
    return df[cols].sort_values(["codigo_cliente", "n_cuota"]).to_csv(index=False)


_ORDEN_ACCIONES_PREVENCION = [
    "Auto-regularización: sin llamada",
    "Alerta prioritaria: fraccionamiento temprano / llamada",
    "Preventiva: recordatorio día 4 / seguimiento",
    "Monitoreo pasivo GPS",
    "Prepagada al corte",
]


def cargar_tabla_prevencion_cuotas() -> tuple[pd.DataFrame, str]:
    """Carga las predicciones multiobjetivo por cuota para prevención temprana."""
    ruta = Path(os.getenv("PREVENCION_CUOTAS_RUTA", str(RUTA_PREVENCION_CUOTAS_DEFECTO)))
    cols = [
        "codigo_cliente",
        "n_cuota",
        "fecha_esperada",
        "probabilidad",
        "dias_atraso_esperados",
        "prob_quiebre_4d",
        "prob_autoregularizacion_3d",
        "accion_recomendada",
    ]
    if ruta.exists():
        df = pd.read_csv(ruta, usecols=cols)
        df["codigo_cliente"] = df["codigo_cliente"].astype(str)
        df["n_cuota"] = pd.to_numeric(df["n_cuota"], errors="coerce").fillna(0).astype(int)
        df["fecha_esperada"] = df["fecha_esperada"].astype(str)
        for col in ("probabilidad", "prob_quiebre_4d", "prob_autoregularizacion_3d"):
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0).clip(0.0, 1.0).round(4)
        df["dias_atraso_esperados"] = pd.to_numeric(df["dias_atraso_esperados"], errors="coerce").fillna(0.0).round(2)
        df["accion_recomendada"] = df["accion_recomendada"].fillna("Monitoreo pasivo GPS").astype(str)
        return df.sort_values(["codigo_cliente", "n_cuota"]).reset_index(drop=True), ruta.name
    return pd.DataFrame(columns=cols), "vacío"


def resumen_prevencion_cuotas(df: pd.DataFrame, origen: str) -> dict[str, Any]:
    """Genera el payload JSON de prevención multiobjetivo para las 702 cuotas al día."""
    if df.empty:
        return {
            "ventana": "2026-11-02 al 2026-11-15",
            "origen": origen,
            "estadisticas": {
                "total_cuotas": 0,
                "clientes_unicos": 0,
                "sin_llamada": 0,
                "porcentaje_sin_llamada": 0.0,
                "por_accion": [],
            },
            "registros": [],
        }

    total = len(df)
    conteos = df["accion_recomendada"].value_counts()
    acciones_presentes = [a for a in _ORDEN_ACCIONES_PREVENCION if a in conteos.index]
    extras = [a for a in conteos.index if a not in _ORDEN_ACCIONES_PREVENCION]
    por_accion = [
        {
            "accion": accion,
            "cantidad": int(conteos[accion]),
            "porcentaje": round(float(conteos[accion]) / total * 100.0, 1),
        }
        for accion in [*acciones_presentes, *extras]
    ]
    sin_llamada = int(conteos.get("Auto-regularización: sin llamada", 0))
    vista = df.sort_values(["probabilidad", "codigo_cliente", "n_cuota"], ascending=[False, True, True]).reset_index(
        drop=True
    )

    return {
        "ventana": "2026-11-02 al 2026-11-15",
        "origen": origen,
        "estadisticas": {
            "total_cuotas": int(total),
            "clientes_unicos": int(df["codigo_cliente"].nunique()),
            "sin_llamada": sin_llamada,
            "porcentaje_sin_llamada": round(sin_llamada / total * 100.0, 1),
            "por_accion": por_accion,
        },
        "registros": vista.to_dict("records"),
    }



def hallazgos_y_mejoras_leasing() -> dict[str, Any]:
    """Hallazgos estadísticos e inferenciales verificados y cómo mejoran el leasing."""
    return {
        "muestra_analizada": {
            "contratos": 498,
            "cuotas_observables": 3481,
            "dias_telemetria_valida": 30378,
            "tasa_base_atraso_7d": 0.2053,
            "ventana_validacion_estricta": "semanas 42-43 (994 cuotas, train <= 41)",
        },
        "hallazgos_estadisticos": [
            {
                "id": "irregularidad_pago",
                "categoria": "Pagos y hábitos",
                "titulo": "No tener día fijo de pago dispara la morosidad",
                "dato_estadistico": "Demora <= 0 días: 3.9 % de atraso; > 5 días: 76.1 %. Irregularidad > 2 días eleva el riesgo.",
                "interpretacion": "Cuando el conductor no separa un día fijo para pagar, otros gastos diarios absorben el efectivo semanal.",
                "mejora_leasing": "Instituir un día fijo de pago elegido por el conductor y débito o recordatorio automático ese día.",
            },
            {
                "id": "fraccionamiento_tardio",
                "categoria": "Pagos y acuerdos",
                "titulo": "Las cuotas fraccionadas tardías concentran 85.34 % de atraso grave",
                "dato_estadistico": "85.34 % de atraso >= 7d en cuotas bajo fraccionamiento reactivo.",
                "interpretacion": "El fraccionamiento actual llega cuando el conductor ya perdió liquidez acumulada.",
                "mejora_leasing": "Reemplazar el fraccionamiento tardío por un comodín preventivo antes del vencimiento (aviso anticipado con pago parcial acotado).",
            },
            {
                "id": "bateria_y_taller",
                "categoria": "Mecánica y activo",
                "titulo": "Batería baja (< 10.5 V) casi duplica la primera mora",
                "dato_estadistico": "27.4 % de atraso con voltaje < 10.5 V frente a 18.2 % con batería sana (> 12.0 V). Voltaje 0 indica equipo sin lectura.",
                "interpretacion": "Una falla eléctrica paraliza el vehículo en taller y corta el ingreso diario antes de que venza la cuota.",
                "mejora_leasing": "Activar mantenimiento preventivo y contacto de soporte técnico antes de exigir pago cuando hay >= 2 días de batería baja.",
            },
            {
                "id": "ritmo_en_u_y_vispera",
                "categoria": "Rutas y esfuerzo",
                "titulo": "Efecto en U del ritmo semanal y caída en víspera",
                "dato_estadistico": "Menor mora en ritmo habitual (85 %-115 % del mes). Caer > 20 km/día o bajar de 75 % en víspera (t-2, t-1) anticipa primer atraso.",
                "interpretacion": "Bajar de 85 % indica unidad parada o falta de demanda; superar 115 % o cambiar bruscamente de zona (rho = +0.076) indica sobreexigencia de última hora.",
                "mejora_leasing": "Usar alertas tempranas en contratos al día (mejora de +35.3 % en detección de mora nueva) para ofrecer asesoramiento antes de la caída.",
            },
            {
                "id": "turnos_y_desgaste",
                "categoria": "Turnos y demanda",
                "titulo": "Turnos diurnos protegen; madrugada y desgaste nocturno alertan",
                "dato_estadistico": "Mañana (rho = -0.082) y tarde (rho = -0.074) reducen riesgo; desgaste nocturno (rho = +0.054) y baja actividad en feriados (< 80 %) lo elevan.",
                "interpretacion": "Trabajar de madrugada (> 30 %) o manejar brusco de noche refleja fatiga o búsqueda desesperada de ingresos.",
                "mejora_leasing": "Orientar al conductor hacia franjas y feriados de alta demanda, y programar descanso/mantenimiento para proteger la vida útil de la unidad.",
            },
            {
                "id": "senales_descartadas",
                "categoria": "Calibración empírica",
                "titulo": "Señales que se descartaron por falta de evidencia",
                "dato_estadistico": "Conducción brusca diurna, días lunes-sábado sueltos, cortes GPS aislados y firma de evasión no mostraron relación causal consistente.",
                "interpretacion": "En Lima, frenar o acelerar de día responde al tráfico urbano y no a intención de impago.",
                "mejora_leasing": "Evitar falsas alarmas operativas y concentrar el equipo en las señales realmente predictivas.",
            },
        ],
        "cambios_estrategicos_operacion": [
            "Separar la cobranza en dos carriles: gestión firme para mora recurrente (78 %-80 % de atraso real) y apoyo consultivo para clientes al día.",
            "Pasar de cobranza reactiva (post día 7) a intervención con >= 7 días de anticipación usando el cupo prioritario del 20 % (82.9 % de precisión).",
            "Integrar mantenimiento preventivo de batería y soporte técnico GPS dentro del flujo de cobranzas para proteger el activo físico.",
            "Usar la salida oficial (codigo_cliente, fecha_corte, probabilidad) para auditoría externa y el formato completo interno para decisiones accionables.",
        ],
    }
