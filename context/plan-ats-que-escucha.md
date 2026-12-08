# Plan de implementación: El ATS que escucha

> **DESCARTADO el 2026-12-08.** El equipo cambió al proyecto [Primer Paso](primer-paso.md). Este plan queda como referencia: varias decisiones técnicas (LLM local, respaldo en OpenRouter, ATS sintéticos) se reutilizan. Ver [decisiones.md](decisiones.md).

Versión del 2026-12-08.

## Problem Statement

Antes de una tarea crítica, nadie verifica que la charla pre-tarea cubra los controles del ATS ni que coincida con lo que la cuadrilla va a hacer. El MVP escucha la charla desde un iPhone, tilda en vivo los controles mencionados, genera un reporte a partir del audio completo y propone preguntas de cierre que el supervisor marca como completadas.

## Requirements

- La web se usa desde el Safari del iPhone y se proyecta desde la laptop. Hay dos despliegues del mismo código:
  - **Principal:** Next.js corriendo en la laptop, publicado con `tailscale serve` (HTTPS) y con el LLM en la PC por la tailnet.
  - **Respaldo:** Vercel con OpenRouter.
- El código lo escriben Kiro y Cursor en este repo. v0 solo genera componentes de UI.
- **Speech-to-text:** ElevenLabs Scribe Live para el tildado en vivo y Scribe batch (diarización y términos clave) para el reporte final. Las keys son de ElevenLabs Creator, con 2 cuentas, y la segunda es de respaldo.
- **LLM:** se configura por variables de entorno (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL_LIVE`, `LLM_MODEL_REPORT`).
  - Principal: Qwen3.8-27B EXL3 a 2.5 bpw en la PC del usuario, por un servidor compatible con OpenAI (probablemente TabbyAPI).
  - Respaldo: OpenRouter con una key de tope $20 y un modelo barato elegido según la evaluación.
- **En vivo:** UI vistosa que tilda los controles con animación. El análisis devuelve solo los controles nuevos y sin razonamiento extendido, para llegar en 1 a 4 segundos.
- **Reporte final:** el estado de cada control (hablado, no confirmado o no hablado) con su evidencia, los temas fuera del ATS y 2 o 3 preguntas de cierre.
- **Preguntas de cierre:** se muestran con checkbox, el supervisor las marca y hay un botón opcional para leerlas con ElevenLabs TTS.
- **Datos:** ATS sintéticos con la estructura de ATS públicos (paso, peligro, consecuencia, control, responsable) y jerga de la cuenca. No hay base de datos: JSON en el repo, el reporte en la sesión y opción de imprimir o guardar como PDF.
- Las keys quedan solo en el servidor.
- Extras: la foto es opcional y va al final. Lo offline se documenta con mediciones reales del modo local.

## Background

- **Scribe Live** corre en el navegador con `@elevenlabs/react` (`useScribe`) y un token de un solo uso que genera el servidor. Devuelve transcripciones parciales y confirmadas ([docs](https://elevenlabs.io/docs/eleven-api/guides/how-to/speech-to-text/realtime/client-side-streaming)). Ya existen Scribe v3 y v3 Live. Los términos clave tienen un costo extra ([docs](https://elevenlabs.io/docs/es/eleven-api/guides/how-to/speech-to-text/batch/keyterm-prompting)).
- **EXL3** se sirve con TabbyAPI, que es compatible con OpenAI, soporta salida restringida por JSON schema y pide API key ([GitHub](https://github.com/theroyallab/tabbyAPI)). El nombre del parámetro de schema se verifica al implementar. EXL3 no corre en llama.cpp ni en Ollama.
- **OpenRouter** se usa con `@openrouter/ai-sdk-provider` o con el proveedor compatible con OpenAI del AI SDK.
- **Estructura de ATS** basada en ejemplos públicos ([izaje](https://es.scribd.com/document/581285458/ATS-IZAJE-DE-CARGA-FONTIBON), [pozo](https://es.scribd.com/document/527025614/FORMATO-ATS-ACTUALIZADO)).
- **Riesgos a validar primero:**
  - Que el micrófono y Scribe Live funcionen en el Safari de iOS. El iPhone solo da acceso al micrófono por HTTPS.
  - Que se pueda grabar con MediaRecorder y transmitir a la vez.
  - Que el modelo local responda rápido.
  - Que Tailscale funcione en la red del hackathon (pasa por relays en el puerto 443, en general sí funciona).
  - Que el audio respete el límite de unos 4.5 MB por request de Vercel en el respaldo.

## Proposed Solution

```mermaid
flowchart LR
  subgraph iPhone[Safari iPhone + app Tailscale]
    UI[UI Next.js<br/>Selector ATS · Checklist en vivo · Reporte · Preguntas]
    REC[Micrófono + MediaRecorder]
  end
  subgraph Server[Next.js server<br/>Laptop vía tailscale serve · o Vercel de respaldo]
    TOK[/api/scribe-token/]
    LIVE[/api/analyze-live/]
    TR[/api/transcribe/]
    REP[/api/report/]
    TTS[/api/tts/]
    LLM[lib/llm.ts<br/>proveedor compatible con OpenAI]
  end
  EL[(ElevenLabs<br/>Scribe Live · Scribe batch · TTS)]
  LOCAL[(PC: Qwen3.8-27B EXL3<br/>TabbyAPI por tailnet)]
  OR[(OpenRouter<br/>respaldo)]
  ATS[(data/ats/*.json)]

  UI -->|token| TOK --> EL
  REC <-->|WebSocket| EL
  UI -->|transcripción acumulada| LIVE --> LLM
  REC -->|audio completo| TR --> EL
  TR --> REP --> LLM
  UI --> TTS --> EL
  LLM --> LOCAL
  LLM -.respaldo.-> OR
  ATS --> UI & LIVE & REP
```

- **Stack:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Framer Motion, AI SDK + zod y Vitest.
- **`lib/llm.ts`** concentra la elección del proveedor y del modelo, la salida estructurada (JSON schema si el servidor lo soporta, si no, modo JSON), la validación con zod, un reintento si el JSON viene mal, el timeout y el registro de latencias.
- **Análisis en vivo:** se dispara con cada transcripción confirmada de Scribe y nunca hay más de un request en curso. La salida es mínima (IDs nuevos y una cita corta). Los estados solo avanzan, con una función `mergeStatuses` pura y con tests.
- **Reporte:** se arma con la transcripción con hablantes y el ATS. El LLM solo puede usar los IDs de la lista cerrada, tiene que citar la frase que respalda cada estado y, si duda, el estado es "no confirmado".
- **Modo guion:** reproduce una transcripción guardada con tiempos sobre el mismo pipeline. Es el plan B si fallan el micrófono o la red.

### Qué modelo hace cada cosa

| Trabajo | Modelo | Proveedor | Tipo |
|---|---|---|---|
| Audio a texto en vivo | Scribe v3 Live (o v2 Realtime) | ElevenLabs | Speech-to-text |
| Audio completo a texto para el reporte | Scribe v3 / v2 batch, con diarización y términos clave | ElevenLabs | Speech-to-text |
| Tildado en vivo contra el ATS | `LLM_MODEL_LIVE` (Qwen local; respaldo OpenRouter) | PC por tailnet / OpenRouter | LLM |
| Reporte final y preguntas de cierre | `LLM_MODEL_REPORT` (Qwen local; respaldo OpenRouter) | PC por tailnet / OpenRouter | LLM |
| Leer las preguntas en voz alta | ElevenLabs TTS | ElevenLabs | Text-to-speech |
| Foto (opcional) | Modelo con visión | OpenRouter | VLM |

## Task Breakdown

### Task 1: Base del proyecto, dos despliegues y prueba de micrófono
- **Objetivo:** validar los riesgos de infraestructura antes de construir.
- **Guía:**
  - Crear la app Next.js + TS + Tailwind + shadcn/ui y configurar Vitest.
  - Hacer `/mic-test` con un medidor de nivel (getUserMedia + AnalyserNode), una grabación de 5 segundos con MediaRecorder y su reproducción, y Wake Lock para que la pantalla no se apague.
  - Publicar en Vercel y también correr en la laptop con `tailscale serve`.
  - Documentar ambos caminos en el README y el `.env.example`.
- **Tests:** un test simple de Vitest y un build sin errores.
- **Demo:** en el iPhone, el medidor se mueve y la grabación se escucha, tanto desde la URL de Vercel como desde la URL de la tailnet.

### Task 2: Capa de LLM y conexión con el modelo local
- **Objetivo:** tener el LLM local y OpenRouter funcionando con el mismo código.
- **Guía:**
  - Averiguar el endpoint que usa Hermes Agent y probar `GET /v1/models` desde la laptop.
  - Escribir `lib/llm.ts` con el proveedor compatible con OpenAI configurado por variables de entorno, salida estructurada (JSON schema de TabbyAPI si está disponible, si no, modo JSON), validación zod, un reintento, timeout y registro de latencias. Desactivar el razonamiento extendido si el modelo lo tiene.
  - Crear una ruta `/api/llm-health` que mida la latencia con un prompt mínimo.
- **Tests:** `lib/llm.ts` con fetch mockeado (JSON válido, JSON inválido que se reintenta y luego falla, timeout) y elección del proveedor según las variables de entorno.
- **Demo:** `/api/llm-health` responde desde la PC por la tailnet y desde OpenRouter, mostrando la latencia de cada uno.

### Task 3: Modelo de datos y ATS sintéticos
- **Objetivo:** definir los ATS de la demo y la pantalla para elegirlos.
- **Guía:**
  - Escribir el esquema zod del ATS: id, título, locación, pasos[], peligros[], controles[] (id, texto, responsable, frases esperadas, crítico sí o no) y términos clave[].
  - Crear 3 ATS en `data/ats/`: izaje con grúa, trabajo en caliente y bloqueo de energías. Opcionalmente, un cuarto de excavación cerca de líneas eléctricas. Cada uno con 6 a 8 controles y jerga de la cuenca (vigía de fuego, señalero, eslingas, grilletes, candado y tarjeta, permiso de trabajo, locación, equipo).
  - Armar `data/glosario.json`, marcado como pendiente de validar en campo.
  - Hacer una pantalla mobile-first para elegir el ATS.
- **Tests:** todos los JSON pasan el esquema y no hay IDs de control duplicados.
- **Demo:** en el iPhone, elegir "Izaje" y ver sus controles.

### Task 4: Transcripción en vivo con Scribe Live
- **Objetivo:** ver el texto de la charla mientras se habla.
- **Guía:**
  - Crear `/api/scribe-token`, que genera el token de un solo uso con `ELEVENLABS_API_KEY`.
  - Crear la pantalla de charla con `useScribe`, que carga los términos clave del ATS y muestra el texto parcial en gris y el confirmado en negro.
  - Probar primero v3 Live y caer a v2 Realtime si falla en Safari.
  - Mostrar errores claros: micrófono denegado, token fallido, desconexión.
- **Tests:** la ruta del token mockeada (correcta, falta la key, error de ElevenLabs).
- **Demo:** elegir un ATS, tocar "Iniciar charla", hablar y ver la transcripción.

### Task 5: Tildado en vivo
- **Objetivo:** que los controles se tilden solos durante la charla.
- **Guía:**
  - Crear `/api/analyze-live`: recibe el ATS, la transcripción acumulada y los IDs ya cubiertos, y devuelve solo los IDs nuevos (hablado o parcial) con una cita corta. Usa `LLM_MODEL_LIVE`.
  - Escribir `mergeStatuses` como función pura en la que los estados solo avanzan.
  - En el cliente: disparar el análisis con cada transcripción confirmada, sin más de un request en curso y siempre con la última transcripción.
  - Animar el tilde, mostrar la cita al tocar cada control y un contador "4/7".
  - Mostrar un indicador discreto cuando el análisis está pensando.
- **Tests:** `mergeStatuses` (no retrocede, ignora IDs desconocidos) y la ruta con el LLM mockeado.
- **Demo:** decir "el señalero va a ser Juan" y ver que se tilda el control, con la latencia del modelo local medida.

### Task 6: Grabación completa, transcripción final y reporte
- **Objetivo:** el reporte preciso para el supervisor.
- **Guía:**
  - Grabar con MediaRecorder en paralelo al streaming. Si iOS no lo permite, usar la transcripción en vivo y avisarlo en la UI.
  - Crear `/api/transcribe`, que llama a Scribe batch con diarización y términos clave, y valida el tamaño del audio.
  - Crear `/api/report`, que usa `LLM_MODEL_REPORT` y devuelve un JSON validado con:
    - el estado de cada control (hablado, no confirmado o no hablado) con su evidencia;
    - los temas fuera del ATS;
    - 2 o 3 preguntas de cierre que priorizan los controles críticos.
  - Diseñar la pantalla del reporte con el resumen arriba y el detalle por control.
  - Preparar 3 transcripciones de prueba: una completa, una con 2 omisiones plantadas y una con un tema fuera del ATS.
  - Escribir un script `eval` que corra las transcripciones de prueba contra el modelo local y contra 1 o 2 modelos de OpenRouter, y compare aciertos y latencia.
- **Tests:** las rutas mockeadas y el esquema del reporte. El `eval` se corre a mano.
- **Demo:** después de una charla con 2 omisiones, el reporte las marca como no habladas y propone preguntas sobre ellas. La tabla del `eval` muestra si el Qwen local alcanza o si hay que pasar a OpenRouter.

### Task 7: Preguntas de cierre, lectura en voz alta y exportación
- **Objetivo:** cerrar los huecos antes de empezar la tarea.
- **Guía:**
  - Mostrar un checkbox por pregunta. Al marcarla, el control pasa a "confirmado por el supervisor" y el resumen se actualiza.
  - Crear `/api/tts` con ElevenLabs TTS (voz en español) y botones opcionales para leer cada pregunta o todas.
  - Agregar la vista para imprimir o guardar como PDF con hora, ATS, controles y confirmaciones.
- **Tests:** la lógica de confirmación y la ruta de TTS mockeada.
- **Demo:** el teléfono lee "¿Quién es el vigía de fuego?", el supervisor marca la pregunta y el reporte queda 7/7.

### Task 8: Preparar la demo y pulir lo visual
- **Objetivo:** una demo de 2 minutos que no falle.
- **Guía:**
  - Agregar el modo guion, que reproduce una transcripción guardada con tiempos.
  - Mostrar errores para falta de créditos (402), límite de requests (429), LLM local caído (con una sugerencia de pasar al respaldo) y micrófono denegado.
  - Pulir la UI con componentes de v0.
  - Hacer una checklist previa a la demo: PC prendida, Hermes sin usar el servidor, Tailscale conectado en el iPhone y la laptop, keys de respaldo cargadas en Vercel.
  - Escribir el guion de la charla actuada de 40 segundos, con 2 omisiones plantadas, y medir los créditos de ElevenLabs por charla.
- **Tests:** recorrido completo en el iPhone, en modo local y en el respaldo de Vercel, con micrófono real y con el modo guion.
- **Demo:** la demo completa, ensayada.

### Task 9: Factibilidad offline con datos reales
- **Objetivo:** responder "¿y sin señal?" con números.
- **Guía:** escribir `docs/offline-factibilidad.md` con:
  - el análisis ya funcionando con un LLM local, con la latencia y los aciertos medidos en el `eval`;
  - lo que falta para que todo sea offline: speech-to-text en el dispositivo (Whisper vía whisper.cpp o WhisperKit) y un modelo más chico para correr en el teléfono o en un equipo en locación;
  - la visión como etapa siguiente, con detector o VLM ajustado con fotos de la cuenca;
  - lo que queda por validar en campo.
- **Demo:** una slide o sección del pitch con los números.

### Task 10 (opcional): Foto del frente de trabajo
- **Objetivo:** que lo que se ve en el lugar genere preguntas que el ATS no cubre.
- **Guía:**
  - Agregar la captura con `<input capture>` antes de la charla.
  - Crear `/api/analyze-photo` con un modelo de visión de OpenRouter, porque el Qwen local es solo texto. Lista los elementos visibles y los cruza con el ATS.
  - Sumar las preguntas resultantes a las preguntas de cierre.
- **Tests:** el esquema de salida y la ruta mockeada.
- **Demo:** foto de una línea con manómetro → aparece la pregunta "¿Está despresurizada y bloqueada?".
