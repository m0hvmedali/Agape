import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'icon'
  size?: 'sm' | 'md' | 'icon'
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-terracotta-deep text-on-terracotta-deep hover:bg-terracotta active:scale-[0.99] rounded-full',
      secondary:
        'bg-surface text-on-surface border border-border hover:bg-surface-subtle rounded-full',
      ghost:
        'text-on-surface hover:bg-surface-subtle rounded-full',
      icon:
        'bg-surface border border-border text-on-surface hover:bg-surface-subtle rounded-full',
    }

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'px-md py-xs text-label-sm',
      md: 'px-lg py-md text-label-md',
      icon: 'w-9 h-9 p-0',
    }

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-xs font-label transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
