import { motion } from 'framer-motion';

interface AmbientBackdropProps {
  vaultActive: boolean;
  theme: 'dark' | 'light';
}

export function AmbientBackdrop({ vaultActive, theme }: AmbientBackdropProps) {
  const isDark = theme === 'dark';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f3f5f8] transition-colors duration-300 dark:bg-[#030305]"
    >
      {/* Subtle architectural dot matrix */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          vaultActive ? 'havyn-dot-grid-vault opacity-60' : 'havyn-dot-grid opacity-55 dark:opacity-45'
        }`}
        style={{
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 25%, black 15%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 65% at 50% 25%, black 15%, transparent 100%)',
        }}
      />

      {/* Public Store ambient radial mesh */}
      <motion.div
        animate={{ opacity: vaultActive ? 0 : 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0"
      >
        <div
          className="animate-mesh-a absolute -top-[22%] left-[8%] h-[68vh] w-[62vw] rounded-full blur-[120px]"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, rgba(148, 163, 184, 0.16) 0%, rgba(51, 65, 85, 0.08) 42%, transparent 72%)'
              : 'radial-gradient(circle at center, rgba(148, 163, 184, 0.28) 0%, rgba(203, 213, 225, 0.22) 45%, transparent 74%)',
          }}
        />
        <div
          className="animate-mesh-b absolute top-[28%] -right-[12%] h-[64vh] w-[54vw] rounded-full blur-[130px]"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, rgba(226, 232, 240, 0.11) 0%, rgba(71, 85, 105, 0.06) 45%, transparent 72%)'
              : 'radial-gradient(circle at center, rgba(255, 255, 255, 0.85) 0%, rgba(226, 232, 240, 0.36) 45%, transparent 72%)',
          }}
        />
      </motion.div>

      {/* Admin / Hidden Apps ambient crimson-amber radial mesh */}
      <motion.div
        animate={{ opacity: vaultActive ? 1 : 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0"
      >
        <div
          className="animate-mesh-a absolute -top-[20%] left-[5%] h-[70vh] w-[66vw] rounded-full blur-[125px]"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, rgba(220, 38, 38, 0.2) 0%, rgba(127, 29, 29, 0.1) 45%, transparent 72%)'
              : 'radial-gradient(circle at center, rgba(239, 68, 68, 0.15) 0%, rgba(254, 202, 202, 0.18) 45%, transparent 72%)',
          }}
        />
        <div
          className="animate-mesh-b absolute top-[22%] -right-[10%] h-[62vh] w-[52vw] rounded-full blur-[130px]"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, rgba(245, 158, 11, 0.14) 0%, rgba(180, 83, 9, 0.06) 48%, transparent 74%)'
              : 'radial-gradient(circle at center, rgba(251, 191, 36, 0.2) 0%, rgba(254, 243, 199, 0.22) 48%, transparent 74%)',
          }}
        />
      </motion.div>

      {/* Subtle top specular horizon hairline */}
      <div
        className={`absolute inset-x-0 top-0 h-px transition-colors duration-500 ${
          vaultActive
            ? 'bg-gradient-to-r from-transparent via-amber-500/40 to-transparent'
            : 'bg-gradient-to-r from-transparent via-slate-900/12 to-transparent dark:via-white/25'
        }`}
      />
    </div>
  );
}
