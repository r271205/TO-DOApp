import React from 'react';
import { motion } from 'framer-motion';

const Card = ({
  children,
  className = '',
  hover = false,
  glass = true,
  ...props
}) => {
  const baseClasses = glass
    ? 'gaming-panel rounded-2xl p-5 sm:p-6'
    : 'bg-card rounded-2xl p-5 sm:p-6 border border-white/10';

  const hoverClasses = hover
    ? 'hover:border-primary/45 hover:shadow-neon-purple-sm transition-[border-color,box-shadow] duration-200'
    : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`${baseClasses} ${hoverClasses} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export default Card;
