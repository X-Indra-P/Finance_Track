// components/ui/Chip.tsx
import React from "react";

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export default function Chip({
  active = false,
  className = "",
  children,
  ...rest
}: ChipProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-[0.97] cursor-pointer ${
        active
          ? "bg-ink text-white"
          : "bg-white text-muted border border-line hover:text-ink hover:border-line-strong"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
