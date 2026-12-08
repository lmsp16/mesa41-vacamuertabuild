function latestResults(resultados) {
  const map = new Map();
  for (const row of resultados) {
    const key = `${row.operario}||${row.tareaId}`;
    const previous = map.get(key);
    if (!previous || row.creado > previous.creado) {
      map.set(key, row);
    }
  }
  return [...map.values()];
}

function taskTitle(tasks, tareaId) {
  const task = tasks.find((item) => item.id === tareaId);
  return task ? task.titulo : tareaId;
}

function findRisk(rows, riesgoId) {
  let found = null;
  for (const row of rows) {
    const hit = row.porRiesgo.find((item) => item.riesgoId === riesgoId);
    if (hit) {
      found = hit;
    }
  }
  return found;
}

function worstLight(values) {
  if (values.includes("rojo")) {
    return "rojo";
  }
  if (values.includes("amarillo")) {
    return "amarillo";
  }
  return "verde";
}

export function buildReport(resultados, tasks, contratista) {
  const latest = latestResults(resultados);
  const contratistas = [...new Set(latest.map((row) => row.contratista))].sort((left, right) =>
    left.localeCompare(right, "es"),
  );
  const filtered = contratista === "" ? latest : latest.filter((row) => row.contratista === contratista);
  const riesgos = tasks.flatMap((task) =>
    task.riesgos.map((riesgo) => ({
      riesgoId: riesgo.id,
      nombre: riesgo.nombre,
      criticidad: riesgo.criticidad,
      tareaId: task.id,
      tareaTitulo: task.titulo,
    })),
  );
  const byOperator = new Map();
  for (const row of filtered) {
    const list = byOperator.get(row.operario) ?? [];
    list.push(row);
    byOperator.set(row.operario, list);
  }

  const filas = [...byOperator.entries()]
    .sort((left, right) => left[0].localeCompare(right[0], "es"))
    .map(([operario, rows]) => ({
      operario,
      contratista: rows[0].contratista,
      semaforoPeor: worstLight(rows.map((row) => row.semaforo)),
      celdas: riesgos.map((riesgo) => {
        const hit = findRisk(rows, riesgo.riesgoId);
        if (!hit || hit.total === 0) {
          return { riesgoId: riesgo.riesgoId, porcentaje: null };
        }
        return {
          riesgoId: riesgo.riesgoId,
          porcentaje: Math.round((hit.aciertos / hit.total) * 100),
        };
      }),
    }));

  const promedioPorRiesgo = riesgos
    .map((riesgo) => {
      const values = [];
      for (const rows of byOperator.values()) {
        const hit = findRisk(rows, riesgo.riesgoId);
        if (!hit || hit.total === 0) {
          continue;
        }
        values.push((hit.aciertos / hit.total) * 100);
      }
      if (values.length === 0) {
        return null;
      }
      const promedio = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
      return { ...riesgo, promedio };
    })
    .filter((riesgo) => riesgo !== null);

  const operariosEnRojo = [];
  for (const [operario, rows] of byOperator.entries()) {
    const rojos = rows.filter((row) => row.semaforo === "rojo");
    if (rojos.length === 0) {
      continue;
    }
    operariosEnRojo.push({
      operario,
      contratista: rows[0].contratista,
      puntajeMinimo: Math.min(...rojos.map((row) => row.puntaje)),
      tareas: rojos.map((row) => taskTitle(tasks, row.tareaId)),
    });
  }
  operariosEnRojo.sort(
    (left, right) => left.puntajeMinimo - right.puntajeMinimo || left.operario.localeCompare(right.operario, "es"),
  );

  const rank = { alta: 0, media: 1, baja: 2 };
  const brechas = promedioPorRiesgo
    .filter((riesgo) => riesgo.promedio < 80)
    .sort(
      (left, right) =>
        left.promedio - right.promedio ||
        rank[left.criticidad] - rank[right.criticidad] ||
        left.nombre.localeCompare(right.nombre, "es"),
    );

  const puntajes = filtered.map((row) => row.puntaje);
  const promedio =
    puntajes.length === 0 ? 0 : Math.round(puntajes.reduce((sum, value) => sum + value, 0) / puntajes.length);

  return {
    contratista: contratista === "" ? "todas" : contratista,
    contratistas,
    resumen: {
      operarios: byOperator.size,
      resultados: filtered.length,
      promedio,
      enRojo: operariosEnRojo.length,
    },
    riesgos,
    filas,
    promedioPorRiesgo,
    operariosEnRojo,
    brechas,
  };
}

export function insightPayload(report) {
  return {
    contratista: report.contratista,
    promedioGeneral: report.resumen.promedio,
    cantidadOperarios: report.resumen.operarios,
    cantidadEnRojo: report.resumen.enRojo,
    promedioPorRiesgo: report.promedioPorRiesgo.map((riesgo) => ({
      riesgoId: riesgo.riesgoId,
      nombre: riesgo.nombre,
      criticidad: riesgo.criticidad,
      promedio: riesgo.promedio,
    })),
    operariosEnRojo: report.operariosEnRojo.map((row) => ({
      operario: row.operario,
      puntajeMinimo: row.puntajeMinimo,
      tareas: row.tareas,
    })),
    brechas: report.brechas.map((riesgo) => ({
      riesgoId: riesgo.riesgoId,
      nombre: riesgo.nombre,
      criticidad: riesgo.criticidad,
      promedio: riesgo.promedio,
    })),
  };
}
