import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { FiAward, FiZap, FiX } from 'react-icons/fi';
import Button from './Button';
import RankBadge from './RankBadge';

const LevelUpModal = ({ isOpen, onClose, level, rank, xpEarned, badges = [] }) => {
  useEffect(() => {
    if (isOpen) {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.55 },
      });
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="relative w-full max-w-md gaming-panel rounded-2xl p-6 text-center border border-primary/40 shadow-neon-purple"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-text-muted hover:text-white rounded-lg hover:bg-white/10"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-neon-purple">
              <FiZap className="w-8 h-8 text-white" />
            </div>

            <p className="text-xs uppercase tracking-[0.25em] text-secondary font-semibold mb-1">
              Promotion Unlocked
            </p>
            <h2 className="text-3xl font-extrabold gradient-text mb-2">
              Level {level} Reached!
            </h2>
            {xpEarned > 0 && (
              <p className="text-sm text-text-muted mb-4">
                Earned <span className="text-success font-semibold">+{xpEarned} XP</span>
              </p>
            )}

            {rank && (
              <div className="flex justify-center mb-4">
                <RankBadge rank={rank} size="lg" />
              </div>
            )}

            {badges.length > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-surface/80 border border-white/10 text-left space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-warning flex items-center gap-1.5">
                  <FiAward className="w-4 h-4" />
                  New Achievement{badges.length > 1 ? 's' : ''}
                </p>
                {badges.map((b) => (
                  <div key={b._id || b.name} className="flex items-center gap-3 text-sm">
                    <span className="text-2xl">{b.icon}</span>
                    <div>
                      <p className="font-semibold">{b.name}</p>
                      <p className="text-xs text-text-muted">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button onClick={onClose} className="w-full mt-6">
              Continue Grinding
            </Button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default LevelUpModal;
