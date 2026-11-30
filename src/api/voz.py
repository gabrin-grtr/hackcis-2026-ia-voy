"""Síntesis de voz neural natural para los mensajes al conductor.

Prioriza OpenAI TTS (`gpt-4o-mini-tts`) si hay `OPENAI_API_KEY` configurada y,
por defecto sin claves externas, utiliza `edge-tts` con voz neural peruana
(`es-PE-AlexNeural`), manteniendo caché en memoria para respuestas instantáneas.
"""

from __future__ import annotations

import os
from collections import OrderedDict
from typing import Final

VOZ_EDGE_DEFECTO: Final[str] = "es-PE-AlexNeural"
VOZ_OPENAI_DEFECTO: Final[str] = "onyx"
MAX_CACHE: Final[int] = 128

_CACHE: OrderedDict[tuple[str, str], bytes] = OrderedDict()


def _cache_get(clave: tuple[str, str]) -> bytes | None:
    audio = _CACHE.get(clave)
    if audio is not None:
        _CACHE.move_to_end(clave)
    return audio


def _cache_set(clave: tuple[str, str], audio: bytes) -> None:
    _CACHE[clave] = audio
    _CACHE.move_to_end(clave)
    while len(_CACHE) > MAX_CACHE:
        _CACHE.popitem(last=False)


def _sintetizar_openai(texto: str, voz: str) -> bytes:
    import httpx

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    modelo = os.getenv("OPENAI_TTS_MODEL", "gpt-4o-mini-tts")
    resp = httpx.post(
        "https://api.openai.com/v1/audio/speech",
        headers={"Authorization": f"Bearer {api_key}"},
        json={
            "model": modelo,
            "voice": voz,
            "input": texto,
            "instructions": "Habla en español peruano con voz masculina, amigable, cálida y natural. Utiliza un tono tranquilo y conversacional, como un asesor de confianza.",
            "response_format": "mp3",
        },
        timeout=15.0,
    )
    resp.raise_for_status()
    return resp.content


async def _sintetizar_edge(texto: str, voz: str) -> bytes:
    import edge_tts  # opcional: si no está instalado, se usa la voz del navegador

    comunicador = edge_tts.Communicate(texto, voz, rate="+4%")
    buffer = bytearray()
    async for chunk in comunicador.stream():
        if chunk.get("type") == "audio":
            buffer.extend(chunk["data"])
    return bytes(buffer)


async def sintetizar_voz(texto: str) -> bytes | None:
    """Devuelve audio MP3 neural para `texto`, o `None` si no hay conectividad."""
    limpio = " ".join(texto.split())
    if not limpio:
        return None

    usa_openai = bool(os.getenv("OPENAI_API_KEY", "").strip()) and os.getenv("COMPA_TTS_PROVEEDOR", "").lower() != "edge"
    if usa_openai:
        voz_oai = os.getenv("OPENAI_TTS_VOICE", VOZ_OPENAI_DEFECTO)
        clave = ("openai", f"{voz_oai}:{limpio}")
        if (cached := _cache_get(clave)) is not None:
            return cached
        try:
            audio = _sintetizar_openai(limpio, voz_oai)
            if audio:
                _cache_set(clave, audio)
                return audio
        except Exception:
            pass

    voz_edge = os.getenv("COMPA_VOZ_EDGE", VOZ_EDGE_DEFECTO)
    clave_edge = ("edge", f"{voz_edge}:{limpio}")
    if (cached := _cache_get(clave_edge)) is not None:
        return cached
    try:
        audio = await _sintetizar_edge(limpio, voz_edge)
        if audio:
            _cache_set(clave_edge, audio)
            return audio
    except Exception:
        return None
    return None
