const CONTEXTO_NEGOCIO = `Eres Compa, el copiloto de cobranza preventiva del equipo de Millennium (leasing de taxis en Lizzo y motos en Lima Bikes), creado por el equipo IA VOY!!! (Gabriel Rincón, Erick Ortega y Arturo Osorio).
Responde en español, con tono profesional, cercano, claro y directo, usando lenguaje de cobranzas y leasing (sin jerga técnica interna ni nombres de variables).

Contexto del negocio y resultados auditados (datos reales de Millennium):
- Restricción operativa: cobranzas solo puede contactar al 20 % prioritario de la flota cada semana.
- Punto ciego financiero: mirar únicamente pagos atrasados retrasa las operaciones; 9.28 % de clientes sin mora previa caen en su primer atraso sin alerta financiera, y 85.34 % de las cuotas ya fraccionadas tardíamente acumulan 7 o más días de atraso.
- Impacto medido frente a priorizar solo por historial de pagos (validación sobre 994 cuotas y 232 atrasos reales):
  * Captura en el Top 20 %: 71.1 % frente a 67.2 % (+9 contratos rescatados por quincena con el mismo equipo).
  * Efectividad por llamada: 82.9 % frente a 78.4 % (más de 8 de cada 10 contactos aciertan).
  * Falsas alarmas: 20.9 % menos llamadas en falso (baja de 43 a 34 por quincena).
  * Detección en clientes sin mora previa: 67.6 % frente a 50.0 % (+35.3 % de mejora).
  * Estabilidad reciente: 89.0 % frente a 83.0 % en la semana más reciente.
- Hallazgos operativos y plan de acción:
  * Días 1 a 3 de atraso: 98.3 % regulariza por cuenta propia; evitar llamadas innecesarias.
  * Punto de quiebre (días 4 a 6): acordar un fraccionamiento antes del día 7 reduce la reincidencia en la cuota siguiente de 55 % a 3 %.
  * Batería bajo 10.5 V: sube el atraso grave de 18.2 % a 27.4 %; derivar a taller aliado antes de presionar con cobranza.
  * Caída mayor a 20 km diarios frente al hábito propio: eleva el atraso de 17.9 % a 31.6 %.
  * Turno de madrugada frecuente: duplica el atraso (24.4 % frente a 12.2 %).
  * Baja actividad en feriados o vísperas: 30.7 % frente a 21.2 %.
  * Señales descartadas por falsas alarmas: frenadas diurnas, cortes aislados de GPS y días sueltos entre semana.
- Fidelización y experiencia del conductor:
  * Lizzo+ integra niveles Go, Top y Vip para proteger puntualidad y metas diarias.
  * El asesor valida siempre la acción sugerida desde su panel; el conductor recibe recordatorios cordiales en su celular y elige alternativas flexibles (pago en partes, comodín o revisión en taller).

Reglas estrictas:
- Basa tus cifras únicamente en este contexto y en el resumen de cartera adjunto; nunca inventes números ni códigos de contrato.
- Distingue siempre entre taxistas al día y taxistas con mora previa: a quienes venían al día no se les aplica cobranza agresiva.
- Nunca muestres ubicaciones ni rutas GPS exactas.
- Toda sanción o mensaje requiere aprobación humana del asesor.`;

function respuestaLocal(pregunta, resumen) {
  const q = pregunta.toLowerCase();
  if (/result|impact|efectividad|captura|compar|baseline|m[eé]trica/.test(q)) {
    return 'Con el mismo equipo y el cupo semanal del 20 %, Compa alcanza **71.1 % de captura** (frente a 67.2 % usando solo pagos), **82.9 % de efectividad por llamada** (frente a 78.4 %) y **20.9 % menos falsas alarmas** (34 frente a 43 por quincena). Además, sube de **50.0 % a 67.6 %** la detección en clientes sin mora previa.';
  }
  if (/preven|evit|mora|hallazgo|bater|fraccion|km|kil[oó]m|feriado/.test(q)) {
    return 'Compa distingue la causa antes de cobrar: en atrasos de **1 a 3 días**, el **98.3 %** regulariza solo sin llamadas; entre los **días 4 y 6** ocurre el punto de quiebre y fraccionar **antes del día 7** baja la reincidencia de **55 % a 3 %**. Si la batería cae bajo **10.5 V** (27.4 % de atraso vs. 18.2 %), deriva a taller aliado; y si baja más de **20 km diarios**, envía una meta amable al celular.';
  }
  if (/lizzo|beneficio|go|top|vip|conductor|celular/.test(q)) {
    return 'Compa conecta la cobranza preventiva con **Lizzo+** (niveles **Go**, **Top** y **Vip**) para cuidar la puntualidad del conductor. Desde su celular, el taxista ve su meta diaria, recibe recordatorios cordiales y elige soluciones flexibles como pago en partes, comodín o revisión en taller.';
  }
  if (/resumen|cartera|hoy|llamo|primero|cupo/.test(q) && resumen) {
    return `En la vista actual hay **${resumen.alertas_en_cupo ?? '—'}** contratos priorizados dentro del cupo de **${resumen.cuotas_evaluadas ?? '—'}** cuotas evaluadas (${resumen.criticas ?? '—'} en nivel crítico). Compa separa a los taxistas al día de quienes tienen mora previa para que el asesor apruebe la acción adecuada.`;
  }
  return 'Soy **Compa**. Puedo ayudarte con los resultados del modelo (`71.1 %` captura, `82.9 %` efectividad), los hallazgos operativos (batería `< 10.5 V`, caída `> 20 km`, fraccionamiento antes del día 7), la integración con **Lizzo+** o el criterio de priorización de cartera.';
}

async function llamarGemini(apiKey, modelo, contents, systemText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 700,
      },
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Gemini ${resp.status}: ${errText.slice(0, 180)}`);
  }
  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('Respuesta vacía de Gemini');
  return text;
}

export async function handler(event) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ detail: 'Método no permitido' }) };
  }

  let body = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ detail: 'JSON inválido' }) };
  }

  const texto = String(body.texto || '').trim();
  if (!texto) {
    return { statusCode: 400, headers, body: JSON.stringify({ detail: 'La pregunta no puede estar vacía' }) };
  }

  const historial = Array.isArray(body.historial) ? body.historial.slice(-6) : [];
  const resumen = body.resumenCartera || null;
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ respuesta: respuestaLocal(texto, resumen), modo: 'local' }),
    };
  }

  const extraCartera = resumen
    ? `\n\nResumen de la vista actual de cartera cargada en pantalla:\n${JSON.stringify(resumen)}`
    : '';
  const systemText = CONTEXTO_NEGOCIO + extraCartera;

  const contents = [
    ...historial
      .filter((m) => m && typeof m.texto === 'string' && m.texto.trim())
      .map((m) => ({
        role: m.rol === 'yo' ? 'user' : 'model',
        parts: [{ text: m.texto }],
      })),
    { role: 'user', parts: [{ text: texto }] },
  ];

  const modeloPrincipal = (process.env.GEMINI_MODELO || 'gemini-2.5-flash').trim();
  const modeloRespaldo = (process.env.GEMINI_MODELO_RESPALDO || 'gemini-2.0-flash').trim();

  try {
    const respuesta = await llamarGemini(apiKey, modeloPrincipal, contents, systemText);
    return { statusCode: 200, headers, body: JSON.stringify({ respuesta, modo: 'IA' }) };
  } catch (err1) {
    try {
      const respuesta = await llamarGemini(apiKey, modeloRespaldo, contents, systemText);
      return { statusCode: 200, headers, body: JSON.stringify({ respuesta, modo: 'IA' }) };
    } catch {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ respuesta: respuestaLocal(texto, resumen), modo: 'local' }),
      };
    }
  }
}
