import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = "", ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={`w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 transition-colors duration-200 focus:border-[#1F1B1A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37] ${className}`}
      {...rest}
    />
  );
});
