const CHIP = {
  alta: "bg-[#d4534a]/20 text-[#ffb0a8]",
  media: "bg-[#e2b340]/20 text-[#e2b340]",
  baja: "bg-[#3d9a5f]/20 text-[#9be0b4]",
};

const CHIP_LABEL = { alta: "Alta", media: "Media", baja: "Baja" };

export function Screen({ children }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-[#14160f] px-5 py-8 text-[#f6f3ea]">
      {children}
    </main>
  );
}

export function BigButton({ children, onClick, disabled, tone, submit }) {
  const toneClass = tone === "gold" ? "bg-[#e2b340] text-[#14160f]" : "bg-[#23281a] text-[#f6f3ea]";
  return (
    <button
      type={submit ? "submit" : "button"}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-14 w-full rounded-2xl px-4 text-lg font-semibold ${toneClass} disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

export function Chip({ criticidad }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${CHIP[criticidad]}`}>
      {CHIP_LABEL[criticidad]}
    </span>
  );
}

export function LoadingState({ text }) {
  return (
    <Screen>
      <p className="text-lg">{text}</p>
    </Screen>
  );
}

export function ErrorState({ text, onRetry }) {
  return (
    <Screen>
      <p className="text-lg text-[#ffb0a8]">{text}</p>
      <BigButton tone="gold" onClick={onRetry}>
        Reintentar
      </BigButton>
    </Screen>
  );
}

export function maxCriticidad(riesgos) {
  if (riesgos.some((riesgo) => riesgo.criticidad === "alta")) {
    return "alta";
  }
  if (riesgos.some((riesgo) => riesgo.criticidad === "media")) {
    return "media";
  }
  return "baja";
}
