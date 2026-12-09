import React from 'react';

const LoadingSkeleton = ({ className = '', variant = 'default' }) => {
  const variants = {
    default: 'bg-gray-700',
    light: 'bg-gray-600',
  };

  return (
    <div
      className={`
        animate-pulse rounded
        ${variants[variant]}
        ${className}
      `}
    />
  );
};

export default LoadingSkeleton;
