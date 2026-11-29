"""Pruebas del motor de cobranza y del agente Compa con datos sintéticos."""

from __future__ import annotations

from types import SimpleNamespace

import pandas as pd
import pytest

from src.agente_compa.agente import AgenteCompa
from src.agente_compa.herramientas import CajaHerramientas
from src.motor_cobranza.configuracion import cargar_reglas
from src.motor_cobranza.datos_prueba import generar
from src.motor_cobranza.motor import gestionar_cartera


@pytest.fixture
def reglas():
    return cargar_reglas()


@pytest.fixture
def entrada():
    return generar(n_contratos=100)


def _fila_base(**cambios):
    fila = {
        "codigo_cliente": "CLI9999", "codigo_unidad": "UNI9999", "num_cuota": 12,
        "fecha_esperada": "2026-11-10", "semana_iso": 46, "mod_prob_final_bloque1": 0.99,
        "carril_cliente": "Al dia", "impaga_al_momento_prev": 0,
        "leasing_tasa_incumplimiento_previo": 0.0, "leasing_atrasos_ultimas_2_cuotas": 0,
    }
    fila.update(cambios)
    relleno = [{**fila, "codigo_cliente": f"R{i}", "codigo_unidad": f"RU{i}", "mod_prob_final_bloque1": 0.01}
               for i in range(9)]
    return pd.DataFrame([fila] + relleno)


def test_respeta_cupo_semanal(entrada, reglas):
    reglas["cupo"]["fraccion_carril_preventivo"] = 0
    gestion = gestionar_cartera(entrada, reglas)
    por_semana = gestion.groupby("semana_iso")["en_cupo_prioritario"].mean()
    assert all(abs(f - reglas["cupo"]["fraccion_prioritaria"]) < 0.02 for f in por_semana)


def test_cambio_de_cupo_desde_reglas(entrada, reglas):
    reglas["cupo"]["fraccion_carril_preventivo"] = 0
    reglas["cupo"]["fraccion_prioritaria"] = 0.30
    gestion = gestionar_cartera(entrada, reglas)
    assert abs(gestion["en_cupo_prioritario"].mean() - 0.30) < 0.02


def test_cliente_al_dia_sin_cobranza_agresiva(reglas):
    gestion = gestionar_cartera(_fila_base(z_unidad_km_7d=-2.0), reglas)
    fila = gestion[gestion["codigo_cliente"] == "CLI9999"].iloc[0]
    assert fila["estado_gestion"] == "APOYO_PREVENTIVO"
    assert fila["capacidad_pago"] == "Baja"


def test_esfuerzo_de_vispera_solo_recordatorio(reglas):
    gestion = gestionar_cartera(_fila_base(taxeo_impulso_kilometraje_vispera_cuota=1.5), reglas)
    assert gestion.iloc[0]["estado_gestion"] == "PREVENCION_TEMPRANA"


def test_evasion_de_senal_va_a_revision_tecnica(reglas):
    reglas["umbrales"]["evasion_firma_minima"] = 0.0
    gestion = gestionar_cartera(_fila_base(h14_firma_evasion_7d=1.0), reglas)
    fila = gestion.iloc[0]
    assert fila["estado_gestion"] == "ALERTA_TECNICA_O_EVASION"
    assert bool(fila["requiere_revision_humana"])


def test_silencio_gps_solo_no_es_evasion(reglas):
    gestion = gestionar_cartera(_fila_base(h14_sin_gnss_frac_7d=0.9), reglas)
    assert gestion.iloc[0]["estado_gestion"] != "ALERTA_TECNICA_O_EVASION"


def test_mora_previa_con_vehiculo_produciendo(reglas):
    gestion = gestionar_cartera(
        _fila_base(carril_cliente="Con mora previa", impaga_al_momento_prev=1,
                   leasing_tasa_incumplimiento_previo=0.4, ruta_ritmo_km_semanal_frente_a_mes=1.0),
        reglas,
    )
    fila = gestion.iloc[0]
    assert fila["estado_gestion"] == "COBRANZA_ACTIVA_PRIORITARIA"
    assert fila["voluntad_pago"] == "Baja"


def test_contacto_no_antes_de_la_fecha_minima(entrada, reglas):
    gestion = gestionar_cartera(entrada, reglas)
    fechas = gestion["momento_contacto"].dropna().loc[lambda s: s != ""].str[:5]
    fechas = pd.to_datetime("2026/" + fechas.str[3:5] + "/" + fechas.str[:2])
    assert (fechas >= pd.Timestamp(reglas["contacto"]["fecha_minima_contacto"])).all()


def test_salida_sin_ubicaciones(entrada, reglas):
    gestion = gestionar_cartera(entrada, reglas)
    assert not any("zona" in c or "lat" in c or "lon" in c for c in gestion.columns)


def test_agente_local_responde(entrada, reglas):
    agente = AgenteCompa(CajaHerramientas(entrada, reglas))
    agente._cliente = None
    assert "contratos para gestionar" in agente.preguntar("resumen")
    assert "No encontré" in agente.preguntar("explica CLI7777")


class _ClienteFalso:
    """Imita la API: primero pide una herramienta y luego responde con texto."""

    def __init__(self):
        self.llamadas = 0
        self.messages = self

    def create(self, **kwargs):
        self.llamadas += 1
        if self.llamadas == 1:
            uso = SimpleNamespace(type="tool_use", id="t1", name="resumen", input={})
            return SimpleNamespace(content=[uso])
        resultado = kwargs["messages"][-1]["content"][0]
        assert resultado["type"] == "tool_result" and "alertas_en_cupo" in resultado["content"]
        return SimpleNamespace(content=[SimpleNamespace(type="text", text="Hay alertas para revisar.")])


def test_agente_usa_herramientas_con_modelo(entrada, reglas):
    agente = AgenteCompa(CajaHerramientas(entrada, reglas))
    agente._cliente = _ClienteFalso()
    assert agente.preguntar("¿Cómo está la cartera?") == "Hay alertas para revisar."
    assert agente._cliente.llamadas == 2


def test_medidas_preventivas_por_bateria_y_dia_fijo(reglas):
    gestion = gestionar_cartera(
        _fila_base(mecanica_dias_bateria_baja_28d=3, leasing_irregularidad_dias_pago=4.0,
                   h4_km_vie_28d=180.0, h4_km_lun_28d=90.0),
        reglas,
    )
    fila = gestion.iloc[0]
    assert fila["codigos_prevencion"].split(",")[:2] == ["taller_preventivo", "dia_fijo_pago"]
    assert fila["mejor_dia_pago"] == "sábado"


def test_agente_local_explica_prevencion(entrada, reglas):
    agente = AgenteCompa(CajaHerramientas(entrada, reglas))
    agente._cliente = None
    assert "piloto" in agente.preguntar("¿Cómo evitamos que caigan en mora?")


def test_evasion_desactivada_por_calibracion(reglas):
    gestion = gestionar_cartera(_fila_base(h14_firma_evasion_7d=5.0), reglas)
    assert gestion.iloc[0]["estado_gestion"] != "ALERTA_TECNICA_O_EVASION"


def test_voltaje_cero_es_equipo_sin_lectura(reglas):
    gestion = gestionar_cartera(_fila_base(mecanica_voltaje_min_bateria_principal_28d=0.0), reglas)
    fila = gestion.iloc[0]
    assert fila["estado_gestion"] == "ALERTA_TECNICA_O_EVASION"
    assert "taller_preventivo" not in fila["codigos_prevencion"]


def test_carril_preventivo_solo_para_clientes_al_dia(entrada, reglas):
    gestion = gestionar_cartera(entrada, reglas)
    preventivos = gestion[gestion["nivel_riesgo"] == "Preventivo"]
    assert len(preventivos) > 0
    assert preventivos["carril_cliente"].str.lower().str.startswith("al d").all()
    assert preventivos["estado_gestion"].isin(["PREVENCION_TEMPRANA", "APOYO_PREVENTIVO", "SEGUIMIENTO_ACUERDO_FRACCIONADO", "ALERTA_TECNICA_O_EVASION"]).all()


def test_agente_responde_en_local_si_falla_la_ia(entrada, reglas):
    class ClienteRoto:
        messages = None

    agente = AgenteCompa(CajaHerramientas(entrada, reglas))
    agente._cliente = ClienteRoto()
    respuesta = agente.preguntar("resumen")
    assert "modo local" in respuesta and "contratos para gestionar" in respuesta


def test_proximos_vencimientos(entrada, reglas):
    caja = CajaHerramientas(entrada, reglas)
    r = caja.proximos_vencimientos(1)
    assert r["contratos"] and all(c["fecha_esperada"] <= r["vencen_hasta"] for c in r["contratos"])
    agente = AgenteCompa(caja)
    agente._cliente = None
    assert "Vencen hasta" in agente.preguntar("¿Quiénes vencen mañana su pago?")


def test_ia_desactivable(entrada, reglas, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "clave-de-prueba")
    agente = AgenteCompa(CajaHerramientas(entrada, reglas), permitir_ia=False)
    assert agente.modo == "local"


def test_agente_con_gemini_usa_herramientas(entrada, reglas, monkeypatch):
    from types import SimpleNamespace as NS

    class ModelosFalsos:
        def __init__(self):
            self.llamadas = 0

        def generate_content(self, model, contents, config):
            self.llamadas += 1
            if self.llamadas == 1:
                llamada = NS(name="resumen", args={}, id="g1")
                return NS(function_calls=[llamada], candidates=[NS(content=contents[-1])], text=None)
            respuesta_herramienta = contents[-1].parts[0].function_response
            assert respuesta_herramienta.name == "resumen" and "alertas_en_cupo" in respuesta_herramienta.response["resultado"]
            return NS(function_calls=None, candidates=[], text="Hay alertas para revisar.")

    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "clave-de-prueba")
    agente = AgenteCompa(CajaHerramientas(entrada, reglas))
    assert agente.proveedor == "gemini" and agente.modo == "IA"
    agente._cliente = NS(models=ModelosFalsos())
    assert agente.preguntar("¿Cómo está la cartera?") == "Hay alertas para revisar."


def test_gemini_reintenta_y_usa_modelo_de_respaldo(entrada, reglas, monkeypatch):
    from types import SimpleNamespace as NS

    class Saturado(Exception):
        code = 503

    class Modelos:
        def __init__(self):
            self.usados = []

        def generate_content(self, model, contents, config):
            self.usados.append(model)
            if model == "principal":
                raise Saturado("alta demanda")
            return NS(function_calls=None, candidates=[], text="Respuesta del respaldo.")

    monkeypatch.setattr("src.agente_compa.agente.time.sleep", lambda s: None)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "clave-de-prueba")
    monkeypatch.setenv("GEMINI_MODELO", "principal")
    monkeypatch.setenv("GEMINI_MODELO_RESPALDO", "respaldo")
    agente = AgenteCompa(CajaHerramientas(entrada, reglas))
    modelos = Modelos()
    agente._cliente = NS(models=modelos)
    assert agente.preguntar("hola") == "Respuesta del respaldo."
    assert modelos.usados == ["principal"] * 3 + ["respaldo"]
