// components/ui/Skeleton.tsx
export default function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer rounded-2xl bg-line ${className}`}
    />
  );
}
