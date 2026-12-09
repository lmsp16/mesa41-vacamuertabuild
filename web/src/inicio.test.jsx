import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Inicio, Reporte } from "./screens.jsx";

describe("Inicio", () => {
  it("pide el legajo y no muestra nombres ni el reporte", () => {
    const html = renderToStaticMarkup(
      <Inicio
        loading={false}
        error=""
        legajoInicial=""
        role="worker"
        onRole={() => undefined}
        onRetry={() => undefined}
        onContinue={() => undefined}
        demoOperario=""
        onDemo={() => undefined}
      />,
    );

    expect(html).toContain("Legajo");
    expect(html).toContain("Elegir tarea");
    expect(html).not.toContain("Mateo");
    expect(html).not.toContain("Alvarez");
    expect(html).not.toContain("Reporte de la empresa");
    expect(html).not.toContain("Nombre");
  });

  it("muestra el reporte solo al referente HSE", () => {
    const html = renderToStaticMarkup(
      <Inicio
        loading={false}
        error=""
        legajoInicial=""
        role="hse"
        onRole={() => undefined}
        onRetry={() => undefined}
        onContinue={() => undefined}
        demoOperario=""
        onDemo={() => undefined}
      />,
    );

    expect(html).toContain("Reporte de la empresa");
    expect(html).not.toContain("Mateo");
  });
});

describe("Reporte", () => {
  it("no pide el reporte de la cuadrilla cuando el rol es operario", () => {
    globalThis.window = { location: { search: "" } };
    const html = renderToStaticMarkup(<Reporte role="worker" onRole={() => undefined} />);

    expect(html).toContain("El reporte de la cuadrilla lo ve HSE SME.");
    expect(html).not.toContain("Operarios");
  });
});
