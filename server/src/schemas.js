import { z } from "zod";

export const recursoSchema = z
  .object({
    titulo: z.string().min(1),
    url: z.string().url(),
  })
  .strict();

export const riesgoSchema = z
  .object({
    id: z.string().min(1),
    nombre: z.string().min(1),
    descripcion: z.string().min(1),
    criticidad: z.enum(["alta", "media", "baja"]),
    controles: z.array(z.string().min(1)).min(1),
    recurso: recursoSchema,
  })
  .strict();

export const atsSchema = z
  .object({
    id: z.string().min(1),
    titulo: z.string().min(1),
    descripcion: z.string().min(1),
    pasos: z.array(z.string().min(1)).min(1),
    riesgos: z.array(riesgoSchema).min(4).max(6),
  })
  .strict()
  .superRefine((ats, ctx) => {
    const ids = ats.riesgos.map((riesgo) => riesgo.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Los id de los riesgos deben ser únicos.",
        path: ["riesgos"],
      });
    }
  });

export const opcionSchema = z
  .object({
    id: z.string().min(1),
    texto: z.string().min(1),
    correcta: z.boolean(),
  })
  .strict();

function oneCorrectOption(question, ctx) {
  const correctas = question.opciones.filter((opcion) => opcion.correcta);
  if (correctas.length !== 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "La pregunta debe tener exactamente una opción correcta.",
      path: ["opciones"],
    });
  }

  const ids = question.opciones.map((opcion) => opcion.id);
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Los id de las opciones deben ser únicos.",
      path: ["opciones"],
    });
  }
}

export const questionSchema = z
  .object({
    id: z.string().min(1),
    riesgoId: z.string().min(1),
    enunciado: z.string().min(1),
    opciones: z.array(opcionSchema).min(2).max(4),
    explicacion: z.string().min(1),
  })
  .strict()
  .superRefine(oneCorrectOption);

export const bankSchema = z.array(questionSchema).min(6).max(8);

const generatedOptionSchema = z.object({
  id: z.string().min(1),
  texto: z.string().min(1),
  correcta: z.boolean(),
});

const generatedQuestionObject = z.object({
  riesgoId: z.string().min(1),
  prompt: z.string().min(1),
  explicacion: z.string().min(1),
  opciones: z.array(generatedOptionSchema).min(2).max(4),
});

export const generatedQuestionSchema = generatedQuestionObject.superRefine(oneCorrectOption);

export const generatedBatchSchema = z.object({
  preguntas: z.array(generatedQuestionSchema).min(1),
});

export const bankQuestionSchema = generatedQuestionObject
  .extend({
    id: z.string().min(1),
  })
  .superRefine(oneCorrectOption);

export const quizRequestSchema = z.object({
  operario: z.string().trim().min(1).max(80),
  contratista: z.string().trim().min(1).max(80),
  tareaId: z.string().trim().min(1).max(80),
});

export const answerRequestSchema = z.object({
  quizId: z.string().trim().min(1).max(80),
  preguntaId: z.string().trim().min(1).max(80),
  opcion: z.string().max(40),
  ms: z.number().finite().min(0).max(600000),
});

export const operarioSchema = z.object({
  id: z.string().min(1),
  legajo: z.string().regex(/^\d{4,8}$/),
  nombre: z.string().min(1),
  contratista: z.string().min(1),
  ingreso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const storedRiskSchema = z.object({
  riesgoId: z.string().min(1),
  aciertos: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  fallado: z.boolean(),
});

export const storedResultSchema = z.object({
  quizId: z.string().min(1),
  operario: z.string().min(1),
  contratista: z.string().min(1),
  tareaId: z.string().min(1),
  puntaje: z.number().int().min(0).max(100),
  semaforo: z.enum(["verde", "amarillo", "rojo"]),
  porRiesgo: z.array(storedRiskSchema).min(1),
  feedback: z.string().nullable(),
  feedbackError: z.string().nullable(),
  creado: z.string().min(1),
});

export const feedbackTextSchema = z.object({
  texto: z.string().trim().min(1),
});
