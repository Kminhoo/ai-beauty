import * as React from "react";
import { cn } from "../lib/utils";

type SliderProps = {
  value?: number[];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  onValueChange?: (value: number[]) => void;
};

const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, value = [0], min = 0, max = 100, step = 1, disabled, onValueChange }, ref) => {
    const current = value[0] ?? min;
    return (
      <input
        ref={ref}
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        disabled={disabled}
        onChange={(event) => onValueChange?.([Number(event.target.value)])}
        className={cn("w-full", className)}
      />
    );
  },
);

Slider.displayName = "Slider";

export { Slider };
