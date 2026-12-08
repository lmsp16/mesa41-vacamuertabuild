import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { apiGet } from "./api.js";
import { Home } from "./Home.jsx";
import { TimerRing } from "./TimerRing.jsx";
import { createQuizTimer } from "./timer.js";
import { BigButton, Chip, ErrorState, LoadingState, Screen, maxCriticidad } from "./ui.jsx";

const LIGHT = {
  verde: { label: "Verde", className: "bg-[#3d9a5f]" },
  amarillo: { label: "Amarillo", className: "bg-[#e2b340] text-[#14160f]" },
  rojo: { label: "Rojo", className: "bg-[#d4534a]" },
};

export function Inicio({ loading, error, operarios, demo, onRetry, onElegir, onManual, onDemo }) {
  const [nombre, setNombre] = useState("");
  const [empresa, setEmpresa] = useState("");
  if (loading) {
    return <LoadingState text="Cargando operarios…" />;
  }
  if (error) {
    return <ErrorState text={error} onRetry={onRetry} />;
  }
  const demoReady = demo.operario !== "" && demo.contratista !== "" && demo.tareaId !== "";
  return (
    <Screen>
      <Home />
      {demoReady ? (
        <BigButton tone="gold" onClick={onDemo}>
          {`Empezar: ${demo.operario}`}
        </BigButton>
      ) : null}
      <div className="flex flex-col gap-3">
        {operarios.map((operario) => (
          <BigButton key={operario.id} onClick={() => onElegir(operario)}>
            {`${operario.nombre} · ${operario.contratista}`}
          </BigButton>
        ))}
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (nombre.trim() === "" || empresa.trim() === "") {
            return;
          }
          onManual({ operario: nombre.trim(), contratista: empresa.trim() });
        }}
      >
        <label className="flex flex-col gap-2 text-sm">
          Nombre
          <input
            className="min-h-16 rounded-2xl bg-[#23281a] px-4 text-lg"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Nombre"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm">
          Contratista
          <input
            className="min-h-16 rounded-2xl bg-[#23281a] px-4 text-lg"
            value={empresa}
            onChange={(event) => setEmpresa(event.target.value)}
            placeholder="Contratista"
          />
        </label>
        <BigButton tone="gold" submit disabled={nombre.trim() === "" || empresa.trim() === ""}>
          Continuar
        </BigButton>
      </form>
      <a className="text-center text-[#e2b340]" href="/reporte">
        Reporte de la empresa
      </a>
      <p className="text-sm text-[#f6f3ea]/55">Vaca Muerta Build</p>
    </Screen>
  );
}

function TaskMark({ id }) {
  const className = "h-12 w-12 shrink-0 rounded-2xl bg-[#14160f] p-2 text-[#e2b340]";
  if (id === "trabajo-en-altura") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M9 21V3M9 3h7M9 8h5M9 13h5M9 18h5" />
      </svg>
    );
  }
  if (id === "izaje-con-grua") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M3 7h18M12 7v7M8 20h8M12 14v6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M12 3c2 4 6 6 6 10a6 6 0 1 1-12 0c0-4 4-6 6-10z" />
    </svg>
  );
}

export function Tareas({ loading, error, tasks, onRetry, onElegir }) {
  if (loading) {
    return <LoadingState text="Cargando tareas…" />;
  }
  if (error) {
    return <ErrorState text={error} onRetry={onRetry} />;
  }
  return (
    <Screen>
      <h2 className="text-3xl font-semibold">Elegir tarea</h2>
      <div className="flex flex-col gap-3">
        {tasks.map((task, index) => (
          <motion.button
            key={task.id}
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onElegir(task)}
            className="min-h-28 rounded-2xl bg-[#23281a] px-4 py-4 text-left"
          >
            <div className="flex items-start gap-3">
              <TaskMark id={task.id} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-lg font-semibold">{task.titulo}</span>
                  <Chip criticidad={maxCriticidad(task.riesgos)} />
                </div>
                <p className="mt-2 text-sm text-[#f6f3ea]/75">{task.descripcion}</p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </Screen>
  );
}

export function Riesgos({ tarea, loading, error, onReady, onBack }) {
  return (
    <Screen
      footer={
        <div className="flex flex-col gap-3">
          {loading ? <p>Armando las preguntas…</p> : null}
          {error ? <p className="text-[#ffb0a8]">{error}</p> : null}
          <BigButton tone="gold" disabled={loading} onClick={onReady}>
            Estoy listo
          </BigButton>
        </div>
      }
    >
      <button type="button" className="min-h-12 text-left text-lg text-[#e2b340]" onClick={onBack}>
        Volver
      </button>
      <h2 className="text-3xl font-semibold">{tarea.titulo}</h2>
      <p>{tarea.descripcion}</p>
      <ul className="flex flex-col gap-3">
        {tarea.riesgos.map((riesgo) => (
          <li key={riesgo.id} className="rounded-2xl bg-[#23281a] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">{riesgo.nombre}</h3>
              <Chip criticidad={riesgo.criticidad} />
            </div>
            <p className="mt-2 text-sm text-[#f6f3ea]/75">{riesgo.descripcion}</p>
            <p className="mt-3 text-sm font-semibold">Controles</p>
            <ul className="mt-2 list-disc pl-5 text-sm">
              {riesgo.controles.map((control) => (
                <li key={control}>{control}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function Quiz({ pregunta, index, total, durationMs, correccion, enviando, error, onAnswer, onNext }) {
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const [selectedId, setSelectedId] = useState("");
  const [locked, setLocked] = useState(false);
  const startedRef = useRef(0);
  const answeredRef = useRef(false);
  const intervalRef = useRef(0);
  const pendingRef = useRef(null);

  useEffect(() => {
    answeredRef.current = false;
    pendingRef.current = null;
    setLocked(false);
    setSelectedId("");
    setRemainingMs(durationMs);
    startedRef.current = Date.now();
    const timer = createQuizTimer({
      durationMs,
      onSubmit: (opcion) => {
        if (answeredRef.current) {
          return;
        }
        answeredRef.current = true;
        setLocked(true);
        const payload = { opcion, ms: durationMs };
        pendingRef.current = payload;
        onAnswer(payload);
      },
    });
    intervalRef.current = window.setInterval(() => {
      if (answeredRef.current) {
        window.clearInterval(intervalRef.current);
        return;
      }
      const elapsed = Date.now() - startedRef.current;
      const decision = timer.advance(elapsed);
      setRemainingMs(timer.remainingMs());
      if (decision.submit) {
        window.clearInterval(intervalRef.current);
      }
    }, 100);
    return () => window.clearInterval(intervalRef.current);
  }, [pregunta.id, durationMs, onAnswer]);

  function choose(opcionId) {
    if (answeredRef.current || correccion) {
      return;
    }
    answeredRef.current = true;
    setLocked(true);
    window.clearInterval(intervalRef.current);
    setSelectedId(opcionId);
    const payload = { opcion: opcionId, ms: Date.now() - startedRef.current };
    pendingRef.current = payload;
    onAnswer(payload);
  }

  const footer = (
    <div className="flex flex-col gap-3">
      {enviando ? <p>Enviando la respuesta…</p> : null}
      {error && !correccion ? <p className="text-[#ffb0a8]">{error}</p> : null}
      {error && !correccion ? (
        <BigButton
          tone="gold"
          disabled={enviando}
          onClick={() => {
            if (pendingRef.current) {
              onAnswer(pendingRef.current);
            }
          }}
        >
          Reintentar
        </BigButton>
      ) : null}
      {correccion ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-semibold">{correccion.correcta ? "Bien" : "A repasar"}</p>
          <p className="max-h-36 overflow-y-auto">{correccion.explicacion}</p>
          <BigButton tone="gold" onClick={onNext}>
            {correccion.completa ? "Ver resultado" : "Siguiente"}
          </BigButton>
        </div>
      ) : null}
    </div>
  );

  return (
    <Screen footer={enviando || error || correccion ? footer : null}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#f6f3ea]/70">{`${index + 1} de ${total}`}</p>
        <TimerRing remainingMs={remainingMs} durationMs={durationMs} />
      </div>
      <h2 className="text-2xl font-semibold leading-snug">{pregunta.prompt}</h2>
      <div className="flex flex-col gap-3">
        {pregunta.opciones.map((opcion) => {
          const marked = correccion !== null;
          const isCorrect = marked && opcion.id === correccion.opcionCorrectaId;
          const isChosen = selectedId === opcion.id;
          const mark = isCorrect ? "border-[#3d9a5f]" : isChosen && marked ? "border-[#d4534a]" : "border-transparent";
          return (
            <button
              key={opcion.id}
              type="button"
              disabled={locked || enviando || marked}
              onClick={() => choose(opcion.id)}
              className={`min-h-20 rounded-2xl border-2 bg-[#23281a] px-4 text-left text-xl ${mark}`}
            >
              {opcion.texto}
            </button>
          );
        })}
      </div>
    </Screen>
  );
}

export function Resultado({ loading, error, result, onRetry }) {
  if (loading) {
    return <LoadingState text="Cargando el resultado…" />;
  }
  if (error || !result) {
    return <ErrorState text={error || "No hay resultado."} onRetry={onRetry} />;
  }
  const light = LIGHT[result.semaforo];
  return (
    <Screen>
      <h2 className="text-3xl font-semibold">Resultado</h2>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#e2b340]">Puntaje</p>
      <motion.p
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-7xl font-semibold"
      >
        {`${result.puntaje}%`}
      </motion.p>
      <p className={`w-fit rounded-full px-4 py-2 text-lg font-semibold ${light.className}`}>{`Semáforo ${light.label}`}</p>
      <p>La app recomienda. No bloquea el trabajo.</p>
      <div>
        <h3 className="text-xl font-semibold">Riesgos a repasar</h3>
        {result.riesgosARevisar.length === 0 ? <p className="mt-2">Ninguno. Seguí así.</p> : null}
        <ul className="mt-3 flex flex-col gap-3">
          {result.riesgosARevisar.map((riesgo) => (
            <li key={riesgo.riesgoId} className="rounded-2xl bg-[#23281a] p-4">
              <p className="font-semibold">{riesgo.nombre}</p>
              {riesgo.recurso ? (
                <a className="mt-2 inline-block text-[#e2b340] underline" href={riesgo.recurso.url} target="_blank" rel="noreferrer">
                  {riesgo.recurso.titulo}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-[#23281a] p-4">
        <h3 className="text-lg font-semibold">Feedback</h3>
        <p className="mt-2">{result.feedback || result.feedbackError}</p>
      </div>
      <a className="text-center text-[#e2b340]" href={`/reporte?contratista=${encodeURIComponent(result.contratista)}`}>
        Ver el reporte de la contratista
      </a>
    </Screen>
  );
}

function cellClass(porcentaje) {
  if (porcentaje === null) {
    return "bg-white/10";
  }
  if (porcentaje >= 80) {
    return "bg-[#3d9a5f]";
  }
  if (porcentaje >= 60) {
    return "bg-[#e2b340] text-[#14160f]";
  }
  return "bg-[#d4534a]";
}

export function ReporteView({ data, contratista, onContratista }) {
  const tasks = [];
  for (const riesgo of data.riesgos) {
    let group = tasks.find((item) => item.tareaId === riesgo.tareaId);
    if (!group) {
      group = { tareaId: riesgo.tareaId, tareaTitulo: riesgo.tareaTitulo, riesgos: [] };
      tasks.push(group);
    }
    group.riesgos.push(riesgo);
  }
  return (
    <Screen>
      <a className="text-[#e2b340]" href="/">
        Inicio
      </a>
      <h2 className="text-3xl font-semibold">Reporte</h2>
      <label className="flex flex-col gap-2 text-sm">
        Contratista
        <select
          className="min-h-14 rounded-2xl bg-[#23281a] px-4 text-lg"
          value={contratista}
          onChange={(event) => onContratista(event.target.value)}
        >
          <option value="">Todas</option>
          {data.contratistas.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        <article className="rounded-2xl bg-[#23281a] p-3">
          <p className="text-xs uppercase">Operarios</p>
          <p className="text-2xl font-semibold">{data.resumen.operarios}</p>
        </article>
        <article className="rounded-2xl bg-[#23281a] p-3">
          <p className="text-xs uppercase">Promedio</p>
          <p className="text-2xl font-semibold">{`${data.resumen.promedio}%`}</p>
        </article>
        <article className="rounded-2xl bg-[#23281a] p-3">
          <p className="text-xs uppercase">En rojo</p>
          <p className="text-2xl font-semibold">{data.resumen.enRojo}</p>
        </article>
      </div>
      {tasks.map((task) => (
        <div key={task.tareaId} className="overflow-x-auto">
          <h3 className="mb-2 font-semibold">{task.tareaTitulo}</h3>
          <table className="min-w-max border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-[#14160f] px-2 py-2 text-left">Operario</th>
                {task.riesgos.map((riesgo) => (
                  <th key={riesgo.riesgoId} className="w-20 px-1 py-2 font-medium">
                    {riesgo.nombre}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.filas.map((fila) => (
                <tr key={fila.operario}>
                  <th className="sticky left-0 bg-[#14160f] px-2 py-2 text-left font-medium">{fila.operario}</th>
                  {task.riesgos.map((riesgo) => {
                    const cell = fila.celdas.find((item) => item.riesgoId === riesgo.riesgoId);
                    const porcentaje = cell ? cell.porcentaje : null;
                    return (
                      <td key={riesgo.riesgoId} className={`rounded-lg px-2 py-3 text-center ${cellClass(porcentaje)}`}>
                        {porcentaje === null ? "–" : `${porcentaje}`}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <div>
        <h3 className="text-xl font-semibold">Capacitar primero</h3>
        {data.brechas.length === 0 ? <p className="mt-2">No hay brechas bajo 80%.</p> : null}
        <ol className="mt-3 flex flex-col gap-2">
          {data.brechas.slice(0, 5).map((brecha) => (
            <li key={brecha.riesgoId} className="rounded-2xl bg-[#23281a] px-4 py-3">
              {`${brecha.nombre} · ${brecha.promedio}%`}
            </li>
          ))}
        </ol>
      </div>
      <div className="rounded-2xl bg-[#23281a] p-4">
        <h3 className="font-semibold">Recomendación de capacitación</h3>
        <p className="mt-2">{data.insights || data.insightsError}</p>
      </div>
    </Screen>
  );
}

export function Reporte() {
  const initial = new URLSearchParams(window.location.search).get("contratista") ?? "";
  const [contratista, setContratista] = useState(initial);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const query = contratista === "" ? "" : `?contratista=${encodeURIComponent(contratista)}`;
    apiGet(`/api/report${query}`)
      .then((body) => {
        if (active) {
          setData(body);
          setError("");
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [contratista, attempt]);

  if (loading && !data) {
    return <LoadingState text="Cargando el reporte…" />;
  }
  if (error && !data) {
    return <ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} />;
  }
  return <ReporteView data={data} contratista={contratista} onContratista={setContratista} />;
}
