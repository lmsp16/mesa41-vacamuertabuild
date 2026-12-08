# Plan de implementación: Primer Paso

Aprobado el 2026-12-08. Proyecto y formulario en [primer-paso.md](primer-paso.md); decisiones en [decisiones.md](decisiones.md).

## Problem Statement

Con la alta rotación de personal en la industria, nadie garantiza que el operario conozca los riesgos de la tarea antes de empezarla. Primer Paso le muestra al operario los riesgos del ATS, le hace preguntas de opción múltiple generadas por IA con tiempo límite, le da feedback personalizado y le entrega a la contratista o a la operadora un reporte de brechas de conocimiento de su gente.

## Requirements

- Web mobile-first, que se ve en el iPhone proyectado desde la laptop y también funciona en la laptop.
- Flujo completo funcionando a las 12:30: identificarse → elegir tarea → ver riesgos → responder preguntas con timer → feedback del operario. Aparte, un reporte de empresa.
- 2 o 3 ATS ficticios con descripción, riesgos, criticidad y material de estudio por riesgo.
- Preguntas generadas por IA a partir del ATS: opción múltiple o sí/no, cada una ligada a un riesgo, y con más preguntas para los riesgos de criticidad alta.
- Timer de 20 segundos por pregunta, configurable. Si no responde a tiempo, cuenta como incorrecta.
- La corrección se hace en el servidor y el cliente nunca recibe la respuesta correcta antes de contestar.
- **Feedback del operario:** puntaje, semáforo, riesgos a reforzar con link de estudio y un texto personalizado escrito por la IA.
- **Reporte de empresa:** resultados de operarios simulados precargados más los de la demo, brechas por riesgo y por contratista, y recomendación de capacitación escrita por la IA.
- **Persistencia:** archivo JSON local con los resultados.
- **Stack:** JavaScript, con Vite + React en el frontend y Express en el servidor.
- **LLM:** se configura por variables de entorno con una API compatible con OpenAI. El principal es el Qwen local y el respaldo es OpenRouter, con unos USD 5.
- **Fuente de las preguntas en la demo:** banco de preguntas de ejemplo y conocimiento general del modelo, a partir del ATS.
- **Extras, en orden y solo si sobra tiempo:** respuesta por voz (ElevenLabs) y puntaje anual con reconocimiento.
- **Mejoras futuras (solo pitch):** RAG sobre la documentación propia de la empresa para generar las preguntas citando la fuente, y Face ID para verificar quién responde.

## Background

### Decisiones de diseño
- **El puntaje lo calcula el código, no el LLM.** Con opción múltiple, cada respuesta es correcta o incorrecta; así el resultado es exacto y reproducible. La IA trabaja en tres lugares: genera las preguntas, escribe el feedback del operario y analiza las brechas del grupo para el reporte.
- **La respuesta correcta nunca viaja al celular.** El servidor guarda las respuestas y corrige.
- **Las preguntas se generan mientras el operario lee los riesgos**, y cada ATS trae un banco de preguntas pregeneradas como respaldo.

### Semáforo (supuesto, a validar con Gabriela)
- Verde: 80% o más de aciertos y ningún riesgo crítico fallado.
- Amarillo: entre 60% y 80%.
- Rojo: menos de 60%, o al menos un riesgo crítico fallado; se recomienda hablar con el supervisor antes de arrancar.

La app recomienda y no bloquea el trabajo.

### Modelo local (verificado el 2026-12-08 desde la laptop)

```
LLM_BASE_URL=http://desk-lm.tail97488.ts.net:8888/v1
LLM_MODEL=qwen3.8-27b-exl3-2.5bpw
LLM_API_KEY=local
```

- Servidor: **llama-swap**, accesible solo por la tailnet y sin API key real. Contexto de 98.304 tokens. La URL va en `.env`, no en el código.
- `GET /v1/models` devuelve el modelo con estado `loaded`. También tiene `meeting-asr` y `meeting-llm` (Qwen3 4B), que se cargan en su lugar si se piden.
- Prueba de 3 preguntas para un ATS de izaje: **8.7 segundos, 612 tokens (unos 70 tokens/s)**, con JSON válido usando `response_format: {type: "json_object"}` y `chat_template_kwargs: {enable_thinking: false}`. 5 preguntas ≈ 15 segundos.
- Calidad razonable pero no suficiente sin revisión: en la pregunta de líneas eléctricas, una opción "incorrecta" (mantener 3 m) también podía defenderse, porque la distancia depende de la tensión. El banco lo revisa Gabriela y el prompt exige una sola opción defendible como correcta.
- La respuesta correcta caía siempre en la segunda o tercera opción; el servidor mezcla las opciones.
- **Riesgos para la demo:**
  - llama-swap carga un modelo por vez: si se activa el meeting mode o se pide `meeting-llm`, el 27B se descarga. El servidor de la app hace una llamada de calentamiento al iniciar.
  - La GPU se comparte con Hermes y Telegram: una generación larga demora a la otra. Pausar hermes-gateway antes de la demo.

### Otros
- El paquete `openai` de npm funciona con cualquier `baseURL`, así que el mismo código sirve para el Qwen local y para OpenRouter.
- El flujo base funciona por HTTP en la red local. El extra de voz necesita HTTPS para el micrófono del iPhone, y eso se resuelve con `tailscale serve`.
- Material de estudio: links reales a material público (por ejemplo de la SRT), verificados al cargar los ATS.

## Proposed Solution

```mermaid
flowchart LR
  subgraph Phone[iPhone · Safari]
    UI[React app<br/>Inicio · Tarea · Riesgos · Quiz · Resultado · Reporte]
  end
  subgraph Laptop[Laptop · Express :3000]
    API[/api/tasks · /api/quiz · /api/answer<br/>/api/result · /api/report/]
    QZ[Quiz engine<br/>corrección y puntaje determinísticos]
    LLM[lib/llm.js<br/>cliente compatible con OpenAI]
    DATA[(data/ats/*.json<br/>data/results.json<br/>data/seed/*.json)]
  end
  LOCAL[(PC: Qwen 27B<br/>llama-swap por tailnet)]
  OR[(OpenRouter<br/>respaldo)]

  UI <--> API
  API --> QZ --> DATA
  API --> LLM
  LLM --> LOCAL
  LLM -.-> OR
```

- **Estructura del repo:** `web/` (Vite + React + Tailwind + Framer Motion) y `server/` (Express + zod), con npm workspaces. En desarrollo, Vite redirige `/api` a Express. Para la demo, Express sirve el build en un solo puerto.
- **Sesión de quiz:** al empezar, el servidor crea un quiz en memoria con preguntas y respuestas, y le manda al cliente solo el enunciado y las opciones mezcladas. Cada `POST /api/answer` corrige y registra el tiempo. El servidor también valida el timer: una respuesta con más de 20 segundos más un margen cuenta como incorrecta.
- **IA:**
  1. `generateQuestions(ats)`: preguntas validadas con zod (riesgoId del ATS, entre 2 y 4 opciones, una sola correcta, explicación). Reintenta una vez y, si vuelve a fallar, usa el banco.
  2. `writeFeedback(ats, resultado)`: texto corto para el operario, en tono positivo, sobre los riesgos que falló.
  3. `writeReportInsights(agregados)`: recibe números ya calculados por el código y redacta las recomendaciones de capacitación, para que no invente cifras.
- **Datos de ejemplo:** unos 12 operarios de 2 contratistas, con resultados en las 3 tareas y patrones plantados (por ejemplo, la contratista B falla en trabajo en altura y los ingresos recientes fallan más).

## Task Breakdown

### Task 1: Base del proyecto (Lucas)
- **Objetivo:** tener el esqueleto corriendo y visible en el iPhone.
- **Guía:**
  - Crear la estructura con npm workspaces: `web/` con Vite + React + Tailwind + Framer Motion, y `server/` con Express.
  - Configurar el proxy `/api`, `npm run dev` (con concurrently), `npm run demo` (build y Express sirviendo el build en un solo puerto) y escuchar en `0.0.0.0`.
  - Agregar `GET /api/health`, `.env.example` con las variables del modelo local y un README.
  - Configurar Vitest en los dos paquetes.
- **Tests:** `GET /api/health` responde 200 (con supertest).
- **Demo:** abrir en el iPhone la IP de la laptop y ver la pantalla de inicio con "Primer Paso" y el lema.

### Task 2: ATS ficticios y banco de preguntas (Gabriela, con ayuda de la IA)
- **Objetivo:** el contenido de dominio que alimenta todo.
- **Guía:**
  - Definir el esquema zod del ATS en `server/src/schemas.js`: id, título, descripción, pasos[], riesgos[] (id, nombre, descripción, criticidad alta/media/baja, controles[], recurso {título, url}).
  - Crear 3 ATS en `server/data/ats/`: trabajo en altura, izaje con grúa y trabajo en caliente, con 4 a 6 riesgos cada uno.
  - Armar en `server/data/bank/` 6 a 8 preguntas pregeneradas por ATS, revisadas por Gabriela.
- **Tests:** los ATS y el banco pasan el esquema; cada pregunta apunta a un riesgo existente y tiene exactamente una respuesta correcta.
- **Demo:** `GET /api/tasks` y `GET /api/tasks/:id` devuelven los ATS.

### Task 3: Motor del quiz sin IA (Lucas)
- **Objetivo:** preguntas, corrección y puntaje funcionando con el banco, antes de sumar la IA.
- **Guía:**
  - `POST /api/quiz` (operario y tarea → quizId y preguntas sin la correcta, opciones mezcladas).
  - `POST /api/answer` (quizId, preguntaId, opción, ms → correcta o no y explicación).
  - `GET /api/result/:quizId`.
  - Funciones puras `scoreQuiz` (porcentaje y aciertos por riesgo) y `trafficLight` (reglas del semáforo).
  - Validar el timer en el servidor y guardar el resultado en `data/results.json`.
- **Tests:** `scoreQuiz`; `trafficLight` (incluido 90% con un riesgo crítico fallado → rojo); la correcta no aparece en `POST /api/quiz`; respuesta fuera de tiempo = incorrecta; quizId inexistente → 404.
- **Demo:** un recorrido completo con curl o un test de integración que devuelve el resultado con el semáforo.

### Task 4: Pantallas del operario (Juan Cruz)
- **Objetivo:** el flujo vistoso en el celular.
- **Guía:** construir, mobile-first:
  1. **Inicio:** elegir operario de una lista o ingresar nombre y contratista.
  2. **Elegir tarea:** tarjetas con ícono y criticidad.
  3. **Riesgos:** lista con chips de criticidad, controles y botón "Estoy listo". Esta pantalla dispara la generación de preguntas.
  4. **Quiz:** una pregunta por pantalla, timer circular animado que se pone rojo en los últimos 5 segundos, opciones grandes para usar con guantes y feedback inmediato con la explicación.
  5. **Resultado:** puntaje animado, semáforo, riesgos a reforzar con link de estudio y el texto de la IA.

  Estados de carga y de error en todas las pantallas.
- **Tests:** componente del timer (llega a 0 y envía la respuesta vacía) y render del resultado con un mock.
- **Demo:** recorrer el flujo completo en el iPhone con el banco de preguntas.

### Task 5: IA para generar preguntas y escribir el feedback (Lucas)
- **Objetivo:** que la IA haga el trabajo central.
- **Guía:**
  - `server/src/llm.js` con el cliente `openai`, configurado por `LLM_BASE_URL`, `LLM_API_KEY` y `LLM_MODEL`. Cada llamada manda `response_format: json_object` y `chat_template_kwargs: {enable_thinking: false}`. Timeout de 60 segundos, validación zod, un reintento y registro de latencia. Llamada de calentamiento al iniciar el servidor.
  - `generateQuestions`, con un prompt que exige riesgoId del ATS, más preguntas para la criticidad alta, opciones plausibles y una sola opción defendible como correcta. Si falla, usa el banco. Siempre se mezcla un mínimo de preguntas del banco.
  - `writeFeedback`, sumado al resultado.
  - Si la calidad no alcanza con el Qwen local, pasar a OpenRouter cambiando solo las variables.
- **Tests:** con el LLM mockeado: salida válida; salida inválida que cae al banco; pregunta con riesgoId inexistente que se descarta; timeout que cae al banco.
- **Demo:** elegir "Izaje" y ver preguntas nuevas generadas por IA, distintas en cada intento, y al final un feedback personalizado.

### Task 6: Datos de ejemplo y reporte de empresa (Gabriela los datos, Juan Cruz la pantalla, Lucas el endpoint)
- **Objetivo:** que la contratista vea a quién capacitar y en qué.
- **Guía:**
  - Script que genera `server/data/seed/` con unos 12 operarios de 2 contratistas y resultados con patrones plantados. Reproducible y separado de `results.json`.
  - `GET /api/report?contratista=`: el código calcula el promedio por riesgo, los operarios en rojo y las brechas principales; `writeReportInsights` redacta la recomendación.
  - Pantalla `/reporte`: filtro por contratista, tarjetas de resumen, mapa de calor de riesgos por operario, lista de "capacitar primero" y el texto de la IA.
- **Tests:** los agregados con datos conocidos; el texto de la IA recibe los números calculados y no datos crudos.
- **Demo:** después de que el operario de la demo responde, su fila aparece en el reporte de su contratista.

### Task 7: Preparar la demo (todos)
- **Objetivo:** 2 minutos que no fallen.
- **Guía:**
  - Modo demo con un operario y una tarea preseleccionados.
  - Checklist previa:
    - [ ] PC prendida y `GET /v1/models` muestra `qwen3.8-27b-exl3-2.5bpw` como `loaded`.
    - [ ] Meeting mode apagado.
    - [ ] hermes-gateway pausado.
    - [ ] Laptop y iPhone en la tailnet.
    - [ ] Key de OpenRouter cargada como respaldo.
  - Pulir animaciones y textos y ensayar el guion: un operario falla un riesgo crítico, recibe el rojo con su link de estudio y se muestra el reporte de la contratista.
  - Presentación visual del pitch en Lovable (Gabriela o Juan Cruz), con capturas de la app. La app no se construye en Lovable.
- **Tests:** recorrido completo en el iPhone con el LLM local y otro con OpenRouter.
- **Demo:** el ensayo completo.

### Task 8 (extra): Respuesta por voz
- **Objetivo:** responder hablando, que además dificulta hacer trampa.
- **Guía:**
  - Botón "Responder con voz" en el quiz: graba con MediaRecorder y envía el audio a `/api/transcribe` (ElevenLabs Scribe, key en el servidor).
  - Mapear el texto a una opción, con la IA o con coincidencia simple.
  - Publicar con `tailscale serve` para tener HTTPS.
- **Tests:** la ruta mockeada y el mapeo del texto a la opción.
- **Demo:** decir "la b" o "no me pongo debajo de la carga" y que se marque la opción.

### Task 9 (extra): Puntaje anual y reconocimiento
- **Objetivo:** la idea de Gabriela de una "competencia sin ser competencia".
- **Guía:** sumar los puntos acumulados de `results.json` y los datos de ejemplo, mostrar un ranking por contratista y una insignia en el resultado ("3 tareas seguidas en verde").
- **Tests:** el cálculo de puntos acumulados.
- **Demo:** después de responder, el operario ve sus puntos del año y su posición.

## Reparto sugerido

| Persona | Tasks | Foco |
|---|---|---|
| Lucas | 1, 3, 5 y el endpoint de la 6 | Backend e IA |
| Juan Cruz | 4 y la pantalla de la 6 | Frontend |
| Gabriela | 2, los datos de la 6 y la web de presentación | Contenido y validación de dominio |
