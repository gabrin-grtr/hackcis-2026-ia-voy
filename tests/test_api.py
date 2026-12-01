"""Pruebas de la API de Compa con datos sintéticos."""

from fastapi.testclient import TestClient

from src.api.servidor import app

cliente = TestClient(app)


def test_cartera_devuelve_alertas():
    datos = cliente.get("/api/cartera").json()
    assert datos["resumen"]["alertas_en_cupo"] == len(datos["alertas"]) > 0
    assert {"codigo_unidad", "gestion", "motivo_principal"} <= set(datos["alertas"][0])


def test_simular_no_cambia_reglas_sin_aplicar():
    antes = cliente.get("/api/cartera").json()["resumen"]["alertas_en_cupo"]
    r = cliente.post("/api/simular", json={"cupo": 0.3, "critico": 0.1, "bateria_dias": 2}).json()
    assert r["simulado"]["alertas_en_cupo"] > antes
    assert cliente.get("/api/cartera").json()["resumen"]["alertas_en_cupo"] == antes


def test_chat_responde_en_modo_local(monkeypatch):
    monkeypatch.setattr("src.api.servidor.estado.agente._cliente", None)
    r = cliente.post("/api/chat", json={"texto": "resumen"}).json()
    assert "contratos para gestionar" in r["respuesta"]


def test_perfil_de_una_unidad_en_alerta():
    unidad = cliente.get("/api/cartera").json()["alertas"][0]["codigo_unidad"]
    perfil = cliente.get(f"/api/perfil/{unidad}").json()
    assert len(perfil["serie_diaria"]) == 28
    assert perfil["historial"][-1]["atraso"] is None  # la semana en gestión no muestra su resultado
    assert perfil["comparacion"] and 0 <= perfil["comparacion"][0]["peor_que"] <= 1
    assert not any("zona" in clave or "macrozona" in clave for clave in perfil)


def test_perfil_inexistente():
    assert cliente.get("/api/perfil/NO-EXISTE").status_code == 404


def test_seguimiento_registra_y_valida(tmp_path, monkeypatch):
    from src.api.seguimiento import Seguimiento
    monkeypatch.setattr("src.api.servidor.estado.seguimiento", Seguimiento(tmp_path / "seg.json"))
    casos = cliente.post("/api/seguimiento", json={"clave": "UNI1-10-46", "estado": "contactado", "nota": "Llamada"}).json()
    assert casos["UNI1-10-46"]["estado"] == "contactado"
    casos = cliente.post("/api/seguimiento", json={"clave": "UNI1-10-46", "estado": "cerrado"}).json()
    assert [e["estado"] for e in casos["UNI1-10-46"]["eventos"]] == ["contactado", "cerrado"]
    assert (tmp_path / "seg.json").exists()
    assert cliente.post("/api/seguimiento", json={"clave": "x", "estado": "inventado"}).status_code == 400
    assert cliente.get("/api/cartera").json()["seguimiento"]["UNI1-10-46"]["estado"] == "cerrado"



def test_voz_devuelve_mp3_neural(monkeypatch):
    async def falso_tts(texto: str) -> bytes:
        assert "Hola" in texto
        return b"ID3-FAKE-MP3"

    monkeypatch.setenv("COMPA_VOZ_CON_DATOS_REALES", "si")
    monkeypatch.setattr("src.api.servidor.sintetizar_voz", falso_tts)
    r = cliente.post("/api/voz", json={"texto": "Hola conductor"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("audio/mpeg")
    assert r.content == b"ID3-FAKE-MP3"



def test_entregable_json_y_csv(tmp_path, monkeypatch):
    csv_demo = tmp_path / "entregable.csv"
    csv_demo.write_text(
        "codigo_cliente,fecha_corte,probabilidad\nCLI001,2026-11-01,0.82\nCLI002,2026-11-01,0.15\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("ENTREGABLE_RUTA", str(csv_demo))

    datos = cliente.get("/api/entregable").json()
    assert datos["fecha_corte"] == "2026-11-01"
    assert datos["estadisticas"]["total_clientes"] == 2
    assert len(datos["registros"]) == 2
    assert datos["registros"][0]["codigo_cliente"] == "CLI001"
    assert datos["registros"][0]["nivel_riesgo"] == "Crítico"

    descarga = cliente.get("/api/entregable/csv")
    assert descarga.status_code == 200
    assert "attachment;" in descarga.headers["content-disposition"]
    lineas = descarga.text.strip().splitlines()
    assert lineas[0] == "codigo_cliente,fecha_corte,probabilidad"
    assert len(lineas) == 3



def test_hallazgos_y_mejoras_leasing():
    datos = cliente.get("/api/hallazgos").json()
    assert datos["muestra_analizada"]["contratos"] == 498
    assert len(datos["hallazgos_estadisticos"]) == 6
    assert len(datos["cambios_estrategicos_operacion"]) >= 3


def test_prevencion_cuotas_json(tmp_path, monkeypatch):
    csv_prev = tmp_path / "prevencion.csv"
    csv_prev.write_text(
        "codigo_cliente,n_cuota,fecha_esperada,probabilidad,dias_atraso_esperados,prob_quiebre_4d,prob_autoregularizacion_3d,accion_recomendada\n"
        "CLI001,10,2026-11-04,0.03,1.5,0.02,0.97,Auto-regularización: sin llamada\n"
        "CLI002,12,2026-11-05,0.62,4.4,0.50,0.21,Alerta prioritaria: fraccionamiento temprano / llamada\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("PREVENCION_CUOTAS_RUTA", str(csv_prev))

    datos = cliente.get("/api/prevencion-cuotas").json()
    assert datos["estadisticas"]["total_cuotas"] == 2
    assert datos["estadisticas"]["clientes_unicos"] == 2
    assert datos["estadisticas"]["sin_llamada"] == 1
    assert datos["estadisticas"]["porcentaje_sin_llamada"] == 50.0
    assert len(datos["estadisticas"]["por_accion"]) == 2
    assert datos["registros"][0]["codigo_cliente"] == "CLI002"
