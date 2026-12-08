import { motion } from "framer-motion";
import { timerState } from "./timer.js";

export function TimerRing({ remainingMs, durationMs }) {
  const state = timerState(remainingMs);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const fraction = durationMs === 0 ? 0 : remainingMs / durationMs;
  const dash = circumference * Math.max(0, Math.min(1, fraction));
  return (
    <div className={`relative h-28 w-28 ${state.danger ? "text-[#d4534a]" : "text-[#e2b340]"}`}>
      <svg viewBox="0 0 100 100" className="h-28 w-28">
        <circle cx="50" cy="50" r={radius} stroke="currentColor" strokeWidth="6" fill="none" opacity="0.2" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <motion.span
        data-testid="timer-seconds"
        className="absolute inset-0 flex items-center justify-center text-3xl font-semibold"
        animate={state.danger ? { scale: [1, 1.06, 1] } : { scale: 1 }}
        transition={state.danger ? { repeat: Infinity, duration: 0.8 } : { duration: 0.2 }}
      >
        {state.remainingSec}
      </motion.span>
    </div>
  );
}
