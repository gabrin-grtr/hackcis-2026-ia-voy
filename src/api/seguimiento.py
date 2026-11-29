"""Seguimiento de la gestión de cada caso: pendiente, contactado, con acuerdo, sin respuesta o cerrado.

Se guarda en un JSON dentro de data/outputs, que nunca se sube al repositorio.
"""

from __future__ import annotations

import json
import threading
from datetime import datetime
from pathlib import Path
from typing import Any

ESTADOS = {
    "pendiente": "Pendiente",
    "contactado": "Contactado",
    "acuerdo": "Con acuerdo",
    "sin_respuesta": "Sin respuesta",
    "cerrado": "Cerrado",
}


class Seguimiento:
    def __init__(self, ruta: Path | None):
        self.ruta = ruta
        self._candado = threading.Lock()
        self.casos: dict[str, dict[str, Any]] = {}
        if ruta and ruta.exists():
            try:
                self.casos = json.loads(ruta.read_text(encoding="utf-8"))
            except (ValueError, OSError):
                self.casos = {}

    def registrar(self, clave: str, estado: str, nota: str = "") -> dict[str, Any]:
        if estado not in ESTADOS:
            raise ValueError(f"Estado desconocido: {estado}")
        with self._candado:
            caso = self.casos.setdefault(clave, {"estado": "pendiente", "eventos": []})
            caso["estado"] = estado
            caso["eventos"].append({
                "estado": estado,
                "nota": nota.strip()[:300],
                "fecha": datetime.now().isoformat(timespec="minutes"),
            })
            self._guardar()
            return caso

    def reiniciar(self) -> None:
        with self._candado:
            self.casos = {}
            self._guardar()

    def _guardar(self) -> None:
        if not self.ruta:
            return
        self.ruta.parent.mkdir(parents=True, exist_ok=True)
        self.ruta.write_text(json.dumps(self.casos, ensure_ascii=False, indent=1), encoding="utf-8")
