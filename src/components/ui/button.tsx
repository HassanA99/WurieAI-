import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/src/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2836D8]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAFAFB] dark:focus-visible:ring-offset-[#090A0E] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[#0F1420] text-[#FAFAFB] hover:bg-[#1E2538] dark:bg-[#F4F6FA] dark:text-[#090A0E] dark:hover:bg-[#E2E6F0] font-semibold shadow-xs",
        accent:
          "bg-[#2836D8] text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] dark:hover:bg-[#3F57DF] font-semibold shadow-xs",
        secondary:
          "bg-[#F1F3F8] text-[#0F1420] hover:bg-[#E5E8F0] dark:bg-white/10 dark:text-[#F4F6FA] dark:hover:bg-white/15",
        outline:
          "border border-[#CDD3E0] dark:border-white/15 bg-transparent text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F1F3F8] dark:hover:bg-white/5",
        ghost:
          "bg-transparent text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] hover:bg-[#F1F3F8] dark:hover:bg-white/5",
      },
      size: {
        default: "h-10 px-4.5 py-2",
        sm: "h-9 px-3.5 text-xs",
        lg: "h-11 px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
export { buttonVariants };
