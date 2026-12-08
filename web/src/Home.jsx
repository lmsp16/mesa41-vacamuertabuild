import { motion } from "framer-motion";

export function Home() {
  return (
    <main className="flex min-h-dvh flex-col justify-between bg-[#14160f] px-6 py-14 text-[#f6f3ea]">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e2b340]">
          HSE
        </p>
        <h1 className="mt-4 text-5xl font-semibold tracking-tight">Primer Paso</h1>
        <p className="mt-6 max-w-sm text-xl leading-snug">
          El primer paso de la tarea es demostrar que la conocés.
        </p>
      </motion.div>
      <p className="text-sm text-[#f6f3ea]/55">Vaca Muerta Build</p>
    </main>
  );
}
