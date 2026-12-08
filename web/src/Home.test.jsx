import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Home } from "./Home.jsx";

describe("Home", () => {
  it("shows the name and the slogan", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).toContain("Primer Paso");
    expect(html).toContain("El primer paso de la tarea es demostrar que la conocés.");
  });
});
