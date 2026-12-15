import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  placeholder?: string;
  type?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, placeholder, type = 'text', className, ...rest }, ref) => {
    const inputId = rest.id;
    const inputClasses = [
      'block h-12 w-full rounded-xl border border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25',
      className ?? '',
    ].join(' ');

    return (
      <div className="min-w-0 space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="text-[13px] font-medium text-muted">
            {label}
          </label>
        )}
        <input
          type={type}
          placeholder={placeholder}
          className={inputClasses}
          ref={ref}
          {...rest}
        />
      </div>
    );
  },
);

Input.displayName = 'Input';
