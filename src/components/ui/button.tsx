import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from '@radix-ui/react-slot'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] font-medium motion-safe:transition-[color,background-color,box-shadow,opacity,transform] motion-safe:duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-[0_8px_20px_rgb(11_31_58/0.18)] hover:bg-[#132a4a] dark:hover:bg-[#c5d4ff]',
        secondary: 'bg-secondary text-white shadow-[0_8px_20px_rgb(47_107_255/0.28)] hover:bg-[#1f56e5]',
        outline: 'border border-border bg-card/90 hover:bg-muted hover:border-border/90',
        ghost: 'hover:bg-muted',
        danger: 'bg-danger text-white shadow-[0_8px_18px_rgb(225_29_72/0.22)] hover:opacity-90',
        link: 'text-secondary underline-offset-4 hover:underline px-0',
      },
      size: {
        sm: 'h-9 px-3 text-xs',
        md: 'h-[var(--control)] px-3.5 text-sm',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export function Button({
  className,
  variant,
  size,
  asChild,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
