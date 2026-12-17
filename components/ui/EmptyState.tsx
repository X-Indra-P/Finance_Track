// components/ui/EmptyState.tsx
import React from "react";

export default function EmptyState({
  emoji = "🌱",
  title,
  description,
  action,
}: {
  emoji?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-6">
      <div className="w-16 h-16 rounded-full bg-neutral-soft flex items-center justify-center text-3xl mb-4">
        {emoji}
      </div>
      <p className="text-base font-bold text-ink font-display">{title}</p>
      {description && (
        <p className="text-sm text-muted mt-1.5 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
