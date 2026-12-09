import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet, apiPost, clearPendingQuizzes, startQuiz } from "./api.js";
import { readRole, writeRole } from "./role.js";
import { Sme } from "./Sme.jsx";
import { Inicio, Quiz, Reporte, Resultado, Riesgos, Tareas } from "./screens.jsx";

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    operario: params.get("operario") ?? "",
    contratista: params.get("contratista") ?? "",
  };
}

function digitsOnly(value) {
  return /^\d{1,8}$/.test(value) ? value : "";
}

function Flujo({ role, onRole }) {
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [config, setConfig] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [screen, setScreen] = useState("inicio");
  const [operario, setOperario] = useState("");
  const [contratista, setContratista] = useState("");
  const [tarea, setTarea] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [index, setIndex] = useState(0);
  const [correccion, setCorreccion] = useState(null);
  const [answerError, setAnswerError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [result, setResult] = useState(null);
  const [resultLoading, setResultLoading] = useState(false);
  const [resultError, setResultError] = useState("");
  const [resultAttempt, setResultAttempt] = useState(0);
  const quizRequest = useRef(0);

  useEffect(() => {
    let active = true;
    setBootLoading(true);
    Promise.all([apiGet("/api/config"), apiGet("/api/tasks")])
      .then(([nextConfig, nextTasks]) => {
        if (!active) {
          return;
        }
        setConfig(nextConfig);
        setTasks(Array.isArray(nextTasks) ? nextTasks : nextTasks.tasks);
        setBootError("");
      })
      .catch((error) => {
        if (active) {
          setBootError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setBootLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const resetFlow = useCallback(() => {
    quizRequest.current += 1;
    clearPendingQuizzes();
    setTarea(null);
    setQuiz(null);
    setQuizLoading(false);
    setQuizError("");
    setIndex(0);
    setCorreccion(null);
    setAnswerError("");
    setResult(null);
    setResultError("");
    setResultLoading(false);
    setEnviando(false);
  }, []);

  const beginQuiz = useCallback(async () => {
    if (!tarea || quizLoading) {
      return;
    }
    const requestId = quizRequest.current + 1;
    quizRequest.current = requestId;
    setQuiz(null);
    setQuizLoading(true);
    setQuizError("");
    setIndex(0);
    setCorreccion(null);
    setAnswerError("");
    try {
      const data = await startQuiz({ operario, contratista, tareaId: tarea.id });
      if (quizRequest.current !== requestId) {
        return;
      }
      setQuiz(data);
      setScreen("quiz");
    } catch (error) {
      if (quizRequest.current === requestId) {
        setQuizError(error.message);
      }
    } finally {
      if (quizRequest.current === requestId) {
        setQuizLoading(false);
      }
    }
  }, [contratista, operario, quizLoading, tarea]);

  useEffect(() => {
    if (screen !== "resultado" || !quiz) {
      return undefined;
    }
    let active = true;
    setResultLoading(true);
    setResultError("");
    apiGet(`/api/result/${quiz.quizId}`)
      .then((data) => {
        if (active) {
          setResult(data);
        }
      })
      .catch((error) => {
        if (active) {
          setResultError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setResultLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [screen, quiz, resultAttempt]);

  const submitAnswer = useCallback(
    async ({ opcion, ms }) => {
      if (!quiz) {
        return;
      }
      const pregunta = quiz.questions[index];
      setEnviando(true);
      setAnswerError("");
      try {
        const data = await apiPost("/api/answer", {
          quizId: quiz.quizId,
          preguntaId: pregunta.id,
          opcion,
          ms,
        });
        setCorreccion(data);
      } catch (error) {
        setAnswerError(error.message);
      } finally {
        setEnviando(false);
      }
    },
    [quiz, index],
  );

  const query = readQuery();
  const demoContratista = query.contratista || config?.demo.contratista || "";
  const legajoInicial = digitsOnly(query.operario || config?.demo.operario || "");

  if (screen === "inicio") {
    return (
      <Inicio
        key={`${bootLoading ? "loading" : "ready"}-${legajoInicial}`}
        loading={bootLoading}
        error={bootError}
        legajoInicial={legajoInicial}
        role={role}
        onRole={onRole}
        demoOperario={
          config?.demo.operario && config?.demo.contratista && tasks.some((task) => task.id === config.demo.tareaId)
            ? config.demo.operario
            : ""
        }
        onDemo={() => {
          const task = tasks.find((item) => item.id === config.demo.tareaId);
          if (!task) {
            return;
          }
          resetFlow();
          setOperario(config.demo.operario);
          setContratista(config.demo.contratista);
          setTarea(task);
          setScreen("riesgos");
        }}
        onRetry={() => setAttempt((value) => value + 1)}
        onContinue={(legajo) => {
          resetFlow();
          setOperario(legajo);
          setContratista(demoContratista.trim() === "" ? "Demo" : demoContratista.trim());
          setScreen("tareas");
        }}
      />
    );
  }

  if (screen === "tareas") {
    return (
      <Tareas
        key={operario}
        loading={false}
        error=""
        tasks={tasks}
        legajo={operario}
        onRetry={() => undefined}
        onCambiar={() => {
          resetFlow();
          setOperario("");
          setContratista("");
          setScreen("inicio");
        }}
        onElegir={(task) => {
          quizRequest.current += 1;
          clearPendingQuizzes();
          setTarea(task);
          setQuiz(null);
          setQuizError("");
          setQuizLoading(false);
          setScreen("riesgos");
        }}
      />
    );
  }

  if (screen === "riesgos" && tarea) {
    return (
      <Riesgos
        key={`${operario}:${tarea.id}`}
        tarea={tarea}
        loading={quizLoading}
        error={quizError}
        onReady={beginQuiz}
        onBack={() => {
          quizRequest.current += 1;
          setQuizLoading(false);
          setQuizError("");
          setScreen("tareas");
        }}
      />
    );
  }

  if (screen === "quiz" && quiz) {
    return (
      <Quiz
        pregunta={quiz.questions[index]}
        index={index}
        total={quiz.questions.length}
        durationMs={config.questionMs}
        correccion={correccion}
        enviando={enviando}
        error={answerError}
        onAnswer={submitAnswer}
        onNext={() => {
          if (!correccion) {
            return;
          }
          if (correccion.completa) {
            setResult(null);
            setResultError("");
            setResultLoading(true);
            setScreen("resultado");
            return;
          }
          setIndex((value) => value + 1);
          setCorreccion(null);
          setAnswerError("");
        }}
      />
    );
  }

  return (
    <Resultado
      loading={resultLoading}
      error={resultError}
      result={result}
      onRetry={() => setResultAttempt((value) => value + 1)}
    />
  );
}

export function App() {
  const [role, setRole] = useState(() => readRole(window.localStorage));
  const onRole = useCallback((next) => {
    writeRole(window.localStorage, next);
    setRole(next);
  }, []);
  const path = window.location.pathname;
  if (path === "/sme" || path.startsWith("/sme/")) {
    return <Sme role={role} onRole={onRole} />;
  }
  if (path === "/reporte" || path.startsWith("/reporte/")) {
    return <Reporte role={role} onRole={onRole} />;
  }
  return <Flujo role={role} onRole={onRole} />;
}
