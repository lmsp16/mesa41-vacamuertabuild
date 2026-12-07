# Vaca Muerta Build · Propuestas finalistas (HSE)

Borrador para decidir en equipo. Hackathon: miércoles 9/12, 08:00–14:00, demo de 2 min + 2 min de preguntas.

Criterios del jurado, de mayor a menor peso:
1. Solución y demo: ¿funciona y resuelve el problema?
2. Problema real: ¿es real y está bien entendido?
3. Potencial de adopción: ¿una operadora o empresa de servicios lo podría pilotear?
4. Uso de IA: ¿la IA hace el trabajo central o es decorativa?
5. Originalidad: ¿es nuevo frente a lo que ya existe?

---

## Opción A · "El ATS que escucha"

Fichas: **H06** (Análisis de trabajo seguro), **H26** (Riesgo residual durante una tarea crítica), y de forma secundaria **H04** (Comprensión de la inducción).

### Problema

Antes de una tarea crítica, la cuadrilla firma un ATS y hace una charla de seguridad de unos minutos. Esa charla es la última barrera antes de empezar, pero nadie verifica qué se dijo. Riesgos y controles que figuran en el ATS pueden quedar sin mencionar, y lo que se habló puede no coincidir con lo que está escrito: otro número de vigías, otro punto de bloqueo, una tarea nueva que no estaba prevista. El supervisor no tiene cómo saberlo sin estar encima de cada charla.

### Qué hace el MVP

1. El supervisor elige el ATS del día en un Android y apoya el teléfono durante la charla.
2. El teléfono escucha y transcribe, con la jerga de ese ATS cargada como términos clave.
3. Un LLM compara lo hablado contra la lista cerrada de riesgos y controles del ATS y marca cada uno como **hablado**, **no hablado** o **no confirmado**.
4. Al terminar, el teléfono hace 2 o 3 preguntas cortas sobre lo no confirmado ("¿Quién es el vigía?") para cerrar los huecos y verificar que se entendió.
5. El supervisor ve un resumen: controles cubiertos, controles faltantes, y temas hablados que no están en el ATS (posible cambio de condiciones que obliga a actualizarlo).

### Valor que otorga

- Convierte la charla pre-tarea, hoy invisible, en un registro verificable de qué controles se repasaron.
- Detecta la diferencia entre el ATS escrito y lo que la cuadrilla realmente va a hacer, antes de empezar.
- No acusa: cuando no está seguro pregunta, y la decisión queda en el supervisor.
- El audio puede procesarse en el teléfono sin salir de la locación, lo que resuelve privacidad y falta de señal.

### Cómo aplica a cada criterio

| Criterio | Cómo lo cumple | Riesgo a cuidar |
|---|---|---|
| Solución y demo | Actuamos una charla de 40 s con 2 omisiones plantadas y el teléfono las marca en vivo. | La transcripción del acento del interior. Mitigado con lista cerrada, términos clave, estado "no confirmado" y preguntas de cierre. Probar antes con audios reales. |
| Problema real | La charla pre-tarea es práctica estándar en toda operadora; la ficha H06 la plantea tal cual. | Validar con un ingeniero de campo cómo se hace hoy y qué queda registrado. |
| Potencial de adopción | Funciona con el ATS que ya existe y un celular. Piloto: una cuadrilla, un supervisor, dos semanas. | Aceptación gremial de grabar. Respuesta: el audio no sale del teléfono y no se guarda, solo el resultado. |
| Uso de IA | Central: transcribir habla informal, mapear frases libres a controles del ATS, decidir qué repreguntar. | Ninguno relevante. |
| Originalidad | No conocemos herramientas que auditen la charla hablada contra el ATS; las apps existentes digitalizan el formulario. | Verificar que no exista algo igual en el mercado. |

### Datos para la demo

- 3 o 4 ATS sintéticos (izaje, trabajo en caliente, bloqueo de equipo) con 6 a 8 controles cada uno.
- Glosario de jerga de la cuenca (validar con contacto de petróleo).
- Audio actuado en vivo + audios de prueba con acentos reales, si se consiguen con permiso.

### Qué queda por validar en campo

Precisión de la transcripción con ruido y acentos reales, tiempo que agrega a la charla y aceptación por parte de la cuadrilla.

---

## Opción B · "El viento como disparador"

Fichas: **H15** (Calor, viento y detectores de gas) y **H14** (Avisos de riesgo en tiempo real sin saturar de alertas).

### Problema

Los permisos y ATS se emiten a la mañana con las condiciones de ese momento. Durante el día el viento patagónico cambia, o el calor sube, y tareas que eran seguras dejan de serlo: izajes con grúa, trabajos en altura, trabajos en caliente, tareas expuestas al sol. Nadie cruza de forma sistemática el pronóstico con los permisos activos, y las alertas meteorológicas genéricas se ignoran porque no dicen qué tarea afectan.

### Qué hace el MVP

1. Carga los permisos activos del día (tarea, ubicación, horario, límites: por ejemplo viento máximo para izaje).
2. Consulta el pronóstico real por hora para cada locación (API pública, por ejemplo Open-Meteo).
3. Un LLM cruza ambos y detecta qué tarea específica queda fuera de condiciones y cuándo.
4. Un agente de voz **llama al supervisor responsable**: "A las 15 el viento supera los 45 km/h y tenés dos izajes en el PAD 4. ¿Los reprogramás, los revisás o seguís con una medida extra?".
5. La respuesta queda registrada junto al permiso, con hora y motivo. Si el supervisor no atiende, escala al siguiente responsable.

### Valor que otorga

- Pasa de una alerta meteorológica genérica a un aviso sobre una tarea concreta, con una decisión registrada.
- Anticipa el problema con horas de margen en lugar de enterarse cuando ya está soplando.
- Deja trazabilidad: quién decidió qué sobre cada permiso afectado por el clima.
- Los límites por tipo de tarea son configurables y salen de normas y procedimientos que ya existen.

### Cómo aplica a cada criterio

| Criterio | Cómo lo cumple | Riesgo a cuidar |
|---|---|---|
| Solución y demo | Durante la demo suena el teléfono, el agente explica qué tarea está en riesgo y el supervisor responde por voz. Pronóstico real del día en Neuquén. | Que el pronóstico del día no muestre nada interesante. Tener un modo con pronóstico grabado de un día de viento. |
| Problema real | El viento es un condicionante diario en la cuenca y el jurado lo vive. La ficha H15 lo plantea tal cual. | Validar con contacto de petróleo qué tareas se suspenden por viento o calor y con qué límites. |
| Potencial de adopción | Solo necesita el listado de permisos del día y el teléfono del supervisor. No requiere hardware. | Integración con el sistema de permisos de cada operadora. Para el piloto alcanza con una planilla. |
| Uso de IA | Central: interpretar permisos en texto libre, decidir qué tareas afecta cada cambio, conducir la llamada y entender la respuesta. | Un jurado podría verlo como reglas + alertas. Hay que mostrar que la IA lee el permiso, no una tabla. |
| Originalidad | Las alertas meteorológicas existen; cruzarlas con permisos activos y resolverlas en una llamada con decisión registrada, no conocemos. | Verificar que los sistemas de permisos de trabajo actuales no lo traigan. |

### Datos para la demo

- Pronóstico real por hora (API pública, sin costo).
- 10 a 15 permisos sintéticos en 3 o 4 locaciones con distintos tipos de tarea.
- Tabla de límites por tipo de tarea (viento para izaje, índice de calor para trabajo físico), sacada de normas públicas.

### Qué queda por validar en campo

Límites reales que usa cada operadora, qué tan precisa es la previsión para cada locación y si el supervisor prefiere llamada, mensaje o ambos.

---

## Comparación rápida

| | A · ATS que escucha | B · Viento como disparador |
|---|---|---|
| Momento de la demo | Charla actuada en vivo, el teléfono marca omisiones | El teléfono suena con un aviso concreto |
| Riesgo técnico | Medio-alto (transcripción de acentos) | Bajo |
| Dato real en la demo | Audio en vivo | Pronóstico real del día |
| Uso del modelo en el dispositivo | Muy justificado (privacidad, sin señal) | Opcional (respaldo sin señal) |
| Uso de ElevenLabs | Transcripción (Scribe) | Llamada de voz + transcripción de la respuesta |
| Dominio que necesitamos | Bajo-medio | Bajo |

## Para decidir

- [ ] Probar 3 o 4 audios reales con acento del interior en Scribe (con y sin términos clave). Si detecta bien los controles, A es viable.
- [ ] Preguntar al contacto de petróleo: ¿cómo se hace hoy la charla pre-tarea y qué queda registrado? ¿Qué tareas se suspenden por viento o calor y quién lo decide?
- [ ] Elegir una opción antes del martes a la noche.
