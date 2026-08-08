import * as React from "react"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export interface DateInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string | any;
}

const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  ({ className, error, ...props }, ref) => {
    const errorMessage = typeof error === 'object' && error !== null ? error.message : error;
    return (
      <div className="relative w-full">
        <input
          type="date"
          className={cn(
            "flex h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 py-2 pl-10 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 transition-colors shadow-xs text-slate-900 cursor-pointer",
            error && "border-red-500 focus-visible:ring-red-500",
            className
          )}
          ref={ref}
          {...props}
        />
        <CalendarIcon className="absolute left-3 top-3 h-5 w-5 text-slate-400 pointer-events-none" />
        {errorMessage && <p className="mt-1 text-xs text-red-500 font-medium">{errorMessage}</p>}
      </div>
    )
  }
)
DateInput.displayName = "DateInput"

export { DateInput }
