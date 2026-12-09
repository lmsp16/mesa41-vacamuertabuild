# Decisiones del proyecto

Registro de decisiones del equipo para Vaca Muerta Build. El proyecto vigente es **Primer Paso**, descripto en [primer-paso.md](primer-paso.md).

## Vigentes: Primer Paso (2026-12-08, reunión del equipo)

| # | Tema | Decisión | Alternativas descartadas | Motivo |
|---|---|---|---|---|
| P1 | Proyecto | Desafío propio: app que mide el conocimiento del operario sobre los riesgos de la tarea antes de hacerla, con preguntas generadas por IA a partir del ATS. | "El ATS que escucha" (ver historial); opciones A y B de `propuestas-finalistas.md`. | Decisión de la reunión del equipo (`Vacamuertabuild - mesa41.vtt`). |
| P2 | Nombre | **Primer Paso**. Lema: "El primer paso de la tarea es demostrar que la conocés." | Vaca Sabia, PREVA, 20 Segundos, Antes de Arrancar, La Previa, entre otros. | Elección de Lucas. |
| P3 | Equipo | 3 participantes: Lucas, Juan Cruz y Gabriela. Los créditos son por participante. | — | Gabriela aporta la experiencia de dominio HSE. |
| P4 | Formato de respuesta | Opción múltiple o sí/no. | Respuestas escritas. | En campo nadie escribe respuestas largas, y lo escrito a mano después no se puede leer. |
| P5 | Anti-trampa | Timer de 10 a 20 segundos por pregunta. | Sin límite de tiempo. | Evita que el operario busque la respuesta en el celular o en un chatbot. |
| P6 | Salidas | Dos: feedback para el operario (puntaje, áreas a mejorar, link de estudio) y reporte para la operadora o la contratista (a quién capacitar y en qué). | Solo un puntaje. | La contratista es la que capacita y necesita saber dónde están las brechas. |
| P7 | Datos | 2 o 3 ATS ficticios con descripción de la tarea, riesgos y criticidad. Respuestas simuladas por el equipo. Dominio validado con la experiencia de Gabriela. | Formularios reales. | No hay acceso a datos reales. El mapa HSE permite datos sintéticos. |
| P8 | Alcance | Compromiso chico para las 12:30; los extras se suman solo si sobra tiempo. | — | Prioridad a una demo que funcione de punta a punta. |
| P9 | Extras, en orden | 1) respuesta por voz con ElevenLabs (voz a texto); 2) puntaje acumulado anual con reconocimiento. | Face ID como extra (ver P24). | La voz además dificulta hacer trampa. |
| P10 | Construcción | El código lo escriben agentes de IA (Kiro y Cursor), en JavaScript, en el repo de Lucas. | — | Rapidez y sencillez. |
| P11 | Hosting | La app corre en local. | Hosting pago. | El hackathon no da créditos de hosting específicos para la app. |
| P12 | LLM | LLM local de Lucas (Qwen3.8-27B EXL3 a 2.5 bpw, por tailnet). Si responde mal, se pasa a un modelo pago con unos USD 5 de crédito. | — | Gratis, y el cambio es solo de configuración. Se mantiene el criterio de D7 a D10 del historial. |
| P13 | Presentación | La presentación visual del pitch se hace en Lovable (problema, solución e imágenes de la app), en lugar de un PowerPoint. La app (el formulario web) vive en este repo y no se construye en Lovable. | PowerPoint; construir la app en Lovable. | Confirmado por Lucas. Aprovecha los créditos de Lovable sin gastarlos en la app. |
| P14 | Pitch | Destacar que si un compañero sopla la respuesta, igual fomenta la comunicación de riesgos dentro de la cuadrilla. | — | Convierte una debilidad en valor. |
| P15 | Diseño | Mobile-first. | Tablet; ambos. | Elección de Lucas. Se usa en el iPhone proyectado. |
| P16 | Reporte de empresa | Operarios simulados precargados (unos 12, de 2 contratistas, con patrones plantados) más los resultados de la demo, guardados en JSON local. | Solo el operario de la demo. | El reporte tiene que mostrar a quién capacitar y en qué. |
| P17 | Stack | Vite + React (JavaScript) en `web/` y Express en `server/`, con npm workspaces. Tailwind, Framer Motion, zod, Vitest. | Next.js en JavaScript. | Elección de Lucas. Reemplaza D20 del historial. |
| P18 | Corrección | El puntaje y el semáforo los calcula el código. La IA genera las preguntas, el feedback y las recomendaciones del reporte (sobre números ya calculados). | Que el LLM corrija. | Con opción múltiple la corrección es determinística; evita errores y cifras inventadas. |
| P19 | Anti-trampa en el cliente | La respuesta correcta nunca viaja al celular; el servidor corrige y valida el timer. | Corrección en el cliente. | Si no, se ve inspeccionando la página. |
| P20 | Latencia | Las preguntas se generan mientras el operario lee los riesgos; banco de preguntas pregeneradas como respaldo. | Generar al tocar "empezar". | El Qwen local tarda unos 15 s para 5 preguntas. |
| P21 | Semáforo | Verde ≥80% sin críticos fallados; amarillo 60–80%; rojo <60% o un crítico fallado. Recomienda, no bloquea. | — | Supuesto, a validar con Gabriela. |
| P22 | Modelo local | `http://desk-lm.tail97488.ts.net:8888/v1`, modelo `qwen3.8-27b-exl3-2.5bpw`, key `local`, en `.env`. Llamadas con `json_object` y `enable_thinking: false`. | — | Verificado: 3 preguntas en 8.7 s con JSON válido. Servidor llama-swap, solo por tailnet. |
| P23 | Operación en la demo | Meeting mode apagado, hermes-gateway pausado, llamada de calentamiento al iniciar. | — | llama-swap carga un modelo por vez y la GPU se comparte con Hermes y Telegram. |
| P24 | Face ID | Descartado para la demo. Queda como mejora futura. | Extra de la demo. | Decisión de Lucas. |
| P25 | Fuente de las preguntas en la demo | Banco de preguntas de ejemplo + conocimiento general del modelo, a partir del ATS. | RAG en la demo. | Alcance de la mañana. |
| P26 | RAG | Mejora futura: generar las preguntas a partir de la documentación propia de la empresa (procedimientos, ATS, lecciones aprendidas), citando la fuente. Va en el pitch. | — | Ata las preguntas a la norma interna de cada operadora y reduce respuestas discutibles del modelo. |
| P27 | Banco y quiz | El quiz no llama al modelo. Toma 2 o 3 preguntas `approved` del banco, con al menos una `critica` si existe. Borradores y rechazadas no salen. La correcta sigue en el servidor. `npm run draft` pide 15 a 20 borradores por ATS, con `fuenteAts` copiada de un paso, un control o una descripción. HSE SME los aprueba en `/sme`. | Generar las preguntas mientras el operario lee los riesgos (P20). | El quiz tiene que abrir al toque, y una pregunta no llega al operario si HSE SME no la vio. |
| P28 | Semáforo | Rojo si falla alguna pregunta `critica`. Amarillo si solo fallan preguntas normales. Verde si están todas bien. La misma función vale para el seed. El porcentaje se muestra y no pinta el color. | Verde ≥80% sin críticos, amarillo 60–80%, rojo <60% o un riesgo de criticidad alta fallado (P21). | La criticidad que importa es la de la pregunta que HSE SME marcó, no un corte de porcentaje. |
| P29 | IA que no bloquea | `POST /api/answer` y `GET /api/result/:quizId` devuelven puntaje y semáforo sin esperar al modelo. El texto va en `GET /api/result/:quizId/feedback`. El reporte espera igual. Tope 8 segundos, un solo intento, y un texto fijo en español si falla. Un link de estudio caído deja un warning y el servidor arranca. | Timeout de 60 segundos y un reintento (el comportamiento anterior de `tryTwice`). Frenar el arranque si un link de estudio no responde. | En la sala el resultado tiene que verse enseguida. El modelo es un extra, no un candado. |
| P30 | Rol HSE SME | El interruptor Operario / HSE SME queda en `localStorage`. `/sme` lista el banco, filtra por estado (borrador primero) y permite aprobar, rechazar y editar. El guardado es atómico y el proceso recarga ese banco. | Generar el rol de cero, o guardarlo solo en `sessionStorage`. | El interruptor ya estaba. La revisión tiene que sobrevivir un refresh y el próximo quiz tiene que ver lo aprobado. |

### Pendientes

- [x] Herramienta de presentación: Lovable (P13).
- [x] Face ID: descartado para la demo (P24).
- [x] Averiguar el endpoint del servidor del modelo local y probar `GET /v1/models` (ver P22).
- [x] Diseñar la app (ver [plan-primer-paso.md](plan-primer-paso.md)).
- [ ] Validar con Gabriela las reglas del semáforo (P28) y el banco aprobado.

## Historial: El ATS que escucha (descartado el 2026-12-08)

Este proyecto fue reemplazado por Primer Paso. Su plan queda en [plan-ats-que-escucha.md](plan-ats-que-escucha.md) como referencia. Las decisiones técnicas marcadas con ✓ siguen sirviendo para Primer Paso.

| # | Tema | Decisión | Motivo |
|---|---|---|---|
| D1 | Proyecto | Opción A de `propuestas-finalistas.md`. | Reemplazado por P1. |
| D2 | Núcleo | Audio de la charla pre-tarea en lugar de visión. | La alerta en tiempo real por video no era viable en 6 horas; los modelos chicos sin ajuste alucinan en escenas industriales. |
| D3 | Visión | Extra opcional: foto que genera preguntas, nunca alertas. | Bajo riesgo y evita la cámara punitiva. |
| D4 | Offline ✓ | Demo online; lo offline como hoja de ruta. | Riesgo alto para la demo. |
| D5 | Construcción ✓ | Código escrito con Kiro y Cursor; v0 solo para componentes de UI. | Los 100 créditos de Lovable pueden no alcanzar para construir. |
| D6 | Lovable ✓ | No se usa para el núcleo de la app. | Lovable AI consume los mismos créditos de construcción. |
| D7 | LLM ✓ | LLM configurado por variables de entorno, vía API compatible con OpenAI. | Ni Vercel AI Gateway ni las suscripciones de Cursor/Kiro sirven como API de la app. |
| D8 | LLM principal ✓ | Qwen3.8-27B EXL3 a 2.5 bpw en la PC de Lucas, por Tailscale. | Gratis. |
| D9 | LLM de respaldo ✓ | OpenRouter con un modelo barato (presupuesto ahora de unos USD 5, ver P12). | Cambio solo de configuración. |
| D10 | Servidor local ✓ | Servidor compatible con OpenAI (probablemente TabbyAPI). Solo por la tailnet, sin Funnel. | No exponer el endpoint a internet. |
| D11 | Despliegue | App en la laptop con `tailscale serve`; Vercel de respaldo. | Vercel no llega a la tailnet; el iPhone exige HTTPS para el micrófono. Se revisa al diseñar Primer Paso. |
| D12 | Dispositivo | iPhone proyectado desde la laptop. | Se revisa al diseñar Primer Paso. |
| D13–D16 | Transcripción y UI | Scribe Live + batch, tildado en vivo, preguntas de cierre con checkbox. | Específicas del proyecto descartado. |
| D17 | Datos ✓ | ATS sintéticos con estructura de ATS públicos y jerga de la cuenca. | El mapa HSE permite datos sintéticos. |
| D18 | Persistencia | Sin base de datos. | Se revisa al diseñar Primer Paso (el puntaje acumulado podría necesitarla). |
| D19 | Cuentas ✓ | Cuentas de respaldo por participante. | Ahora son 3 participantes (P3). |
| D20 | Stack | Next.js + TypeScript + Tailwind + shadcn/ui. | Se revisa al diseñar Primer Paso (P10 pide JavaScript). |
