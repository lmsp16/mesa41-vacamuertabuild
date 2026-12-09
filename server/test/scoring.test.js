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
      trafficLight([
        { critica: false, correcta: true },
        { critica: true, correcta: false },
      ]),
    ).toBe("rojo");
  });

  it("aplica la regla por pregunta crítica", () => {
    expect(trafficLight([{ critica: true, correcta: true }, { critica: false, correcta: true }])).toBe("verde");
    expect(trafficLight([{ critica: true, correcta: true }, { critica: false, correcta: false }])).toBe("amarillo");
    expect(trafficLight([{ critica: false, correcta: false }])).toBe("amarillo");
    expect(trafficLight([{ critica: true, correcta: false }])).toBe("rojo");
  });

  it("cuenta fuera de tiempo pasado el margen de 2 segundos", () => {
    expect(ANSWER_MARGIN_MS).toBe(2000);
    expect(isAnswerLate(20000 + ANSWER_MARGIN_MS, 20000)).toBe(false);
    expect(isAnswerLate(20000 + ANSWER_MARGIN_MS + 1, 20000)).toBe(true);
  });
});
