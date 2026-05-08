import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-55",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-[#c8102e] via-[#ef4444] to-[#f59e0b] text-white shadow-[0_12px_30px_rgba(200,16,46,0.24)] hover:brightness-105",
        secondary: "bg-[#e8e8ed] text-[#1d1d1f] hover:bg-[#dedee3]",
        outline: "border border-black/10 bg-white/72 text-[#1d1d1f] shadow-[0_1px_1px_rgba(0,0,0,0.04)] hover:bg-white",
        ghost: "text-[#1d1d1f] hover:bg-black/[0.05]",
        destructive: "bg-[#ff3b30] text-white shadow-[0_8px_24px_rgba(255,59,48,0.18)] hover:bg-[#e9342a]",
        accent: "bg-[#0071e3] text-white shadow-[0_8px_24px_rgba(0,113,227,0.22)] hover:bg-[#0077ed]"
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3.5",
        lg: "h-12 px-7",
        icon: "h-10 w-10"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { Button, buttonVariants };
