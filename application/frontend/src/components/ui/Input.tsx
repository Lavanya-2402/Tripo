import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string | any;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, ...props }, ref) => {
    const errorMessage = typeof error === 'object' && error !== null ? error.message : error;
    return (
      <div className="w-full">
        <input
          type={type}
          className={cn(
            "flex h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 transition-colors text-slate-900",
            error && "border-red-500",
            className
          )}
          ref={ref}
          {...props}
        />
        {errorMessage && <p className="mt-1 text-xs text-red-500 font-medium">{errorMessage}</p>}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
