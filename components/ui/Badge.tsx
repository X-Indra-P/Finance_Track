// components/ui/Badge.tsx
import React from "react";

type Tone = "gain" | "loss" | "move" | "neutral" | "lime";

const TONES: Record<Tone, string> = {
  gain: "bg-gain-soft text-gain",
  loss: "bg-loss-soft text-loss",
  move: "bg-move-soft text-move",
  neutral: "bg-neutral-soft text-muted",
  lime: "bg-lime text-ink",
};

export default function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
