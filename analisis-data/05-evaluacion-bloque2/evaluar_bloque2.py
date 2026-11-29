"""Evalúa el Bloque 2 con la salida real del Bloque 1 en las semanas con predicción fuera de muestra.

Uso (desde la raíz del repo):
    python analisis-data/05-evaluacion-bloque2/evaluar_bloque2.py

Escribe REPORTE_IMPACTO_BLOQUE2.md junto a este script. El reporte solo contiene cifras agregadas.
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ))

from src.motor_cobranza.configuracion import cargar_reglas  # noqa: E402
from src.motor_cobranza.motor import gestionar_cartera  # noqa: E402

ENTRADA = RAIZ / "data/processed/bloque1_salidas_completas.csv"
SALIDA = Path(__file__).with_name("REPORTE_IMPACTO_BLOQUE2.md")
CLAVES = ["codigo_cliente", "num_cuota", "semana_iso"]


def capturas(df: pd.DataFrame, marca: pd.Series) -> tuple[int, int]:
    return int(df.loc[marca, "atraso_7d_o_mas"].sum()), int(df["atraso_7d_o_mas"].sum())


def cupo_por(df: pd.DataFrame, columna: str, fraccion: float) -> pd.Series:
    return df.groupby("semana_iso")[columna].rank(pct=True, method="first") > 1 - fraccion


def main() -> None:
    bloque1 = pd.read_csv(ENTRADA)
    oos = bloque1[bloque1["mod_prob_final_bloque1"].notna()].copy()
    reglas = cargar_reglas()
    gestion = gestionar_cartera(oos, reglas).merge(
        oos[CLAVES + ["atraso_7d_o_mas", "mod_prob_solo_pagos"]], on=CLAVES, how="left", validate="one_to_one"
    )
    semanas = sorted(gestion["semana_iso"].unique())
    n_semanas = len(semanas)
    al_dia = gestion["carril_cliente"].str.lower().str.startswith("al d")
    base = gestion["atraso_7d_o_mas"].mean()

    cupo = gestion["nivel_riesgo"].isin(["Crítico", "Alto"])
    preventivo = gestion["nivel_riesgo"] == "Preventivo"
    fraccion = reglas["cupo"]["fraccion_prioritaria"]
    fraccion_prev = reglas["cupo"].get("fraccion_carril_preventivo", 0)
    cupo_pagos = cupo_por(gestion, "mod_prob_solo_pagos", fraccion)

    cap_cupo, total = capturas(gestion, cupo)
    cap_pagos, _ = capturas(gestion, cupo_pagos)
    sub = gestion[al_dia]
    cap_dia_cupo, total_dia = capturas(sub, cupo[al_dia])
    cap_dia_prev, _ = capturas(sub, (cupo | preventivo)[al_dia])
    prev_pagos = cupo_por(sub, "mod_prob_solo_pagos", fraccion_prev) | cupo_pagos[al_dia] if fraccion_prev else cupo_pagos[al_dia]
    cap_dia_pagos, _ = capturas(sub, prev_pagos)
    tasa_prev = gestion.loc[preventivo, "atraso_7d_o_mas"].mean() if preventivo.any() else float("nan")
    tasa_dia = sub["atraso_7d_o_mas"].mean()

    gestiones = (
        gestion[cupo | preventivo]
        .groupby("gestion")
        .agg(contratos=("atraso_7d_o_mas", "size"), atraso_real=("atraso_7d_o_mas", "mean"))
        .sort_values("contratos", ascending=False)
    )
    por_semana = [
        f"| {s} | {capturas(gestion[gestion.semana_iso == s], cupo[gestion.semana_iso == s])[0]} "
        f"| {capturas(gestion[gestion.semana_iso == s], cupo_pagos[gestion.semana_iso == s])[0]} "
        f"| {int(gestion.loc[gestion.semana_iso == s, 'atraso_7d_o_mas'].sum())} |"
        for s in semanas
    ]

    texto = f"""# Impacto del Bloque 2 con datos reales

Evaluación sobre {len(gestion):,} cuotas de las semanas {semanas[0]} a {semanas[-1]}, con las probabilidades fuera de muestra del Bloque 1 y el atraso real observado. Tasa base de atraso de 7 días o más: {base:.1%}. El reporte se genera con `evaluar_bloque2.py` y solo contiene cifras agregadas.

## Cupo prioritario ({fraccion:.0%} semanal)

* Compa detecta **{cap_cupo} de {total} atrasos** ({cap_cupo / total:.1%}), frente a {cap_pagos} del modelo de solo pagos.
* De cada 100 contratos que Compa pone en el cupo, **{gestion.loc[cupo, 'atraso_7d_o_mas'].mean() * 100:.0f} efectivamente se atrasaron**.

| Semana | Detectados por Compa | Detectados con solo pagos | Atrasos reales |
| :--- | ---: | ---: | ---: |
{chr(10).join(por_semana)}

## Carril preventivo para clientes al día ({fraccion_prev:.0%} de los clientes al día por semana)

Los clientes que nunca fallaron casi no entran al cupo, porque lo llenan quienes ya tienen mora. Sin embargo, de ellos salen {total_dia} primeros atrasos en el periodo.

* Solo con el cupo prioritario se detectan **{cap_dia_cupo} de {total_dia}** primeros atrasos.
* Con el carril preventivo se detectan **{cap_dia_prev} de {total_dia}** ({cap_dia_prev / total_dia:.0%}), con unos {preventivo.sum() / n_semanas:.0f} contactos adicionales por semana.
* Con la misma regla usando solo el historial de pagos se detectarían {cap_dia_pagos}.
* En el carril preventivo, **{tasa_prev:.0%}** de los contactos efectivamente iba a atrasarse, frente al {tasa_dia:.1%} de los clientes al día en general.

## Tasa real de atraso por gestión recomendada

| Gestión | Contratos | Atraso real |
| :--- | ---: | ---: |
{chr(10).join(f"| {g} | {int(r.contratos)} | {r.atraso_real:.0%} |" for g, r in gestiones.iterrows())}

## Señales calibradas con estos datos

* **Batería baja 2 o más días:** se asocia a más atraso, sobre todo en clientes al día. Se mantiene.
* **Irregularidad en el día de pago:** la señal preventiva más fuerte. Respalda la medida de día fijo de pago.
* **Voltaje en 0:** no es una batería mala sino un equipo sin lecturas; se trata como alerta técnica.
* **Firma de evasión de señal y variabilidad del kilometraje:** no mostraron relación con el atraso y quedaron desactivadas en `reglas_cobranza.json`.

## Límites

* Son cinco semanas de un solo periodo; las cifras deben confirmarse con más semanas y con el piloto propuesto.
* El efecto de las acciones de cobranza no se puede medir con datos históricos: requiere el piloto con grupo de comparación.
"""
    SALIDA.write_text(texto, encoding="utf-8")
    print(texto)


if __name__ == "__main__":
    main()
