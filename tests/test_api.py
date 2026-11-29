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
