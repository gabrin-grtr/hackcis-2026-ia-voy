# Seguridad, privacidad y reglas de negocio

## 1. Uso responsable de los datos y seguridad (Ley 29733)

Los datos describen operaciones reales aunque estén anonimizados, por lo que su resguardo es obligatorio durante todo el evento. Por ello, está prohibido subir archivos de `data/`, credenciales (`X-API-Key`), coordenadas o tokens al control de versiones, a servicios externos no autorizados o a registros de consola. Tampoco se debe intentar identificar a los clientes ni reconstruir sus domicilios o rutinas personales. Además, todas las copias locales de los datos deberán eliminarse al finalizar el reto.

Respecto a la API de telemetría, se debe respetar el límite compartido de `240` peticiones cada `60` segundos por clave y ruta, manejando códigos `429` con `Retry-After` y guardando las descargas localmente en `data/raw/gps/` para evitar consultas repetidas.

---

## 2. Reglas operativas de cobranza

Las salidas del bloque de cobranzas son recomendaciones de gestión y ninguna sanción o ejecución de contrato se aplica de forma automática sin revisión humana. Por otro lado, durante el evento se anunciará una modificación en una regla de negocio, de modo que los umbrales, ponderaciones y reglas de decisión deben quedar parametrizados fuera del modelo predictivo para incorporarla sin fricción.
