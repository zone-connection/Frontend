import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { cn } from "@/lib/utils";

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      "peer grid h-4 w-4 shrink-0 place-content-center rounded-[5px] border border-brand-dark/20 bg-white shadow-none transition-colors cursor-pointer dark:border-white/35 dark:bg-transparent",
      "hover:border-success/70 hover:bg-success/10",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success/40",
      "disabled:cursor-not-allowed disabled:opacity-50",
      "data-[state=checked]:border-success data-[state=checked]:bg-success data-[state=checked]:text-success-foreground data-[state=checked]:hover:brightness-110",
      "data-[state=indeterminate]:border-success data-[state=indeterminate]:bg-success data-[state=indeterminate]:text-success-foreground",
      "dark:data-[state=checked]:border-success dark:data-[state=checked]:bg-success dark:data-[state=checked]:text-success-foreground",
      "dark:data-[state=indeterminate]:border-success dark:data-[state=indeterminate]:bg-success dark:data-[state=indeterminate]:text-success-foreground",
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator
      forceMount
      className="grid place-content-center text-current data-[state=unchecked]:scale-75 data-[state=checked]:scale-100"
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden>
        <path
          d="M3.5 8.4 6.6 11.4 12.6 4.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="check-draw"
        />
      </svg>
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
