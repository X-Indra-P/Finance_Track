// components/ui/Card.tsx
import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "light" | "ink" | "soft";
  padded?: boolean;
}

const TONES = {
  light: "bg-white border border-line text-ink",
  ink: "bg-ink text-white",
  soft: "bg-neutral-soft text-ink",
};

export default function Card({
  tone = "light",
  padded = true,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-3xl ${TONES[tone]} ${padded ? "p-5 sm:p-6" : ""} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
