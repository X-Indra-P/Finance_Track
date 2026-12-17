// app/(app)/loading.tsx
import ProgressBar from "@/components/ui/ProgressBar";
import Skeleton from "@/components/ui/Skeleton";

export default function AppLoading() {
  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <div className="fixed top-0 left-0 right-0 z-[99999] pointer-events-none">
        <ProgressBar height="h-1" />
      </div>

      {/* Header Skeleton */}
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-36 rounded-full" />
          <Skeleton className="h-9 w-48 rounded-full" />
        </div>
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>

      {/* Hero Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-5">
        <Skeleton className="lg:col-span-3 h-[280px] rounded-[2rem]" />
        <Skeleton className="lg:col-span-2 h-[280px] rounded-[2rem]" />
      </div>

      {/* Wallets Skeleton */}
      <div className="space-y-4">
        <Skeleton className="h-7 w-40 rounded-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-[170px] rounded-[1.75rem]" />
          <Skeleton className="h-[170px] rounded-[1.75rem]" />
          <Skeleton className="h-[170px] rounded-[1.75rem]" />
        </div>
      </div>
    </div>
  );
}
