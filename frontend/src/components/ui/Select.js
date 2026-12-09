import React from 'react';

const Select = React.forwardRef(({
  label,
  options = [],
  className = '',
  error = '',
  ...props
}, ref) => {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-300">{label}</label>
      )}
      <select
        ref={ref}
        className={`
          w-full px-4 py-2.5 bg-card border border-white/10 rounded-lg
          text-white
          focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
          transition-all duration-200
          ${error ? 'border-danger focus:ring-danger' : ''}
          ${className}
        `}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
});

Select.displayName = 'Select';

export default Select;
