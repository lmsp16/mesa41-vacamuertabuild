# Primer Paso

> **El primer paso de la tarea es demostrar que la conocés.**

Proyecto del equipo para Vaca Muerta Build (vertical HSE), miércoles 9/12/2026. Desafío propio, definido en la reunión del 8/12 (transcripción: `Vacamuertabuild - mesa41.vtt`). Las decisiones están en [decisiones.md](decisiones.md).

**Equipo:** Lucas Mombello, Juan Cruz y Gabriela Acha (experiencia en HSE).

## Caso de uso

1. El operario elige la tarea que va a hacer.
2. La app le muestra los riesgos que figuran en el ATS de esa tarea.
3. La IA genera, a partir del ATS, preguntas cortas de opción múltiple o sí/no, adaptadas a los riesgos y a su criticidad.
4. El operario responde cada pregunta con un tiempo límite de 10 a 20 segundos, para que no alcance a buscar la respuesta en el celular o en un chatbot.
5. La IA evalúa las respuestas y genera dos salidas:
   - **Para el operario:** su puntaje y las áreas que tiene que reforzar (por ejemplo, trabajo en altura), con los riesgos asociados y un link a material para estudiarlas.
   - **Para la operadora o la contratista:** un reporte con las brechas de conocimiento de su gente, para saber a quién capacitar y en qué.

**Idea para el pitch:** si un compañero le "sopla" la respuesta, igual se gana algo, porque la cuadrilla está hablando de los riesgos entre sí ("cuidado, no te pongas abajo de la carga"). Si no se la sopla, la app detecta que no la sabe; si se la sopla, ahora la sabe.

## Formulario: El desafío propio

**El problema**
El crecimiento rápido de la industria trae una alta rotación del personal que hace las tareas. Por eso no hay garantía de que cada operario conozca los riesgos de la tarea que va a hacer. Hoy ese conocimiento casi no se mide antes de empezar, y cuando falta, la consecuencia puede ser un accidente.

**A quién le duele**
Primero al operario que hace la tarea, y también a sus ayudantes y a quienes trabajan alrededor, porque un accidente afecta a todo ese entorno. También le duele a la contratista, que responde por su personal y tiene que capacitarlo, y a la operadora dueña de la instalación.

**Qué hay para trabajar**
Datos ficticios: 2 o 3 tareas descriptas como ATS, cada una con la descripción de la tarea, sus riesgos y su criticidad. Las respuestas de los operarios las vamos a simular nosotros. Como no tenemos formularios reales, la base de dominio es la experiencia de Gabriela en HSE.

**Un buen resultado a las 12:30**
Una web simple y vistosa que funcione de punta a punta: elegir una tarea, ver sus riesgos, responder preguntas de opción múltiple generadas por IA con tiempo límite, y recibir las dos salidas, el feedback para el operario y el reporte para la operadora o la contratista.

**Qué no hace falta (opcional)**
Formularios y datos reales de una empresa, e integración con sistemas existentes. Para la demo, las preguntas salen de un banco de ejemplo y del conocimiento general del modelo. Quedan como extras, solo si sobra tiempo:
- responder por voz (ElevenLabs, de voz a texto);
- un puntaje acumulado en el año con reconocimiento al operario.

Y como mejoras futuras, fuera de la demo:
- generar las preguntas a partir de la documentación propia de cada empresa (procedimientos, ATS, lecciones aprendidas) con búsqueda sobre esos documentos (RAG);
- verificar la identidad de quien responde con Face ID.

**¿Cómo lo van a resolver?**
Una web donde la IA hace el trabajo central:
- lee el ATS de la tarea y genera preguntas adaptadas a sus riesgos y a su criticidad;
- evalúa las respuestas y detecta en qué riesgos falla el operario;
- redacta el feedback personalizado con recomendaciones y el reporte para la empresa.

El código lo escribimos con agentes de IA y la presentación la armamos como una web hecha con IA, en lugar de un PowerPoint.

**¿Qué tecnologías usan?**
- App web en JavaScript, programada con agentes de IA (Kiro y Cursor).
- Corre en local con un LLM local (Qwen). Si no rinde, pasamos a un modelo pago con unos USD 5 de crédito.
- ElevenLabs para las respuestas por voz, si llegamos.
- Lovable para la presentación visual del pitch. La app vive en este repo.

## Alcance

**Compromiso para las 12:30**
- Selección de tarea entre 2 o 3 ATS sintéticos.
- Vista de riesgos de la tarea.
- Preguntas generadas por IA, de opción múltiple o sí/no, con timer. Fuente: banco de preguntas de ejemplo y conocimiento general del modelo.
- Corrección automática de las respuestas.
- Feedback para el operario (puntaje, áreas a mejorar, link de estudio).
- Reporte para la operadora o la contratista.

**Extras, en orden, si sobra tiempo**
1. Respuesta por voz con ElevenLabs (voz a texto).
2. Puntaje acumulado anual con reconocimiento (idea de Gabriela: "competencia sin ser competencia", visible en la plataforma).

**Mejoras futuras (fuera de la demo, van al pitch)**
- **RAG sobre la documentación de la empresa:** las preguntas se generan a partir de los procedimientos, ATS y lecciones aprendidas propios de cada operadora o contratista, en lugar del conocimiento general del modelo. Esto ata cada pregunta a la norma interna y permite citar la fuente.
- **Face ID:** verificar que quien responde es el operario que dice ser.

**Fuera del alcance**
Datos o formularios reales, integración con sistemas de la operadora, respuestas escritas a mano.

## Pendientes

- [x] Presentación visual en Lovable; la app (formulario web) en este repo.
- [x] Face ID: descartado para la demo, queda como mejora futura.
- [x] Definir el diseño de la app: ver [plan-primer-paso.md](plan-primer-paso.md).
