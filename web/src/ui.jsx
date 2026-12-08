import { motion } from "framer-motion";

const CHIP = {
  alta: "bg-[#d4534a]/20 text-[#ffb0a8]",
  media: "bg-[#e2b340]/20 text-[#e2b340]",
  baja: "bg-[#3d9a5f]/20 text-[#9be0b4]",
};

const CHIP_LABEL = { alta: "Alta", media: "Media", baja: "Baja" };

export function Screen({ children, footer }) {
  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col bg-[#14160f] text-[#f6f3ea]">
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-8">{children}</div>
      {footer ? <div className="shrink-0 border-t border-white/10 px-5 py-4">{footer}</div> : null}
    </main>
  );
}

export function BigButton({ children, onClick, disabled, tone, submit }) {
  const toneClass = tone === "gold" ? "bg-[#e2b340] text-[#14160f]" : "bg-[#23281a] text-[#f6f3ea]";
  return (
    <motion.button
      type={submit ? "submit" : "button"}
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className={`min-h-16 w-full rounded-2xl px-4 text-lg font-semibold ${toneClass} disabled:opacity-40`}
    >
      {children}
    </motion.button>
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
