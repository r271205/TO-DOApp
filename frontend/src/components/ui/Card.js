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
    ? 'glass rounded-xl p-6'
    : 'bg-card rounded-xl p-6 border border-white/10';

  const hoverClasses = hover
    ? 'hover:shadow-xl hover:shadow-primary/10 transition-all duration-300'
    : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`${baseClasses} ${hoverClasses} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export default Card;
