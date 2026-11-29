"""Estilos y piezas visuales del panel Compa."""

from __future__ import annotations

import html

CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&display=swap');

:root {
  --fondo: #F3F6F9;
  --tinta: #13233F;
  --gris: #5B6B82;
  --linea: #D9E1EA;
  --taxi: #FFD400;
  --critico: #B8342B;
  --alto: #D9822B;
  --preventivo: #2F7D5B;
}

.stApp, .stApp p, .stApp li, .stApp label, .stApp button, .stApp input, .stApp textarea,
.stApp h1, .stApp h2, .stApp h3, .stApp [data-testid="stMarkdownContainer"] {
  font-family: 'Archivo', system-ui, sans-serif;
}
.stApp { background: var(--fondo); color: var(--tinta); }
h1, h2, h3 { color: var(--tinta); letter-spacing: -0.01em; }
.block-container { padding-top: 3.2rem; max-width: 1280px; }

.encabezado { display: flex; align-items: baseline; gap: 1rem; margin-bottom: .2rem; }
.encabezado h1 { font-size: 2.6rem; font-weight: 800; font-stretch: 112%; margin: 0; padding: 0; line-height: 1.15; }
.encabezado p { color: var(--gris); margin: 0; font-size: 1rem; }

.cifras { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0;
  border-top: 2px solid var(--tinta); border-bottom: 1px solid var(--linea); margin: .8rem 0 1.2rem; }
.cifra { padding: .7rem .9rem .8rem 0; }
.cifra + .cifra { padding-left: .9rem; border-left: 1px solid var(--linea); }
.cifra b { display: block; font-size: 1.9rem; font-weight: 750; line-height: 1.1; }
.cifra span { color: var(--gris); font-size: .9rem; }

.placa { display: inline-flex; flex-direction: column; align-items: stretch; background: #fff;
  border: 2px solid var(--tinta); border-radius: 6px; min-width: 9.5rem; overflow: hidden;
  box-shadow: 0 1px 0 var(--tinta); }
.placa .franja { background: #1E4FA0; color: #fff; font-size: .62rem; font-weight: 700;
  text-align: center; letter-spacing: .3em; padding: 1px 0; }
.placa .numero { font-size: 1.45rem; font-weight: 800; font-stretch: 70%; text-align: center;
  letter-spacing: .08em; padding: .1rem .6rem .15rem; color: #111; }

.ficha-cabecera { display: flex; gap: 1rem; align-items: center; margin-bottom: .8rem; }
.ficha-cabecera .prob b { font-size: 2.2rem; font-weight: 800; line-height: 1; }
.ficha-cabecera .prob span { display: block; color: var(--gris); font-size: .85rem; }
.nivel { display: inline-block; padding: .1rem .55rem; border-radius: 999px; font-size: .8rem;
  font-weight: 700; color: #fff; }
.nivel.Crítico { background: var(--critico); }
.nivel.Alto { background: var(--alto); }
.nivel.Moderado, .nivel.Bajo { background: var(--gris); }

.cuadro { display: grid; grid-template-columns: auto 1fr 1fr; gap: 3px; margin: .4rem 0 1rem; font-size: .82rem; }
.cuadro .eje { color: var(--gris); padding: .3rem .4rem; align-self: center; }
.cuadro .celda { background: #E6ECF2; padding: .55rem .5rem; border-radius: 4px; color: var(--gris); min-height: 3.1rem; }
.cuadro .celda.activa { background: var(--tinta); color: #fff; font-weight: 650; }

.motivo { border-left: 3px solid var(--tinta); padding: .1rem 0 .1rem .7rem; margin: .3rem 0 .8rem; }
.motivo.secundario { border-left-color: var(--linea); color: var(--gris); font-size: .92rem; }

.accion { background: #fff; border: 1px solid var(--linea); border-radius: 8px; padding: .8rem 1rem; margin: .6rem 0; }
.accion dt { color: var(--gris); font-size: .8rem; margin-top: .4rem; }
.accion dd { margin: 0; font-weight: 600; }

.whatsapp { background: #E7F7DC; border-radius: 10px 10px 10px 2px; padding: .7rem .9rem;
  max-width: 34rem; box-shadow: 0 1px 0 #c9dcbc; margin: .4rem 0 .6rem; line-height: 1.45; }
.whatsapp small { display: block; color: var(--gris); margin-top: .3rem; text-align: right; }

div.stButton > button[kind="primary"] { background: var(--taxi); color: var(--tinta);
  border: 2px solid var(--tinta); font-weight: 750; }
div.stButton > button[kind="primary"]:hover { background: #ffe14d; color: var(--tinta); border-color: var(--tinta); }
button:focus-visible { outline: 3px solid #1E4FA0 !important; outline-offset: 2px; }

@media (max-width: 760px) {
  .cifras { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cifra:nth-child(3) { padding-left: 0; border-left: none; }
  .encabezado { flex-direction: column; gap: .2rem; }
}
</style>
"""


def placa(codigo: str) -> str:
    return (
        '<div class="placa"><div class="franja">PERÚ</div>'
        f'<div class="numero">{html.escape(str(codigo))}</div></div>'
    )


def cifras(items: list[tuple[str, str]]) -> str:
    celdas = "".join(f'<div class="cifra"><b>{html.escape(v)}</b><span>{html.escape(k)}</span></div>' for k, v in items)
    return f'<div class="cifras">{celdas}</div>'


def cuadro_capacidad_voluntad(capacidad: str, voluntad: str) -> str:
    activa = (capacidad == "Baja", voluntad == "Baja")
    celdas = {
        (False, False): "Paga y trabaja normal",
        (False, True): "No prioriza el pago",
        (True, False): "Le está costando",
        (True, True): "Crisis",
    }

    def celda(cap: bool, vol: bool) -> str:
        clase = "celda activa" if (cap, vol) == activa else "celda"
        return f'<div class="{clase}">{celdas[(cap, vol)]}</div>'

    return (
        '<div class="cuadro">'
        '<div></div><div class="eje">Paga a tiempo</div><div class="eje">Viene atrasándose</div>'
        f'<div class="eje">Trabaja normal</div>{celda(False, False)}{celda(False, True)}'
        f'<div class="eje">Bajó su actividad</div>{celda(True, False)}{celda(True, True)}'
        "</div>"
    )
