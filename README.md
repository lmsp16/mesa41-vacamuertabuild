# Primer Paso

**El primer paso de la tarea es demostrar que la conocés.**

Vertical HSE · Vaca Muerta Build · 9 de diciembre de 2026.

Equipo: Mesa 41

Este documento es la pieza para el PDF del pitch y la referencia del repo. Los dos minutos hablados no se leen de acá: van abajo, en [Cómo decirlo en 2 minutos](#cómo-decirlo-en-2-minutos). La guía de la sala es [pitchvacamuertabuilder.netlify.app](https://pitchvacamuertabuilder.netlify.app/).

## Por qué importa

La cuenca crece rápido y rota gente. El operario que entra a un pad puede no haber hecho esa maniobra en esa locación. El ATS existe, se lee en la charla pre-tarea, y después no queda registro de si esa persona entendió los riesgos que lo pueden lastimar a él y a quien trabaja al lado.

Quien pierde, en este orden:

- **Las personas.** La seguridad y el bienestar del operario, y de quienes trabajan al lado en la misma locación. El hueco no se ve hasta el accidente.
- **Las instalaciones y el ambiente.** Un incidente también daña equipos, la locación y el entorno.
- **La plata, en segundo plano.** Lo que se gasta de más, lo que se pierde o lo que se deja de ganar: una cuadrilla parada, un reproceso, un día que no sale.

Primer Paso mide ese conocimiento en el momento en que todavía se puede hacer algo: antes de la tarea. No reemplaza al supervisor y no autoriza ni bloquea el trabajo. Recomienda.

Si un compañero sopla la respuesta, la cuadrilla igual se quedó hablando del riesgo ("no te pongas debajo de la carga"). Si nadie la sopla, el reporte muestra el hueco.

## El proceso de negocio

Dos salidas, un solo recorrido.

```mermaid
flowchart TD
  A[Operario se identifica] --> B[Elige la tarea del día]
  B --> C[Lee los riesgos del ATS]
  C --> D[Responde preguntas con 20 segundos]
  D --> E[Ve puntaje, semáforo y qué repasar]
  E --> F[La contratista ve a quién capacitar y en qué]
```

1. HSE SME abre `/sme`, revisa los borradores del banco y aprueba los que sirven. Cada pregunta muestra la línea del ATS de la que sale.
2. El operario elige su legajo, o usa el botón de la demo.
3. Elige la tarea. En la demo hay tres ATS sintéticos: trabajo en altura, izaje con grúa móvil y trabajo en caliente.
4. Lee riesgos, criticidad y controles. El quiz no espera a la IA: sale de las preguntas ya aprobadas.
5. Responde 2 o 3 preguntas, siempre con al menos una crítica si el banco la tiene. Opciones grandes, pensadas para guantes. 20 segundos por pregunta. Si no llega, cuenta como incorrecta. La respuesta correcta no viaja en el quiz.
6. Ve al toque el puntaje, el semáforo y los riesgos a repasar, con la línea del ATS citada. El texto de la IA llega después, o un texto fijo si pasan 8 segundos.
7. La contratista abre el reporte: promedios por riesgo, quién está en rojo, a quién capacitar primero, y una recomendación. Esa recomendación también espera como máximo 8 segundos.

Semáforo, según la marca `critica` de la pregunta:

| Color | Regla |
|---|---|
| Verde | Todas las preguntas bien |
| Amarillo | Falló solo preguntas normales |
| Rojo | Falló alguna pregunta crítica |

La app recomienda hablar con el supervisor. No impide arrancar.

## Cómo decirlo en 2 minutos

Reloj de la sala: **20 segundos de problema, 80 de demo, 20 de piloto.** Después, 2 minutos de preguntas. Uno habla. Otro maneja el teléfono. Cero slides de arquitectura en esos 120 segundos. Cero cifras que no podamos señalar en la pantalla.

**20" · Problema.**  
"Con la rotación de la cuenca, nadie garantiza que el operario conozca los riesgos de la tarea que va a hacer. Hoy eso casi no se mide antes de empezar. Primer Paso lo mide en el teléfono, y le dice a la contratista a quién capacitar."

**80" · Demo. Un solo usuario.**  
HSE SME abre `/sme` y aprueba un borrador de izaje: se ve la línea del ATS. Cambia el rol a Operario. Un toque en `Empezar: Ramiro Quiroga`. Tres preguntas. Una crítica mal contestada. Resultado en rojo, con esa línea del ATS citada. El feedback de la IA carga después, o el texto fijo si tarda. `Ver el reporte de la contratista`.

**20" · Piloto.**  
"Lo probamos con tres ATS sintéticos y operarios inventados, revisados con la experiencia de Gabriela. En campo falta correrlo una semana con los ATS reales de una contratista, antes de la charla pre-tarea, sin bloquear el permiso de trabajo."

## Dónde vive la IA, y dónde no

La IA no pone la nota. El código corrige, calcula el porcentaje y pinta el semáforo. Cada pregunta es correcta o incorrecta. El resultado se puede repetir.

La IA hace tres trabajos, y ninguno es la nota:

| Momento | Qué escribe | Qué no hace |
|---|---|---|
| Antes de la demo, con `npm run draft` | 15 a 20 borradores por tarea, a partir del ATS, con la línea de origen en `fuenteAts`. Quedan en el banco con estado `draft`. | No entran al quiz hasta que HSE SME las aprueba en `/sme`. |
| Al cerrar el quiz | Un texto corto, en tono de cuadrilla, sobre los riesgos que falló. Llega en `GET /api/result/:quizId/feedback`, después del puntaje. | No inventa el puntaje ni frena la pantalla de resultado. |
| En el reporte de la contratista | La recomendación de capacitación, a partir de promedios que el código ya calculó. | No recibe las respuestas crudas para "sacar la cuenta". |

El quiz elige 2 o 3 preguntas `approved`. Si hay alguna crítica, entra al menos una. Los borradores y las rechazadas no salen. Si el modelo no responde, tarda más de 8 segundos o devuelve JSON inválido, no hay reintento: el feedback y la recomendación del reporte usan un texto fijo en español, según el color en el caso del feedback. El operario igual ve el puntaje. El reporte igual muestra los números.

Los borradores de las tres tareas de la demo ya están en el banco, así que la sala no depende de la velocidad del modelo para armar preguntas.

```mermaid
flowchart LR
  subgraph Telefono
    UI[Safari en el iPhone]
  end
  subgraph Laptop
    API[Express]
    Nota[Puntaje y semáforo en código]
    LLM[Cliente OpenAI]
    Banco[Banco de preguntas]
    JSON[(ATS, semillas y results.json)]
  end
  Qwen[Qwen local por tailnet]
  OR[OpenRouter, respaldo]

  UI <--> API
  API --> Nota --> JSON
  API --> LLM
  LLM --> Qwen
  LLM -.-> OR
  API --> Banco
  Banco --> API
```

La respuesta correcta no viaja en `POST /api/quiz`. Viaja recién en `POST /api/answer`, junto con la explicación, cuando esa pregunta ya se contestó. El servidor también mira el reloj: pasados los 20 segundos más un margen de 2 segundos, la respuesta es incorrecta aunque el teléfono la mande tarde.

## Stack de punta a punta

JavaScript, módulos ES, un solo repo, dos paquetes npm.

| Capa | Qué es |
|---|---|
| Teléfono | React, Vite, Tailwind, Framer Motion. Mobile first. Se abre por la IP de la laptop. |
| API | Express en el puerto 3000, validación con zod, escucha en `0.0.0.0`. |
| Demo de un solo puerto | `npm run demo` construye `web/` y Express sirve ese build. |
| Modelo | Paquete `openai` contra una API compatible. Principal: Qwen local (llama-swap, solo por tailnet). Respaldo: cambiar tres variables y usar OpenRouter. |
| Datos | JSON. Tres ATS, un banco por ATS, semillas de 12 operarios de 2 contratistas, y `results.json` con lo que se responde en la demo. Sin base de datos. |
| Pruebas | Vitest. El recorrido de la demo se probó en el navegador y contra la API en vivo. |

Variables, solo los nombres: [docs/CONFIG.md](docs/CONFIG.md). La URL del modelo y la clave viven en `.env`, no en el código. La clave del servidor local es el literal `local`. No es un secreto de producción.

Tareas de la demo, todas ficticias, con jerga de locación:

- `trabajo-en-altura`
- `izaje-con-grua`
- `trabajo-en-caliente`

Cada riesgo tiene un link de estudio a material público de la SRT o de Argentina.gob.ar. Al arrancar se verifican por HTTP. Si alguno falla, el servidor lo deja en un warning y sigue.

## Qué funciona y qué está simulado

Funciona, de punta a punta, en la laptop: identificación, tarea, riesgos, preguntas, timer, corrección, semáforo, feedback y reporte.

Está simulado: los ATS, el banco, los 12 operarios y sus historiales. No hay formularios de una operadora ni integración con un sistema de permisos. Los patrones del reporte están plantados a propósito (una contratista falla más en altura, los ingresos recientes fallan más) para que la demo muestre a quién capacitar.

Los números del reporte de Andes que se ven en pantalla salen de esa semilla más los quizzes de la demo. No son estadísticas de la cuenca.

## Si la IA se equivoca

- La nota no depende del modelo. Una opción es correcta o no.
- Una pregunta con un riesgo que no existe en el ATS se descarta.
- El quiz no usa una pregunta que HSE SME no haya aprobado. Si la generación de borradores falla, el banco que ya está en el repo alcanza para la demo.
- El prompt pide una sola opción defendible como correcta. El servidor mezcla el orden, porque el modelo tendía a dejar la correcta en el mismo lugar.
- El semáforo recomienda. Nadie pierde el permiso de trabajo por un rojo en la app.
- En el piloto, el banco y las reglas del semáforo se validan con el supervisor de la contratista antes de usarlas con una cuadrilla.

## Piloto

Probado con tres ATS escritos para la demo y con el modelo local Qwen. Falta, en campo:

- Correr una semana, en una sola contratista, antes de la charla pre-tarea.
- Cambiar los ATS sintéticos por los de esa empresa.
- Validar el semáforo con quien dirige la cuadrilla.
- Medir si el rojo cambia la charla, no si "la IA acierta".

Lo que le pediríamos a una operadora: los ATS vigentes, los procedimientos de esas tareas y un referente HSE que marque las preguntas discutibles. A cambio, el reporte de brechas de esa cuadrilla.

En esta demo la fuente citada es una línea del ATS (un paso, un control o la descripción del riesgo). Más adelante: generar las preguntas desde la documentación interna de la operadora, y verificar la identidad de quien responde. La voz (para contestar sin tipear y para dificultar la búsqueda en otro chat) queda como extra.

## Preguntas del jurado

Treinta segundos: una frase, un dato que esté en la pantalla o en este documento, y de vuelta a la idea.

**¿Funciona o está simulado?**  
Funciona el recorrido en el teléfono contra el modelo local. Están simulados los ATS y la gente. Con datos reales, el mismo servidor lee los ATS de la contratista.

**¿De dónde salen los datos?**  
Hoy, de tres ATS ficticios y de un banco escrito para la demo, más lo que se responde en la sala. A una operadora le pediríamos sus ATS y procedimientos.

**¿Y si la IA se equivoca?**  
El código pone la nota con las preguntas que HSE SME aprobó. Si el modelo no responde, el puntaje igual aparece y el texto pasa a uno fijo. La app no frena el trabajo.

**¿La IA es central?**  
Sin IA, el banco aprobado alcanza para el quiz. La IA propone borradores antes de la sala, y redacta el feedback y la capacitación sobre los números de esa cuadrilla. HSE SME decide qué pregunta llega al operario.

**¿Quién lo adopta?**  
Lo usa el operario antes de la tarea. Lo compra la contratista, que es quien capacita, o la operadora que quiere ver el hueco de las empresas que entran al yacimiento.

**¿Ya existe algo así?**  
Hoy está el ATS y la charla. No queda una medida, por persona y por riesgo, de si se entendió. Lo nuevo es esa medida, tomada antes de empezar, con el hueco visible para quien capacita.

**¿Y si no saben?**  
Es lo que validaríamos en el piloto. Gabriela responde lo de HSE. Quien construyó el recorrido responde lo de la app.

## Peor día

Treinta segundos. Qué sabemos, qué hacemos, quién decide, cuándo volvemos a informar. Sin culpar, sin minimizar, sin especular.

Ejemplo HSE para ensayar: un operario saca verde en la app y, una hora después, trabaja bajo la carga.

Sabemos que la app dijo verde en esas preguntas y que recomienda, no autoriza. Hacemos parar la maniobra con el supervisor de la cuadrilla, no con la app. Decide el supervisor de la locación. Volvemos a informar cuando esté el hecho, no con una causa inventada. La app no es un permiso de trabajo.

## Antes de las 13

- [ ] Ensayo con reloj: 20" / 80" / 20"
- [ ] Quién presenta y quién maneja el iPhone
- [ ] Demo abierta en el teléfono, y una captura del resultado en rojo por si la red falla
- [ ] Proyecto cargado en la web del hackathon
- [ ] Un peor día respondido en 30 segundos
- [ ] PC del modelo encendida, modelo cargado, meeting mode apagado, hermes-gateway en pausa
- [ ] Laptop e iPhone en la misma red

## Cómo correrlo

```powershell
copy .env.example .env
npm install
npm run dev
```

- Pantalla: `http://<ip-de-la-laptop>:5173`
- API: `http://<ip-de-la-laptop>:3000` (`GET /api/health`)
- Un toque: con `DEMO_OPERARIO`, `DEMO_CONTRATISTA` y `DEMO_TAREA_ID` en `.env`, el inicio muestra `Empezar`
- Un solo puerto, para la sala: `npm run demo`
- Pruebas: `npm test`

Plan y decisiones del equipo: [context/plan-primer-paso.md](context/plan-primer-paso.md), [context/decisiones.md](context/decisiones.md). Flujo de agentes: [AGENTS.md](AGENTS.md).
