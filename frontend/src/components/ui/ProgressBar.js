import React from 'react';
import { motion } from 'framer-motion';

const ProgressBar = React.memo(({
  value = 0,
  max = 100,
  color = 'primary',
  size = 'md',
  showLabel = false,
  label = 'Progress',
  className = '',
}) => {
  const safeMax = max > 0 ? max : 1;
  const percentage = Math.min(Math.max((value / safeMax) * 100, 0), 100);

  const colors = {
    primary: 'bg-gradient-to-r from-primary to-secondary',
    secondary: 'bg-secondary',
    accent: 'bg-secondary',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  };

  const sizes = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4',
  };

  return (
    <div className={`space-y-1 ${className}`}>
      {showLabel && (
        <div className="flex justify-between text-xs">
          <span className="text-text-muted">{label}</span>
          <span className="font-semibold">{Math.round(percentage)}%</span>
        </div>
      )}
      <div className={`w-full bg-surface rounded-full overflow-hidden border border-white/5 ${sizes[size]}`}>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: percentage / 100 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          style={{ transformOrigin: 'left' }}
          className={`w-full h-full ${colors[color] || colors.primary} rounded-full`}
        />
      </div>
    </div>
  );
});

export default ProgressBar;
