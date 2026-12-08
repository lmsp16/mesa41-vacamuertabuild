import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet, startQuiz, apiPost } from "./api.js";
import { Inicio, Quiz, Reporte, Resultado, Riesgos, Tareas } from "./screens.jsx";

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    operario: params.get("operario") ?? "",
    contratista: params.get("contratista") ?? "",
    tareaId: params.get("tarea") ?? "",
  };
}

function Flujo() {
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [config, setConfig] = useState(null);
  const [operarios, setOperarios] = useState([]);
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
    Promise.all([apiGet("/api/config"), apiGet("/api/operarios"), apiGet("/api/tasks")])
      .then(([nextConfig, nextOperarios, nextTasks]) => {
        if (!active) {
          return;
        }
        setConfig(nextConfig);
        setOperarios(nextOperarios.operarios);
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
  const demo = {
    operario: query.operario || config?.demo.operario || "",
    contratista: query.contratista || config?.demo.contratista || "",
    tareaId: query.tareaId || config?.demo.tareaId || "",
  };

  if (screen === "inicio") {
    return (
      <Inicio
        loading={bootLoading}
        error={bootError}
        operarios={operarios}
        demo={demo}
        onRetry={() => setAttempt((value) => value + 1)}
        onElegir={(chosen) => {
          setOperario(chosen.nombre);
          setContratista(chosen.contratista);
          setScreen("tareas");
        }}
        onManual={(chosen) => {
          setOperario(chosen.operario);
          setContratista(chosen.contratista);
          setScreen("tareas");
        }}
        onDemo={() => {
          const task = tasks.find((item) => item.id === demo.tareaId);
          if (!task) {
            setBootError("La tarea de la demo no existe.");
            return;
          }
          setOperario(demo.operario);
          setContratista(demo.contratista);
          setTarea(task);
          setScreen("riesgos");
        }}
      />
    );
  }

  if (screen === "tareas") {
    return (
      <Tareas
        loading={false}
        error=""
        tasks={tasks}
        onRetry={() => undefined}
        onElegir={(task) => {
          quizRequest.current += 1;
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
  const path = window.location.pathname;
  if (path === "/reporte" || path.startsWith("/reporte/")) {
    return <Reporte />;
  }
  return <Flujo />;
}
