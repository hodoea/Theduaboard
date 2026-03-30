import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg" | "icon" | "default";
}

export const buttonVariants = ({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
} = {}) => {
  const variants: Record<string, string> = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
    outline: "border-2 border-primary/20 text-foreground hover:bg-primary/5",
    ghost: "text-muted-foreground hover:text-foreground hover:bg-muted/50",
  };
  const sizes: Record<string, string> = {
    sm: "h-9 px-4 text-sm",
    md: "h-12 px-6 py-3 text-base",
    lg: "h-14 px-8 py-4 text-lg",
    default: "h-10 px-4 text-sm",
    icon: "h-12 w-12 flex items-center justify-center p-0",
  };
  return cn(
    "inline-flex items-center justify-center rounded-full font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none",
    variants[variant ?? "primary"],
    sizes[size ?? "md"],
    className
  );
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, children, ...props }, ref) => {
    const variants = {
      primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-warm-md hover:shadow-warm-lg hover:-translate-y-0.5",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-warm-sm hover:shadow-warm-md hover:-translate-y-0.5",
      outline: "border-2 border-primary/20 text-foreground hover:bg-primary/5 hover:border-primary/40",
      ghost: "text-muted-foreground hover:text-foreground hover:bg-muted/50",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-9 px-4 text-sm",
      md: "h-12 px-6 py-3 text-base",
      lg: "h-14 px-8 py-4 text-lg",
      default: "h-10 px-4 text-sm",
      icon: "h-12 w-12 flex items-center justify-center p-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center rounded-full font-medium transition-all duration-500 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none disabled:transform-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button };
