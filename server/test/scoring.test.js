import { describe, expect, it } from "vitest";
import { ANSWER_MARGIN_MS } from "../src/constants.js";
import { isAnswerLate } from "../src/quiz.js";
import { scoreQuiz, trafficLight } from "../src/scoring.js";

describe("scoreQuiz y semáforo", () => {
  it("marca rojo un 90% con un riesgo crítico fallado", () => {
    const items = [];
    for (let index = 0; index < 9; index += 1) {
      items.push({ riesgoId: "ok", correcta: true });
    }
    items.push({ riesgoId: "crit", correcta: false });
    const scored = scoreQuiz(items);

    expect(scored.porcentaje).toBe(90);
    expect(scored.porRiesgo.find((row) => row.riesgoId === "crit")?.fallado).toBe(true);
    expect(
      trafficLight({
        porcentaje: scored.porcentaje,
        riesgos: [
          { criticidad: "baja", fallado: false },
          { criticidad: "alta", fallado: true },
        ],
      }),
    ).toBe("rojo");
  });

  it("aplica los bordes del semáforo", () => {
    expect(trafficLight({ porcentaje: 80, riesgos: [{ criticidad: "alta", fallado: false }] })).toBe("verde");
    expect(trafficLight({ porcentaje: 60, riesgos: [{ criticidad: "media", fallado: true }] })).toBe("amarillo");
    expect(trafficLight({ porcentaje: 59, riesgos: [{ criticidad: "baja", fallado: true }] })).toBe("rojo");
    expect(trafficLight({ porcentaje: 80, riesgos: [{ criticidad: "alta", fallado: true }] })).toBe("rojo");
  });

  it("cuenta fuera de tiempo pasado el margen de 2 segundos", () => {
    expect(ANSWER_MARGIN_MS).toBe(2000);
    expect(isAnswerLate(20000 + ANSWER_MARGIN_MS, 20000)).toBe(false);
    expect(isAnswerLate(20000 + ANSWER_MARGIN_MS + 1, 20000)).toBe(true);
  });
});
