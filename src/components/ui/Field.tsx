"use client";

import { useId, type ReactElement, type ReactNode, cloneElement, isValidElement } from "react";

export interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Wraps a form control with label/hint/error and auto-wires
 * id, aria-invalid and aria-describedby onto the child control.
 */
export function Field({
  label,
  hint,
  error,
  required = false,
  htmlFor,
  children,
  className = "",
}: FieldProps) {
  const autoId = useId().replace(/:/g, "");
  const controlId = htmlFor ?? autoId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;

  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  let control: ReactNode = children;
  if (isValidElement(children)) {
    const child = children as ReactElement<Record<string, unknown>>;
    const existingProps = child.props;
    control = cloneElement(child, {
      id: (existingProps.id as string | undefined) ?? controlId,
      "aria-invalid": error ? true : (existingProps["aria-invalid"] as boolean | undefined),
      "aria-describedby":
        (existingProps["aria-describedby"] as string | undefined) ?? (describedBy || undefined),
      "aria-required": required || undefined,
    } as Record<string, unknown>);
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label ? (
        <label
          htmlFor={controlId}
          className="text-[13px] font-medium text-[#1F1B1A]"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="text-[#9F2D37]">
              {" "}
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {control}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-[#7A6658]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-[#9F2D37]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
