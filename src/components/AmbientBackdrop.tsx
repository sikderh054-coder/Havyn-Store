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
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-white transition-colors duration-300 dark:bg-black"
    >
      {/* Clean Apple canvas in public mode; restrained vault wash only in Admin/Vault */}
      <motion.div
        animate={{ opacity: vaultActive ? 1 : 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0"
      >
        <div
          className="absolute -top-[20%] left-[6%] h-[60vh] w-[58vw] rounded-full blur-[130px]"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, rgba(220, 38, 38, 0.14) 0%, rgba(127, 29, 29, 0.06) 45%, transparent 72%)'
              : 'radial-gradient(circle at center, rgba(239, 68, 68, 0.08) 0%, rgba(254, 202, 202, 0.12) 45%, transparent 72%)',
          }}
        />
        <div
          className="absolute top-[20%] -right-[10%] h-[56vh] w-[48vw] rounded-full blur-[130px]"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, rgba(245, 158, 11, 0.1) 0%, rgba(180, 83, 9, 0.04) 48%, transparent 74%)'
              : 'radial-gradient(circle at center, rgba(251, 191, 36, 0.1) 0%, rgba(254, 243, 199, 0.12) 48%, transparent 74%)',
          }}
        />
      </motion.div>
    </div>
  );
}
