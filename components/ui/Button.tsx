import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'primary', size = 'md', className, ...rest }, ref) => {
    const sizeClasses = {
      sm: 'h-10 px-3 text-sm',
      md: 'h-12 px-4 text-[15px]',
      lg: 'h-[52px] px-6 text-base',
    };

    const variantClasses = {
      primary:
        'bg-primary text-white hover:bg-primary-dark active:scale-[0.98]',
      secondary:
        'border border-line bg-white text-ink hover:bg-neutral-50 active:scale-[0.98]',
    };

    const baseClasses = [
      'inline-flex items-center justify-center rounded-xl font-semibold tracking-[-0.01em] transition duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
      sizeClasses[size],
      variantClasses[variant],
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button ref={ref} className={baseClasses} {...rest}>
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
