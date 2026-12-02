import React from "react";

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField = ({
  id,
  label,
  required = false,
  optional = false,
  error,
  className = "",
  children,
}: FormFieldProps) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="block text-xs font-bold uppercase tracking-wider text-foreground"
      >
        {label}
        {required && <span className="text-foreground ml-0.5">*</span>}
        {optional && (
          <span className="text-muted-foreground font-normal lowercase ml-1">
            (optional)
          </span>
        )}
      </label>
      {children}
      {error && (
        <span className="text-[11px] text-destructive font-medium block mt-1">
          {error}
        </span>
      )}
    </div>
  );
};

export default FormField;
