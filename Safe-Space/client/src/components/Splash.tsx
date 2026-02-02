import { Mic } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

export function Splash({ onComplete }: { onComplete: () => void }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onComplete, 500); // Wait for exit animation
    }, 2500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050505] text-white"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-center"
          >
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center mb-6 shadow-2xl shadow-primary/30">
              <Mic className="w-12 h-12 text-white" />
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tighter mb-2">Safe Space</h1>
            <p className="text-muted-foreground tracking-widest text-sm uppercase">Secure Audio Rooms</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.8 }}
            className="absolute bottom-12 text-center"
          >
            <p className="text-sm text-muted-foreground/60">Created by</p>
            <p className="font-display text-lg font-semibold text-white/90">Yousef Eldeeb</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
