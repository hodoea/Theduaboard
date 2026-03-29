import { motion } from "framer-motion";
import { ReactNode } from "react";

export function PageWrapper({ children, className = "" }: { children: ReactNode, className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
      className={`min-h-screen w-full flex flex-col ${className}`}
    >
      {children}
    </motion.div>
  );
}
