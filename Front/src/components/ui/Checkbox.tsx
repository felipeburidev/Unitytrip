import { type InputHTMLAttributes, forwardRef } from 'react'
import { Check } from 'lucide-react'
import { cn } from '../../utils/cn'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  description?: string
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, id, checked, disabled, ...props }, ref) => {
    const checkboxId = id || `cb-${label.toLowerCase().replace(/\s+/g, '-')}`

    return (
      <label
        htmlFor={checkboxId}
        className={cn(
          'flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 cursor-pointer transition-all',
          checked && 'border-sky-300 bg-sky-50/40 ring-1 ring-sky-300',
          disabled && 'opacity-60 cursor-not-allowed bg-slate-50',
          className
        )}
      >
        <div className="relative flex items-center justify-center mt-0.5">
          <input
            ref={ref}
            type="checkbox"
            id={checkboxId}
            checked={checked}
            disabled={disabled}
            className="peer sr-only"
            {...props}
          />
          <div
            className={cn(
              'w-5 h-5 rounded-md border border-slate-300 bg-white transition-all flex items-center justify-center',
              'peer-checked:bg-sky-600 peer-checked:border-sky-600 peer-focus:ring-2 peer-focus:ring-sky-500 peer-focus:ring-offset-1'
            )}
          >
            <Check className={cn('w-3.5 h-3.5 text-white stroke-[3]', !checked && 'hidden')} />
          </div>
        </div>
        <div className="flex flex-col text-left">
          <span className="text-sm font-medium text-slate-800 select-none">{label}</span>
          {description && <span className="text-xs text-slate-500 select-none mt-0.5">{description}</span>}
        </div>
      </label>
    )
  }
)

Checkbox.displayName = 'Checkbox'
