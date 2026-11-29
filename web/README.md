# Web de Compa

Radar preventivo de cobranzas para el equipo de Millennium. Muestra los contratos del cupo prioritario en un radar (más cerca del centro, más riesgo; cada cuadrante es un caso de capacidad y voluntad de pago), la cola del día, la ficha de cada contrato con el mensaje de WhatsApp para aprobar, la conversación con Compa y el simulador de reglas.

Tiene dos vistas:

* **Panel de cobranzas:** el radar, la cola, la ficha, la prevención y el simulador de reglas.
* **Celular del conductor:** una simulación de cómo le llega Compa al conductor, con un audio que el navegador lee en voz alta y opciones de un toque (pagar a tiempo, pagar en 2 partes, mover la fecha, avisar que el vehículo está en taller, elegir día fijo de pago o hablar con una persona). Lo que el conductor elige vuelve al panel como solicitud pendiente de confirmación por un asesor.

Hecha con React, Vite, Tailwind CSS y Motion. Se conecta a la API de `src/api/servidor.py`.

## Cómo levantarla

En Windows, lo más simple es hacer doble clic en `iniciar_compa.bat`, en la raíz del repo: abre la API y la web en dos ventanas. Para hacerlo a mano:

En una terminal, desde la raíz del repo, la API:

```bash
python -m pip install -r requirements.txt
python -m uvicorn src.api.servidor:app --port 8010
```

En otra terminal, la web:

```bash
cd web
npm install
npm run dev
```

Abre http://localhost:5173.

Para mostrar los datos reales, usa el botón «Cargar salida del Bloque 1» o inicia la API con la variable `BLOQUE1_SALIDA` apuntando al CSV del Bloque 1 y `BLOQUE1_SEMANAS=45,46`.

## Sin la API

Si la API no está encendida, la web usa `public/demo.json`, generado con datos sintéticos por `python -m src.api.exportar_demo`. Así el demo funciona aunque falle la conexión; en ese modo el chat con Compa y la carga de archivos no están disponibles.

`public/` se publica con la web: nunca pongas datos reales ahí.
