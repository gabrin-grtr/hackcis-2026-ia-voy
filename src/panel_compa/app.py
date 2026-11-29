"""Panel web de Compa para el equipo de cobranzas.

Uso:
    streamlit run src/panel_compa/app.py
"""

from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

import pandas as pd
import streamlit as st

RAIZ = Path(__file__).resolve().parents[2]
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

from dotenv import load_dotenv  # noqa: E402

from src.agente_compa.agente import AgenteCompa  # noqa: E402
from src.agente_compa.herramientas import CajaHerramientas  # noqa: E402
from src.motor_cobranza.configuracion import cargar_reglas  # noqa: E402
from src.motor_cobranza.datos_prueba import generar  # noqa: E402
from src.motor_cobranza.motor import gestionar_cartera, resumen_cartera  # noqa: E402
from src.panel_compa.estilos import CSS, cifras, cuadro_capacidad_voluntad, placa  # noqa: E402

load_dotenv(RAIZ / ".env")

st.set_page_config(page_title="Compa, cobranzas Millennium", page_icon="🛵", layout="wide")
st.markdown(CSS, unsafe_allow_html=True)


# Datos ----------------------------------------------------------------------

@st.cache_data(show_spinner=False)
def leer_archivo(nombre: str, contenido: bytes) -> pd.DataFrame:
    from io import BytesIO

    buffer = BytesIO(contenido)
    return pd.read_parquet(buffer) if nombre.endswith(".parquet") else pd.read_csv(buffer)


def estado_inicial() -> None:
    if "reglas" not in st.session_state:
        st.session_state.reglas = cargar_reglas()
    st.session_state.setdefault("aprobados", {})
    st.session_state.setdefault("chat", [])


estado_inicial()

with st.sidebar:
    st.subheader("Datos de la semana")
    archivo = st.file_uploader("Salida del Bloque 1 (CSV o Parquet)", type=["csv", "parquet"])
    if archivo:
        entrada = leer_archivo(archivo.name, archivo.getvalue())
        origen = archivo.name
    else:
        entrada = generar()
        origen = "datos de demostración"
        st.caption("Sin archivo cargado: se muestran datos de demostración, que no corresponden a clientes reales.")

    if "semana_iso" in entrada.columns:
        semanas = sorted(entrada["semana_iso"].dropna().astype(int).unique().tolist())
        elegidas = st.multiselect("Semanas", semanas, default=semanas[-2:])
        if elegidas:
            entrada = entrada[entrada["semana_iso"].isin(elegidas)]

clave = (origen, len(entrada), json.dumps(st.session_state.reglas, sort_keys=True))
if st.session_state.get("clave_cartera") != clave:
    st.session_state.caja = CajaHerramientas(entrada, st.session_state.reglas)
    st.session_state.agente = AgenteCompa(st.session_state.caja)
    st.session_state.clave_cartera = clave

caja: CajaHerramientas = st.session_state.caja
agente: AgenteCompa = st.session_state.agente
gestion = caja.gestion
alertas = gestion[gestion["en_cupo_prioritario"]].copy()
resumen = resumen_cartera(gestion)

with st.sidebar:
    st.divider()
    st.caption(f"Compa en modo {'IA' if agente.modo == 'IA' else 'local (sin conexión)'}.")
    cupo = int(st.session_state.reglas["cupo"]["fraccion_prioritaria"] * 100)
    st.caption(f"Cupo prioritario vigente: {cupo} % de la cartera por semana.")


# Encabezado ------------------------------------------------------------------

st.markdown(
    '<div class="encabezado"><h1>Compa</h1>'
    f"<p>Cola de cobranzas preventiva con {origen}</p></div>",
    unsafe_allow_html=True,
)
st.markdown(
    cifras([
        ("contratos para gestionar", str(resumen["alertas_en_cupo"])),
        ("en nivel crítico", str(resumen["criticas"])),
        ("necesitan revisión humana", str(resumen["requieren_revision_humana"])),
        ("mensajes aprobados", str(len(st.session_state.aprobados))),
    ]),
    unsafe_allow_html=True,
)

pestana_cola, pestana_chat, pestana_reglas = st.tabs(["Cola del día", "Conversar con Compa", "Simular reglas"])


# Cola del día ----------------------------------------------------------------

def _clave_fila(fila: pd.Series) -> str:
    return f"{fila['codigo_unidad']}-{fila.get('num_cuota', '')}"


with pestana_cola:
    if alertas.empty:
        st.info("No hay contratos en el cupo prioritario para las semanas elegidas.")
    else:
        izquierda, derecha = st.columns([1.15, 1], gap="large")
        with izquierda:
            filtro = st.segmented_control(
                "Mostrar", ["Todos", "Crítico", "Al día", "Con mora previa"], default="Todos",
                label_visibility="collapsed",
            )
            vista = alertas
            if filtro == "Crítico":
                vista = vista[vista["nivel_riesgo"] == "Crítico"]
            elif filtro == "Al día":
                vista = vista[vista["carril_cliente"].str.lower().str.startswith("al d")]
            elif filtro == "Con mora previa":
                vista = vista[~vista["carril_cliente"].str.lower().str.startswith("al d")]
            vista = vista.reset_index(drop=True)

            tabla = pd.DataFrame({
                "#": vista["orden_atencion"],
                "Unidad": vista["codigo_unidad"],
                "Riesgo": (vista["probabilidad_atraso"] * 100).round(0).astype(int).astype(str) + " %",
                "Nivel": vista["nivel_riesgo"],
                "Gestión": vista["gestion"],
                "✓": [("✓" if _clave_fila(f) in st.session_state.aprobados else "") for _, f in vista.iterrows()],
            })
            evento = st.dataframe(
                tabla, hide_index=True, width="stretch", height=520,
                on_select="rerun", selection_mode="single-row", key="tabla_cola",
            )
            filas = evento.selection.rows if evento and evento.selection else []
            indice = filas[0] if filas else 0
            st.caption("Elige un contrato para ver su ficha. La cola está ordenada por prioridad de atención.")

        with derecha:
            if vista.empty:
                st.info("No hay contratos con ese filtro.")
            else:
                fila = vista.iloc[min(indice, len(vista) - 1)]
                st.markdown(
                    '<div class="ficha-cabecera">'
                    f"{placa(fila['codigo_unidad'])}"
                    f'<div class="prob"><b>{fila["probabilidad_atraso"] * 100:.0f} %</b>'
                    "<span>probabilidad de atraso de 7 días o más</span></div>"
                    f'<span class="nivel {fila["nivel_riesgo"]}">{fila["nivel_riesgo"]}</span>'
                    "</div>",
                    unsafe_allow_html=True,
                )
                st.markdown("**¿Puede o quiere pagar?**")
                st.markdown(cuadro_capacidad_voluntad(fila["capacidad_pago"], fila["voluntad_pago"]), unsafe_allow_html=True)

                st.markdown("**Por qué está en alerta**")
                st.markdown(f'<div class="motivo">{fila["motivo_principal"]}</div>', unsafe_allow_html=True)
                for extra in [m for m in str(fila["otros_motivos"] or "").split(" | ") if m]:
                    st.markdown(f'<div class="motivo secundario">{extra}</div>', unsafe_allow_html=True)

                revision = "Sí, antes de actuar" if fila["requiere_revision_humana"] else "No"
                st.markdown(
                    '<dl class="accion">'
                    f"<dt>Qué hacer</dt><dd>{fila['accion_recomendada']}</dd>"
                    f"<dt>Canal</dt><dd>{fila['canal']}</dd>"
                    f"<dt>Responsable</dt><dd>{fila['responsable']}</dd>"
                    f"<dt>Cuándo contactar</dt><dd>{fila['momento_contacto'] or 'Sin contacto'}</dd>"
                    f"<dt>Revisión humana</dt><dd>{revision}</dd>"
                    "</dl>",
                    unsafe_allow_html=True,
                )

                if fila["mensaje_conductor"]:
                    clave_fila = _clave_fila(fila)
                    st.markdown("**Mensaje para el conductor**")
                    texto = st.text_area(
                        "Puedes ajustar el mensaje antes de aprobarlo",
                        value=st.session_state.aprobados.get(clave_fila, fila["mensaje_conductor"]),
                        key=f"msg-{clave_fila}", height=110,
                    )
                    st.markdown(f'<div class="whatsapp">{texto}<small>Vista previa de WhatsApp</small></div>', unsafe_allow_html=True)
                    if clave_fila in st.session_state.aprobados:
                        st.success("Mensaje aprobado para envío.")
                    elif st.button("Aprobar mensaje", type="primary", key=f"aprobar-{clave_fila}"):
                        st.session_state.aprobados[clave_fila] = texto
                        st.rerun()
                else:
                    st.info("Este caso no lleva mensaje automático: lo gestiona una persona.")


# Conversación ----------------------------------------------------------------

with pestana_chat:
    if agente.modo == "local":
        st.caption("Compa está en modo local: responde con comandos simples. Agrega ANTHROPIC_API_KEY en .env para conversar libremente.")
    sugerencias = ["¿A quién llamo primero hoy?", "Resumen de la cartera", "¿Qué motivos se repiten más?", "Simula cupo 25%"]
    columnas = st.columns(len(sugerencias))
    pregunta = None
    for columna, sugerencia in zip(columnas, sugerencias):
        if columna.button(sugerencia, width="stretch"):
            pregunta = sugerencia

    for mensaje in st.session_state.chat:
        with st.chat_message(mensaje["rol"], avatar="🛵" if mensaje["rol"] == "assistant" else None):
            st.markdown(mensaje["texto"])

    escrito = st.chat_input("Pregúntale a Compa, por ejemplo: ¿por qué está en alerta UNI0035?")
    pregunta = escrito or pregunta
    if pregunta:
        st.session_state.chat.append({"rol": "user", "texto": pregunta})
        with st.spinner("Compa está revisando la cartera..."):
            respuesta = agente.preguntar(pregunta)
        if agente.modo == "local" and respuesta.lstrip().startswith(("{", "[")):
            respuesta = f"```json\n{respuesta}\n```"
        st.session_state.chat.append({"rol": "assistant", "texto": respuesta})
        st.rerun()


# Simulación de reglas ---------------------------------------------------------

with pestana_reglas:
    st.markdown(
        "Prueba un cambio en las reglas de negocio y mira cómo cambia la cola antes de aplicarlo. "
        "La simulación no modifica el archivo de reglas."
    )
    vigentes = st.session_state.reglas
    a, b, c = st.columns(3)
    nuevo_cupo = a.slider("Cupo prioritario (%)", 5, 50, int(vigentes["cupo"]["fraccion_prioritaria"] * 100), step=5)
    nuevo_critico = b.slider("Tramo crítico (%)", 5, 30, int(vigentes["cupo"]["fraccion_critica"] * 100), step=5)
    bateria = c.number_input("Días con batería baja para alertar", 1, 10, int(vigentes["umbrales"]["bateria_dias_baja"]))

    propuesta = copy.deepcopy(vigentes)
    propuesta["cupo"]["fraccion_prioritaria"] = nuevo_cupo / 100
    propuesta["cupo"]["fraccion_critica"] = min(nuevo_critico, nuevo_cupo) / 100
    propuesta["umbrales"]["bateria_dias_baja"] = bateria

    simulada = resumen_cartera(gestionar_cartera(entrada, propuesta))
    gestiones = sorted(set(resumen["por_gestion"]) | set(simulada["por_gestion"]))
    comparacion = pd.DataFrame({
        "Gestión": gestiones,
        "Hoy": [resumen["por_gestion"].get(g, 0) for g in gestiones],
        "Con el cambio": [simulada["por_gestion"].get(g, 0) for g in gestiones],
    })
    comparacion["Diferencia"] = comparacion["Con el cambio"] - comparacion["Hoy"]
    st.markdown(cifras([
        ("contratos hoy", str(resumen["alertas_en_cupo"])),
        ("contratos con el cambio", str(simulada["alertas_en_cupo"])),
        ("críticos con el cambio", str(simulada["criticas"])),
        ("revisión humana con el cambio", str(simulada["requieren_revision_humana"])),
    ]), unsafe_allow_html=True)
    st.dataframe(comparacion, hide_index=True, width="stretch")
    if st.button("Aplicar a esta sesión", type="primary"):
        st.session_state.reglas = propuesta
        st.rerun()
    st.caption("Para dejar el cambio de forma permanente, edita src/motor_cobranza/reglas_cobranza.json.")
