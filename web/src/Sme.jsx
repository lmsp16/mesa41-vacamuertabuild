import { useEffect, useState } from "react";
import { apiGet, apiPatch, apiPost } from "./api.js";
import { RoleSwitch } from "./screens.jsx";
import { BigButton, Screen } from "./ui.jsx";

const FILTERS = [
  { id: "draft", label: "Borrador" },
  { id: "approved", label: "Aprobada" },
  { id: "rejected", label: "Rechazada" },
  { id: "all", label: "Todas" },
];

const STATUS_ORDER = { draft: 0, approved: 1, rejected: 2 };

function statusLabel(status) {
  if (status === "approved") {
    return "Aprobada";
  }
  if (status === "rejected") {
    return "Rechazada";
  }
  return "Borrador";
}

function QuestionCard({ pregunta, onStatus, onSave }) {
  const [editing, setEditing] = useState(false);
  const [enunciado, setEnunciado] = useState(pregunta.enunciado);
  const [explicacion, setExplicacion] = useState(pregunta.explicacion);
  const [critica, setCritica] = useState(pregunta.critica);
  const [opciones, setOpciones] = useState(pregunta.opciones);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setEnunciado(pregunta.enunciado);
    setExplicacion(pregunta.explicacion);
    setCritica(pregunta.critica);
    setOpciones(pregunta.opciones);
    setEditing(false);
    setError("");
  }, [pregunta]);

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-2xl bg-[#23281a] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold uppercase text-[#e2b340]">{statusLabel(pregunta.status)}</p>
        <p className="text-sm">{pregunta.critica ? "Crítica" : "Normal"}</p>
      </div>
      <p className="mt-3 text-lg font-semibold">{pregunta.enunciado}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {pregunta.opciones.map((opcion) => (
          <li key={opcion.id} className="text-sm">
            {opcion.correcta ? "Correcta · " : ""}
            {opcion.texto}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-[#f6f3ea]/75">{`Fuente ATS: ${pregunta.fuenteAts}`}</p>
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          disabled={busy}
          className="min-h-12 rounded-xl bg-[#3d9a5f] px-3 font-semibold text-[#14160f]"
          onClick={() => run(() => onStatus(pregunta.id, "approved"))}
        >
          Aprobar
        </button>
        <button
          type="button"
          disabled={busy}
          className="min-h-12 rounded-xl bg-[#d4534a] px-3 font-semibold"
          onClick={() => run(() => onStatus(pregunta.id, "rejected"))}
        >
          Rechazar
        </button>
        <button type="button" className="min-h-12 rounded-xl bg-[#14160f] px-3 font-semibold" onClick={() => setEditing((value) => !value)}>
          Editar
        </button>
      </div>
      {editing ? (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => onSave(pregunta.id, { enunciado, explicacion, critica, opciones }));
          }}
        >
          <label className="flex flex-col gap-2 text-sm">
            Pregunta
            <textarea className="min-h-24 rounded-xl bg-[#14160f] px-3 py-2" value={enunciado} onChange={(event) => setEnunciado(event.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={critica} onChange={(event) => setCritica(event.target.checked)} />
            Crítica
          </label>
          {opciones.map((opcion, index) => (
            <label key={opcion.id} className="flex flex-col gap-2 text-sm">
              {`Opción ${opcion.id}`}
              <input
                className="min-h-12 rounded-xl bg-[#14160f] px-3"
                value={opcion.texto}
                onChange={(event) => {
                  const texto = event.target.value;
                  setOpciones((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, texto } : item)));
                }}
              />
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correcta-${pregunta.id}`}
                  checked={opcion.correcta}
                  onChange={() => {
                    setOpciones((current) => current.map((item, itemIndex) => ({ ...item, correcta: itemIndex === index })));
                  }}
                />
                Correcta
              </span>
            </label>
          ))}
          <label className="flex flex-col gap-2 text-sm">
            Explicación
            <textarea className="min-h-20 rounded-xl bg-[#14160f] px-3 py-2" value={explicacion} onChange={(event) => setExplicacion(event.target.value)} />
          </label>
          <BigButton tone="gold" submit disabled={busy}>
            Guardar
          </BigButton>
        </form>
      ) : null}
      {error ? <p className="mt-3 text-[#ffb0a8]">{error}</p> : null}
    </article>
  );
}

export function Sme({ role, onRole }) {
  const [tasks, setTasks] = useState([]);
  const [tareaId, setTareaId] = useState("");
  const [preguntas, setPreguntas] = useState([]);
  const [filter, setFilter] = useState("draft");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");

  useEffect(() => {
    if (role !== "hse") {
      setLoading(false);
      return undefined;
    }
    let active = true;
    apiGet("/api/tasks")
      .then((body) => {
        if (!active) {
          return;
        }
        const list = Array.isArray(body) ? body : body.tasks;
        setTasks(list);
        setTareaId((current) => {
          if (current !== "") {
            return current;
          }
          if (list.some((task) => task.id === "izaje-con-grua")) {
            return "izaje-con-grua";
          }
          return list[0]?.id ?? "";
        });
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [role]);

  useEffect(() => {
    if (role !== "hse" || tareaId === "") {
      return undefined;
    }
    let active = true;
    setLoading(true);
    setPreguntas([]);
    apiGet(`/api/sme/bank/${tareaId}`)
      .then((body) => {
        if (active) {
          setPreguntas(body.preguntas);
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
  }, [role, tareaId, attempt]);

  async function generate() {
    if (tareaId === "" || generating) {
      return;
    }
    setGenerating(true);
    setGenerateError("");
    try {
      const body = await apiPost(`/api/sme/bank/${tareaId}/drafts`, {});
      setPreguntas(body.preguntas);
      setFilter("draft");
    } catch (generateFailure) {
      setGenerateError(generateFailure.message);
    } finally {
      setGenerating(false);
    }
  }

  async function patch(preguntaId, body) {
    const saved = await apiPatch(`/api/sme/bank/${tareaId}/${preguntaId}`, body);
    setPreguntas((current) => current.map((pregunta) => (pregunta.id === preguntaId ? saved : pregunta)));
  }

  if (role !== "hse") {
    return (
      <Screen>
        <RoleSwitch role={role} onChange={onRole} />
        <a className="text-[#e2b340]" href="/">
          Inicio
        </a>
        <h2 className="text-3xl font-semibold">Banco de preguntas</h2>
        <p>El banco lo revisa HSE SME.</p>
      </Screen>
    );
  }

  const visible = preguntas
    .filter((pregunta) => filter === "all" || pregunta.status === filter)
    .slice()
    .sort((left, right) => STATUS_ORDER[left.status] - STATUS_ORDER[right.status]);

  return (
    <Screen>
      <RoleSwitch role={role} onChange={onRole} />
      <a className="text-[#e2b340]" href="/">
        Inicio
      </a>
      <a className="text-[#e2b340]" href="/reporte">
        Ver el reporte de la contratista
      </a>
      <h2 className="text-3xl font-semibold">Banco de preguntas</h2>
      <label className="flex flex-col gap-2 text-sm">
        Tarea
        <select
          className="min-h-14 rounded-2xl bg-[#23281a] px-4 text-lg"
          value={tareaId}
          onChange={(event) => setTareaId(event.target.value)}
        >
          {tasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.titulo}
            </option>
          ))}
        </select>
      </label>
      <BigButton tone="gold" disabled={generating || tareaId === ""} onClick={generate}>
        {generating ? "Generando preguntas..." : "Generar preguntas"}
      </BigButton>
      {generateError ? <p className="text-[#ffb0a8]">{generateError}</p> : null}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Estado">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            className={`min-h-12 rounded-xl px-3 text-sm font-semibold ${filter === item.id ? "bg-[#e2b340] text-[#14160f]" : "bg-[#23281a]"}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {loading ? <p>Cargando preguntas…</p> : null}
      {error && !loading ? (
        <div className="flex flex-col gap-3">
          <p className="text-[#ffb0a8]">{error}</p>
          <BigButton tone="gold" onClick={() => setAttempt((value) => value + 1)}>
            Reintentar
          </BigButton>
        </div>
      ) : null}
      {!loading && !error && visible.length === 0 ? <p>No hay preguntas en este filtro.</p> : null}
      {!loading && !error
        ? visible.map((pregunta) => (
            <QuestionCard
              key={pregunta.id}
              pregunta={pregunta}
              onStatus={(preguntaId, status) => patch(preguntaId, { status })}
              onSave={(preguntaId, body) => patch(preguntaId, body)}
            />
          ))
        : null}
    </Screen>
  );
}
