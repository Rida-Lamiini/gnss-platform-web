import { motion } from "framer-motion"

/** Concentric rings + orbiting satellite: the platform mark. */
export function BrandMark({ size = 28, animated = false }: { size?: number; animated?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="3" fill="currentColor" />
      <circle cx="16" cy="16" r="8" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeOpacity=".2" strokeWidth="1.5" />
      <motion.g
        style={{ originX: "16px", originY: "16px" }}
        animate={animated ? { rotate: 360 } : undefined}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      >
        <circle cx="29.5" cy="16" r="2.2" fill="currentColor" />
      </motion.g>
    </svg>
  )
}
