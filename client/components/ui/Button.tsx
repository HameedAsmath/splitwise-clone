import { forwardRef } from "react";
import { motion } from "framer-motion";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
};

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm disabled:bg-emerald-300",
  secondary:
    "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 shadow-sm disabled:opacity-50",
  ghost: "hover:bg-gray-100 text-gray-600 disabled:opacity-50",
  danger:
    "bg-red-500 hover:bg-red-600 text-white shadow-sm disabled:bg-red-300",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: 0.97 }}
        className={[
          "relative inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1",
          "cursor-pointer disabled:cursor-not-allowed",
          variantClasses[variant],
          sizeClasses[size],
          fullWidth ? "w-full" : "",
          className,
        ].join(" ")}
        disabled={disabled ?? loading}
        {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
      >
        {loading && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          </span>
        )}
        <span className={loading ? "invisible" : ""}>{children}</span>
      </motion.button>
    );
  }
);

Button.displayName = "Button";
export default Button;
