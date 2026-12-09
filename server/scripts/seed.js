import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { dataDir, loadTasks } from "../src/content.js";
import { scoreQuiz, trafficLight } from "../src/scoring.js";

export const CONTRATISTA_A = "Andes Servicios Petroleros";
export const CONTRATISTA_B = "Patagonia Montajes";
export const RECENT_FROM = "2026-06-01";

const OPERARIOS = [
  { id: "op-01", legajo: "1001", nombre: "Mateo Alvarez", contratista: CONTRATISTA_A, ingreso: "2022-04-12" },
  { id: "op-02", legajo: "1002", nombre: "Sofia Benitez", contratista: CONTRATISTA_A, ingreso: "2021-11-03" },
  { id: "op-03", legajo: "1003", nombre: "Bruno Castillo", contratista: CONTRATISTA_A, ingreso: "2023-02-18" },
  { id: "op-04", legajo: "1004", nombre: "Lucia Dominguez", contratista: CONTRATISTA_A, ingreso: "2023-08-01" },
  { id: "op-05", legajo: "1005", nombre: "Thiago Escobar", contratista: CONTRATISTA_A, ingreso: "2026-09-15" },
  { id: "op-06", legajo: "1006", nombre: "Valentina Ferreyra", contratista: CONTRATISTA_A, ingreso: "2026-10-02" },
  { id: "op-07", legajo: "1007", nombre: "Joaquin Godoy", contratista: CONTRATISTA_B, ingreso: "2020-06-20" },
  { id: "op-08", legajo: "1008", nombre: "Camila Herrera", contratista: CONTRATISTA_B, ingreso: "2022-01-09" },
  { id: "op-09", legajo: "1009", nombre: "Facundo Ibarra", contratista: CONTRATISTA_B, ingreso: "2024-05-11" },
  { id: "op-10", legajo: "1010", nombre: "Martina Juarez", contratista: CONTRATISTA_B, ingreso: "2024-12-01" },
  { id: "op-11", legajo: "1011", nombre: "Nicolas Luna", contratista: CONTRATISTA_B, ingreso: "2026-08-19" },
  { id: "op-12", legajo: "1012", nombre: "Abril Molina", contratista: CONTRATISTA_B, ingreso: "2026-11-03" },
];

export function failedRiskIds(operario, tareaId) {
  const recent = operario.ingreso >= RECENT_FROM;
  const empresaB = operario.contratista === CONTRATISTA_B;
  if (empresaB && tareaId === "trabajo-en-altura") {
    if (recent) {
      return ["caida-distinto-nivel", "caida-objetos", "lineas-aereas", "viento-pad"];
    }
    return ["caida-distinto-nivel", "caida-objetos"];
  }
  if (recent && tareaId === "trabajo-en-altura") {
    return ["caida-distinto-nivel", "viento-pad"];
  }
  if (recent && tareaId === "izaje-con-grua") {
    return ["caida-carga"];
  }
  if (recent && tareaId === "trabajo-en-caliente") {
    return ["atmosfera-explosiva"];
  }
  return [];
}

export function buildSeed(tasks) {
  const resultados = [];
  let index = 0;
  for (const operario of OPERARIOS) {
    for (const task of tasks) {
      const failed = new Set(failedRiskIds(operario, task.id));
      for (const riesgoId of failed) {
        if (!task.riesgos.some((riesgo) => riesgo.id === riesgoId)) {
          throw new Error(`El seed nombra un riesgo inexistente: ${riesgoId}`);
        }
      }
      const items = task.riesgos.map((riesgo) => ({
        riesgoId: riesgo.id,
        correcta: !failed.has(riesgo.id),
      }));
      const scored = scoreQuiz(items);
      const porRiesgo = scored.porRiesgo.map((row) => {
        const riesgo = task.riesgos.find((item) => item.id === row.riesgoId);
        return {
          ...row,
          criticidad: riesgo.criticidad,
        };
      });
      const semaforo = trafficLight({
        porcentaje: scored.porcentaje,
        riesgos: porRiesgo.map((row) => ({ criticidad: row.criticidad, fallado: row.fallado })),
      });
      const creado = new Date(Date.UTC(2026, 10, 1, 12, 0, 0) + index * 60 * 60 * 1000).toISOString();
      index += 1;
      resultados.push({
        quizId: `seed-${operario.id}-${task.id}`,
        operario: operario.nombre,
        contratista: operario.contratista,
        tareaId: task.id,
        puntaje: scored.porcentaje,
        semaforo,
        porRiesgo: porRiesgo.map((row) => ({
          riesgoId: row.riesgoId,
          aciertos: row.aciertos,
          total: row.total,
          fallado: row.fallado,
        })),
        feedback: null,
        feedbackError: null,
        creado,
      });
    }
  }
  return { operarios: OPERARIOS, resultados };
}

export function writeSeed(dir, seed) {
  const folder = path.join(dir, "seed");
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, "operarios.json"), `${JSON.stringify(seed.operarios, null, 2)}\n`, "utf8");
  writeFileSync(path.join(folder, "resultados.json"), `${JSON.stringify(seed.resultados, null, 2)}\n`, "utf8");
}

function isDirectRun() {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return import.meta.url === pathToFileURL(entry).href;
}

if (isDirectRun()) {
  const tasks = loadTasks(dataDir);
  writeSeed(dataDir, buildSeed(tasks));
  console.log("seed written");
}
